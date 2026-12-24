// Lists private repos with the login that GitHub's own tool, gh, already has on
// this computer. The token is used here only: it is never saved, logged or sent
// to the browser.
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const run = promisify(execFile);
const pageSize = 100;

export class GitHubError extends Error {}

/** The github.com accounts signed in to gh, or none if gh isn't installed. */
export const listAccounts = async () => {
  // gh reports a failure if any one login has expired, but still lists the others.
  const { stdout = "", stderr = "" } = await run("gh", ["auth", "status", "--hostname", "github.com"], {
    timeout: 15_000,
  }).catch((error) => error);
  const logins = `${stdout}${stderr}`.matchAll(/Logged in to github\.com (?:account|as) ([A-Za-z0-9_-]+)/g);
  return [...new Set(Array.from(logins, ([, login]) => login))];
};

const readToken = async (account) => {
  try {
    const { stdout } = await run("gh", ["auth", "token", "--hostname", "github.com", "--user", account], {
      timeout: 15_000,
    });
    return stdout.trim();
  } catch {
    throw new GitHubError(`Can't use the GitHub login for ${account}. Run gh auth login, then try again.`);
  }
};

/** Every repo the account owns, public and private, most recently updated first. */
export const listOwnRepos = async (username) => {
  // Only a name that gh itself listed is ever passed back to it.
  const account = (await listAccounts()).find((login) => login.toLowerCase() === username.toLowerCase());
  if (!account) {
    throw new GitHubError(`${username} isn't signed in on this computer. Run gh auth login, then try again.`);
  }

  const token = await readToken(account);
  const repos = [];
  for (let page = 1; ; page += 1) {
    const response = await fetch(
      `https://api.github.com/user/repos?affiliation=owner&sort=pushed&per_page=${pageSize}&page=${page}`,
      {
        headers: { Accept: "application/vnd.github+json", Authorization: `Bearer ${token}`, "User-Agent": "RepoDeck" },
        signal: AbortSignal.timeout(20_000),
      }
    ).catch(() => {
      throw new GitHubError("Can't reach GitHub. Check your internet connection.");
    });

    if (response.status === 401) {
      throw new GitHubError(`The GitHub login for ${account} has expired. Run gh auth login, then try again.`);
    }
    if (!response.ok) {
      throw new GitHubError("GitHub couldn't list your repos. Try again in a few minutes.");
    }

    const nextRepos = await response.json();
    for (const { id, name, html_url, description, homepage, fork, archived, private: isPrivate } of nextRepos) {
      repos.push({ id, name, html_url, description, homepage, fork, archived, private: isPrivate });
    }
    if (nextRepos.length < pageSize) {
      return repos;
    }
  }
};
