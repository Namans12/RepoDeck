import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { fetchOwnRepos, fetchPublicRepos, fetchSignedInAccounts } from "../api/github";
import type { GitHubRepo } from "../api/github";
import { errorMessage, homepageUrl, repoUrlKey } from "../repoUrl";
import type { ImportResult, NewProject, Project, ProjectStatus } from "../types";
import { StatusSelect } from "./StatusSelect";

type GitHubImportProps = {
  currentStatus: ProjectStatus;
  projects: Project[];
  onImportProjects: (projects: NewProject[]) => Promise<ImportResult>;
  onClose: () => void;
};

const repoCount = (count: number) => `${count} ${count === 1 ? "repo" : "repos"}`;

export const GitHubImport = ({ currentStatus, projects, onImportProjects, onClose }: GitHubImportProps) => {
  const [username, setUsername] = useState(() => localStorage.getItem("github-username") ?? "");
  const [accounts, setAccounts] = useState<string[]>([]);
  const [includePrivate, setIncludePrivate] = useState(false);
  const [repos, setRepos] = useState<GitHubRepo[] | null>(null);
  const [selected, setSelected] = useState<ReadonlySet<number>>(new Set());
  const [filter, setFilter] = useState("");
  const [status, setStatus] = useState<ProjectStatus>(currentStatus);
  const [busy, setBusy] = useState<"finding" | "adding" | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    // Without gh there are no accounts to offer, and public repos still work.
    fetchSignedInAccounts().then(setAccounts, () => setAccounts([]));
  }, []);

  const name = username.trim().replace(/^@/, "");
  const signedIn = accounts.some((account) => account.toLowerCase() === name.toLowerCase());
  const withPrivate = signedIn && includePrivate;

  const onBoard = new Set(projects.map((project) => repoUrlKey(project.repoUrl)));
  const isOnBoard = (repo: GitHubRepo) => onBoard.has(repoUrlKey(repo.html_url));

  const search = filter.trim().toLowerCase();
  // Repos that can still be added come first; each group stays in GitHub's order.
  const visibleRepos = (repos ?? [])
    .filter((repo) => `${repo.name} ${repo.description ?? ""}`.toLowerCase().includes(search))
    .sort((left, right) => Number(isOnBoard(left)) - Number(isOnBoard(right)));
  const selectableRepos = visibleRepos.filter((repo) => !isOnBoard(repo));
  const allSelected = selectableRepos.length > 0 && selectableRepos.every((repo) => selected.has(repo.id));

  const setRepoSelection = (reposToChange: GitHubRepo[], select: boolean) => {
    const next = new Set(selected);
    for (const repo of reposToChange) {
      if (select) {
        next.add(repo.id);
      } else {
        next.delete(repo.id);
      }
    }
    setSelected(next);
  };

  const clearResults = () => {
    setRepos(null);
    setError("");
  };

  const findRepos = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    setRepos(null);
    setSelected(new Set());
    setFilter("");
    setBusy("finding");
    try {
      setRepos(await (withPrivate ? fetchOwnRepos(name) : fetchPublicRepos(name)));
      localStorage.setItem("github-username", name);
    } catch (nextError) {
      setError(errorMessage(nextError, "Unable to list those repos."));
    } finally {
      setBusy(null);
    }
  };

  const addRepos = async () => {
    setError("");
    setBusy("adding");
    try {
      await onImportProjects(
        (repos ?? [])
          .filter((repo) => selected.has(repo.id))
          .map((repo) => ({
            title: repo.name,
            repoUrl: repo.html_url,
            liveUrl: homepageUrl(repo.homepage),
            status,
          }))
      );
      onClose();
    } catch (nextError) {
      setError(errorMessage(nextError, "Unable to add those repos."));
      setBusy(null);
    }
  };

  return (
    <>
      <form className="dialog-form__row" id="github-import-form" onSubmit={findRepos}>
        <label className="field">
          GitHub username
          <input
            id="github-username-input"
            type="text"
            required
            autoFocus
            data-autofocus
            autoCapitalize="none"
            autoComplete="off"
            spellCheck={false}
            className="input"
            value={username}
            onChange={(event) => {
              setUsername(event.target.value);
              clearResults();
            }}
            disabled={busy !== null}
          />
        </label>
        <button type="submit" className="button-confirm" disabled={busy !== null}>
          {busy === "finding" ? "Finding…" : "Find repos"}
        </button>
      </form>

      {accounts.length ? (
        <div className="account-bar" id="github-accounts">
          <span>Your accounts</span>
          {accounts.map((account) => (
            <button
              key={account}
              type="button"
              className="button-small"
              aria-pressed={account.toLowerCase() === name.toLowerCase()}
              disabled={busy !== null}
              onClick={() => {
                setUsername(account);
                clearResults();
              }}
            >
              {account}
            </button>
          ))}
          {signedIn ? (
            <label className="check-label">
              <input
                id="include-private-repos"
                type="checkbox"
                checked={includePrivate}
                disabled={busy !== null}
                onChange={(event) => {
                  setIncludePrivate(event.target.checked);
                  clearResults();
                }}
              />
              Include private
            </label>
          ) : null}
        </div>
      ) : null}

      {repos ? null : (
        <p className="dialog-empty dialog-empty--fill">
          {busy === "finding"
            ? "Looking for repos…"
            : withPrivate
              ? "Private repos are read with the GitHub login on this computer. Anything you add stays in a file on it."
              : "Enter a username to list its public repos, then tick the ones you want."}
        </p>
      )}

      {repos?.length === 0 ? (
        <p className="dialog-empty dialog-empty--fill">This account has no {withPrivate ? "" : "public "}repos.</p>
      ) : null}

      {repos?.length ? (
        <>
          <div className="import-toolbar">
            <label className="check-label">
              <input
                id="select-all-repos"
                type="checkbox"
                checked={allSelected}
                disabled={!selectableRepos.length}
                onChange={(event) => setRepoSelection(selectableRepos, event.target.checked)}
              />
              Select all
            </label>
            <input
              id="github-repo-filter"
              type="search"
              className="input"
              placeholder="Filter repos"
              aria-label="Filter repos"
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
            />
          </div>

          <ul className="dialog-scroll import-list" id="github-repo-list">
            {visibleRepos.map((repo) => {
              const added = isOnBoard(repo);
              const kind = repo.archived ? "Archived" : repo.fork ? "Fork" : "";
              const note = [repo.private ? "Private" : "", added ? "On your board" : kind].filter(Boolean).join(" · ");
              return (
                <li key={repo.id}>
                  <label className={`import-row${added ? " import-row--added" : ""}`}>
                    <input
                      type="checkbox"
                      checked={added || selected.has(repo.id)}
                      disabled={added}
                      onChange={(event) => setRepoSelection([repo], event.target.checked)}
                    />
                    <span className="import-row__text">
                      <strong>{repo.name}</strong>
                      {repo.description ? <span>{repo.description}</span> : null}
                    </span>
                    {note ? <span className="import-row__note">{note}</span> : null}
                  </label>
                </li>
              );
            })}
            {visibleRepos.length ? null : <li className="dialog-empty">No repos match “{filter.trim()}”.</li>}
          </ul>

          <div className="dialog-footer">
            <div className="field">
              Add as
              <StatusSelect id="github-status-input" label="Add as" value={status} onChange={setStatus} />
            </div>
            <button
              id="add-selected-repos"
              type="button"
              className="button-confirm button-confirm--primary"
              disabled={!selected.size || busy !== null}
              onClick={() => void addRepos()}
            >
              {selected.size ? `Add ${repoCount(selected.size)}` : "Add repos"}
            </button>
          </div>
        </>
      ) : null}

      <p className="modal-feedback" id="github-import-feedback" role="alert">
        {error}
      </p>
    </>
  );
};
