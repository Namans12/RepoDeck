export const withProtocol = (value: string): string => {
  const trimmed = value.trim();
  return /^[a-z][a-z\d+.-]*:/i.test(trimmed) ? trimmed : `https://${trimmed}`;
};

// Two links with the same key point at the same repo. Keep in step with
// repoUrlKey in server/server.mjs.
export const repoUrlKey = (repoUrl: string): string => {
  try {
    const parsed = new URL(repoUrl.trim());
    const host = parsed.hostname.toLowerCase().replace(/^www\./, "");
    const path = parsed.pathname.toLowerCase().replace(/\/+$/, "").replace(/\.git$/, "");
    return `${host}${path}${parsed.search.toLowerCase()}`;
  } catch {
    return repoUrl;
  }
};

/** The last part of a repo link: "repo" for github.com/username/repo. */
export const repoName = (repoUrl: string): string => {
  const [, , name = ""] = repoUrl
    .trim()
    .replace(/^[a-z][a-z\d+.-]*:\/\//i, "")
    .split(/[?#]/)[0]
    .split("/");
  return name.replace(/\.git$/i, "");
};

export const errorMessage = (error: unknown, fallback: string): string =>
  error instanceof Error && error.message ? error.message : fallback;
