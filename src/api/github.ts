import { request } from "./projects";

export type GitHubRepo = {
  id: number;
  name: string;
  html_url: string;
  description: string | null;
  homepage: string | null;
  fork: boolean;
  archived: boolean;
  private: boolean;
};

const pageSize = 100;

const failureMessage = (response: Response, username: string): string => {
  if (response.status === 404) {
    return `GitHub has no user called "${username}".`;
  }
  if (response.status === 403 || response.status === 429) {
    const resetsAt = Number(response.headers.get("x-ratelimit-reset")) * 1000;
    const minutes = Math.ceil((resetsAt - Date.now()) / 60_000);
    return minutes > 0
      ? `GitHub's limit for lookups has been reached. Try again in ${minutes} ${minutes === 1 ? "minute" : "minutes"}.`
      : "GitHub's limit for lookups has been reached. Try again later.";
  }
  return "GitHub couldn't list those repos. Try again in a moment.";
};

/** Lists a user's public repos, most recently updated first. */
export const fetchPublicRepos = async (username: string): Promise<GitHubRepo[]> => {
  const repos: GitHubRepo[] = [];

  for (let page = 1; ; page += 1) {
    let response: Response;
    try {
      response = await fetch(
        `https://api.github.com/users/${encodeURIComponent(username)}/repos?sort=pushed&per_page=${pageSize}&page=${page}`,
        { headers: { Accept: "application/vnd.github+json" } }
      );
    } catch {
      throw new Error("Can't reach GitHub. Check your internet connection.");
    }

    if (!response.ok) {
      throw new Error(failureMessage(response, username));
    }

    const nextRepos = (await response.json()) as GitHubRepo[];
    repos.push(...nextRepos);
    if (nextRepos.length < pageSize) {
      return repos;
    }
  }
};

/** The accounts signed in on this computer. Private repos can be listed for these. */
export const fetchSignedInAccounts = () => request<string[]>("/github/accounts");

/** Lists everything a signed-in account owns, private repos included. */
export const fetchOwnRepos = (username: string) =>
  request<GitHubRepo[]>(`/github/repos?username=${encodeURIComponent(username)}`);
