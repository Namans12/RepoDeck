import { createServer } from "node:http";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import path from "node:path";
import { GitHubError, listAccounts, listOwnRepos } from "./github.mjs";

// Kept outside the project, so a board with private repos on it can't be committed.
const dataFile = process.env.REPODECK_DATA
  ? path.resolve(process.env.REPODECK_DATA)
  : path.join(homedir(), ".repodeck", "projects.json");
const port = Number(process.env.API_PORT ?? 3001);
const maxTitleLength = 100;

class RequestError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const sendJson = (response, statusCode, payload) => {
  response.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
  });
  response.end(JSON.stringify(payload));
};

const sendText = (response, statusCode, message) => {
  response.writeHead(statusCode, {
    "Content-Type": "text/plain; charset=utf-8",
  });
  response.end(message);
};

const isWebUrl = (url) => {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
};

const normalizeProject = (project) => {
  if (!project || typeof project !== "object") {
    return null;
  }

  const title = typeof project.title === "string" ? project.title.trim() : "";
  const repoUrl = typeof project.repoUrl === "string" ? project.repoUrl.trim() : "";
  const status = project.status === "done" ? "done" : project.status === "pending" ? "pending" : null;
  const id = typeof project.id === "string" ? project.id.trim() : "";
  const liveUrl = typeof project.liveUrl === "string" && isWebUrl(project.liveUrl) ? project.liveUrl : null;
  const favorite = typeof project.favorite === "boolean" ? project.favorite : false;
  const favoriteOrder =
    typeof project.favoriteOrder === "number" && Number.isFinite(project.favoriteOrder)
      ? project.favoriteOrder
      : null;

  if (!id || !title || !isWebUrl(repoUrl) || !status) {
    return null;
  }

  return { id, title, repoUrl, liveUrl, status, favorite, favoriteOrder };
};

const readProjects = async () => {
  let raw;
  try {
    raw = await readFile(dataFile, "utf8");
  } catch (error) {
    if (error.code === "ENOENT") {
      return [];
    }
    throw error;
  }

  const parsed = JSON.parse(raw);
  if (!Array.isArray(parsed)) {
    throw new Error("Projects data file must contain an array.");
  }

  return parsed.map(normalizeProject).filter(Boolean);
};

// Write to a temporary file first so a crash can't leave a half-written list.
const writeProjects = async (projects) => {
  await mkdir(path.dirname(dataFile), { recursive: true, mode: 0o700 });
  const temporaryFile = `${dataFile}.tmp`;
  await writeFile(temporaryFile, `${JSON.stringify(projects, null, 2)}\n`, "utf8");
  await rename(temporaryFile, dataFile);
};

// Changes run one at a time so two quick edits can't overwrite each other.
let lastChange = Promise.resolve();
const changeProjects = (change) => {
  const result = lastChange.then(async () => {
    const projects = await readProjects();
    const value = await change(projects);
    await writeProjects(projects);
    return value;
  });
  lastChange = result.catch(() => {});
  return result;
};

const readBody = async (request) =>
  new Promise((resolve, reject) => {
    let body = "";
    request.setEncoding("utf8");

    request.on("data", (chunk) => {
      body += chunk;
      if (body.length > 1_000_000) {
        reject(new RequestError(413, "Request body too large."));
      }
    });

    request.on("end", () => resolve(body));
    request.on("error", reject);
  });

const parsePayload = async (request) => {
  // Requiring JSON stops other websites from changing the list with a plain form post.
  if (!request.headers["content-type"]?.startsWith("application/json")) {
    throw new RequestError(415, "Send the request as application/json.");
  }

  let payload;
  try {
    payload = JSON.parse(await readBody(request));
  } catch (error) {
    throw error instanceof RequestError ? error : new RequestError(400, "The request isn't valid JSON.");
  }

  if (!payload || typeof payload !== "object") {
    throw new RequestError(400, "The request isn't valid JSON.");
  }
  return payload;
};

const isStatus = (value) => value === "done" || value === "pending";

const titleKey = (title) => title.trim().toLowerCase();

// Keep in step with repoUrlKey in src/repoUrl.ts.
const repoUrlKey = (repoUrl) => {
  const parsed = new URL(repoUrl.trim());
  const host = parsed.hostname.toLowerCase().replace(/^www\./, "");
  const repoPath = parsed.pathname.toLowerCase().replace(/\/+$/, "").replace(/\.git$/, "");
  return `${host}${repoPath}${parsed.search.toLowerCase()}`;
};

const hasTitle = (projects, title, ignoreId) =>
  projects.some((project) => project.id !== ignoreId && titleKey(project.title) === titleKey(title));

const hasRepoUrl = (projects, repoUrl, ignoreId) =>
  projects.some((project) => project.id !== ignoreId && repoUrlKey(project.repoUrl) === repoUrlKey(repoUrl));

const checkTitle = (title) => {
  if (typeof title !== "string" || !title.trim()) {
    throw new RequestError(400, "Enter a title.");
  }
  if (title.trim().length > maxTitleLength) {
    throw new RequestError(400, `Keep the title under ${maxTitleLength} characters.`);
  }
  return title.trim();
};

const checkRepoUrl = (repoUrl) => {
  if (typeof repoUrl !== "string" || !isWebUrl(repoUrl.trim())) {
    throw new RequestError(400, "Enter a valid repo link, such as https://github.com/username/repo.");
  }
  return repoUrl.trim();
};

// A live link is optional: null, an empty text or nothing at all means there isn't one.
const checkLiveUrl = (liveUrl) => {
  if (liveUrl === undefined || liveUrl === null || liveUrl === "") {
    return null;
  }
  if (typeof liveUrl !== "string" || !isWebUrl(liveUrl.trim())) {
    throw new RequestError(400, "Enter a valid live link, such as https://my-project.vercel.app.");
  }
  return liveUrl.trim();
};

const checkStatus = (status) => {
  if (!isStatus(status)) {
    throw new RequestError(400, "Status must be pending or done.");
  }
  return status;
};

const checkConflicts = (projects, { title, repoUrl }, ignoreId) => {
  if (hasTitle(projects, title, ignoreId)) {
    throw new RequestError(409, `A repo called "${title}" already exists on your board.`);
  }
  if (hasRepoUrl(projects, repoUrl, ignoreId)) {
    throw new RequestError(409, "That repo link already exists on your board.");
  }
};

const nextFavoriteOrder = (projects) =>
  Math.max(0, ...projects.map((project) => project.favoriteOrder ?? 0)) + 1;

const createProject = ({ title, repoUrl, liveUrl, status, favorite = false, favoriteOrder = null }) => ({
  id: `repo-${randomUUID()}`,
  title,
  repoUrl,
  liveUrl,
  status,
  favorite,
  favoriteOrder,
});

const addProject = (payload) => {
  const title = checkTitle(payload.title);
  const repoUrl = checkRepoUrl(payload.repoUrl);
  const liveUrl = checkLiveUrl(payload.liveUrl);
  const status = checkStatus(payload.status);
  const favorite = payload.favorite === true;

  return changeProjects((projects) => {
    checkConflicts(projects, { title, repoUrl });
    const project = createProject({
      title,
      repoUrl,
      liveUrl,
      status,
      favorite,
      favoriteOrder: favorite ? nextFavoriteOrder(projects) : null,
    });
    projects.push(project);
    return project;
  });
};

// Adds many repos at once. Repos already on the board are skipped, and a repo
// whose name is taken by a different one is saved as "owner/name".
const importProjects = (payload) => {
  if (!Array.isArray(payload.projects) || !payload.projects.length) {
    throw new RequestError(400, "Choose at least one repo to add.");
  }

  const incoming = payload.projects.map((project) => ({
    title: checkTitle(project?.title),
    repoUrl: checkRepoUrl(project?.repoUrl),
    liveUrl: checkLiveUrl(project?.liveUrl),
    status: checkStatus(project?.status),
  }));

  return changeProjects((projects) => {
    const added = [];
    for (const { title, repoUrl, liveUrl, status } of incoming) {
      if (hasRepoUrl(projects, repoUrl)) {
        continue;
      }

      const fullName = new URL(repoUrl).pathname.replace(/^\/+|\/+$/g, "");
      const freeTitle = hasTitle(projects, title) ? fullName : title;
      if (hasTitle(projects, freeTitle)) {
        continue;
      }

      const project = createProject({ title: freeTitle, repoUrl, liveUrl, status });
      projects.push(project);
      added.push(project);
    }
    return { added: added.length, skipped: incoming.length - added.length };
  });
};

const findProject = (projects, id) => {
  const index = projects.findIndex((project) => project.id === id);
  if (index === -1) {
    throw new RequestError(404, "That repo is no longer on your board.");
  }
  return index;
};

const updateProject = (id, payload) =>
  changeProjects((projects) => {
    const index = findProject(projects, id);
    const project = { ...projects[index] };

    if ("title" in payload) {
      project.title = checkTitle(payload.title);
    }
    if ("repoUrl" in payload) {
      project.repoUrl = checkRepoUrl(payload.repoUrl);
    }
    if ("liveUrl" in payload) {
      project.liveUrl = checkLiveUrl(payload.liveUrl);
    }
    if ("title" in payload || "repoUrl" in payload) {
      checkConflicts(projects, project, id);
    }
    if ("status" in payload) {
      project.status = checkStatus(payload.status);
    }
    if (typeof payload.favorite === "boolean") {
      project.favorite = payload.favorite;
      project.favoriteOrder = payload.favorite ? project.favoriteOrder ?? nextFavoriteOrder(projects) : null;
    }

    projects[index] = project;
    return project;
  });

const deleteProject = (id) =>
  changeProjects((projects) => {
    projects.splice(findProject(projects, id), 1);
    return { success: true };
  });

// Stops a website from reaching the API by pointing its own address at this computer.
const isLocalHost = (host = "") => /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host);

const server = createServer(async (request, response) => {
  try {
    const { pathname, searchParams } = new URL(request.url, `http://localhost:${port}`);
    const { method } = request;

    if (!isLocalHost(request.headers.host)) {
      throw new RequestError(403, "RepoDeck only answers on this computer.");
    }
    if (pathname === "/api/github/accounts" && method === "GET") {
      sendJson(response, 200, await listAccounts());
      return;
    }
    if (pathname === "/api/github/repos" && method === "GET") {
      sendJson(response, 200, await listOwnRepos(searchParams.get("username") ?? ""));
      return;
    }

    if (pathname === "/api/projects" && method === "GET") {
      sendJson(response, 200, await readProjects());
      return;
    }
    if (pathname === "/api/projects" && method === "POST") {
      sendJson(response, 201, await addProject(await parsePayload(request)));
      return;
    }
    if (pathname === "/api/projects/import" && method === "POST") {
      sendJson(response, 200, await importProjects(await parsePayload(request)));
      return;
    }

    const id = pathname.match(/^\/api\/projects\/([^/]+)$/)?.[1];
    if (id && method === "PATCH") {
      sendJson(response, 200, await updateProject(decodeURIComponent(id), await parsePayload(request)));
      return;
    }
    if (id && method === "DELETE") {
      sendJson(response, 200, await deleteProject(decodeURIComponent(id)));
      return;
    }

    sendText(response, 404, "Route not found.");
  } catch (error) {
    if (error instanceof GitHubError) {
      sendText(response, 502, error.message);
      return;
    }
    if (!(error instanceof RequestError)) {
      console.error(error);
    }
    sendText(response, error.status ?? 500, error instanceof RequestError ? error.message : "RepoDeck couldn't read or save your repos.");
  }
});

server.on("error", (error) => {
  console.error(
    error.code === "EADDRINUSE"
      ? `Port ${port} is already in use. RepoDeck may already be running, or set API_PORT to another number.`
      : error
  );
  process.exit(1);
});

// Only this computer can reach the API.
server.listen(port, "127.0.0.1", () => {
  console.log(`RepoDeck API listening on http://localhost:${port}`);
});
