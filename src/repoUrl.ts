export const withProtocol = (value: string): string => {
  const trimmed = value.trim();
  return /^[a-z][a-z\d+.-]*:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
};

export const optionalUrl = (value: string): string | null => (value.trim() ? withProtocol(value) : null);

/** GitHub lets people type anything as a homepage, so only real web addresses count. */
export const homepageUrl = (homepage: string | null): string | null => {
  const url = optionalUrl(homepage ?? "");
  try {
    const { protocol, hostname } = new URL(url ?? "");
    return /^https?:$/.test(protocol) && hostname.includes(".") ? url : null;
  } catch {
    return null;
  }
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

/** The account a repo link belongs to: "username" for github.com/username/repo. */
export const repoOwner = (repoUrl: string): string => {
  try {
    return new URL(repoUrl).pathname.split("/")[1] ?? "";
  } catch {
    return "";
  }
};

export const errorMessage = (error: unknown, fallback: string): string =>
  error instanceof Error && error.message ? error.message : fallback;
