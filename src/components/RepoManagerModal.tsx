import { useState } from "react";
import type { FormEvent } from "react";
import { errorMessage, withProtocol } from "../repoUrl";
import type { Project, ProjectPatch, ProjectStatus } from "../types";
import { Modal } from "./Modal";

type RepoManagerModalProps = {
  projects: Project[];
  onClose: () => void;
  onAddRepos: () => void;
  onUpdateProject: (projectId: string, patch: ProjectPatch) => Promise<void>;
  onDeleteProject: (projectId: string) => Promise<void>;
};

type ManagerRowProps = Pick<RepoManagerModalProps, "onUpdateProject" | "onDeleteProject"> & {
  project: Project;
};

const ManagerRow = ({ project, onUpdateProject, onDeleteProject }: ManagerRowProps) => {
  const [mode, setMode] = useState<"view" | "edit" | "delete">("view");
  const [title, setTitle] = useState(project.title);
  const [repoUrl, setRepoUrl] = useState(project.repoUrl);
  const [error, setError] = useState("");

  const run = async (action: Promise<void>, fallback: string): Promise<boolean> => {
    setError("");
    try {
      await action;
      return true;
    } catch (nextError) {
      setError(errorMessage(nextError, fallback));
      return false;
    }
  };

  const showMode = (nextMode: typeof mode) => {
    setError("");
    setTitle(project.title);
    setRepoUrl(project.repoUrl);
    setMode(nextMode);
  };

  const saveEdit = async (event: FormEvent) => {
    event.preventDefault();
    const saved = await run(
      onUpdateProject(project.id, { title: title.trim(), repoUrl: withProtocol(repoUrl) }),
      "Unable to save the changes."
    );
    if (saved) {
      setMode("view");
    }
  };

  return (
    <article className="project-manager-row" data-project-id={project.id}>
      {mode === "edit" ? (
        <form className="dialog-form manager-edit-form" onSubmit={saveEdit}>
          <label className="field">
            Title
            <input
              type="text"
              required
              maxLength={100}
              autoFocus
              className="input"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
            />
          </label>
          <label className="field">
            Repo link
            <input
              type="text"
              inputMode="url"
              autoCapitalize="none"
              spellCheck={false}
              required
              className="input"
              value={repoUrl}
              onChange={(event) => setRepoUrl(event.target.value)}
            />
          </label>
          <div className="manager-row-buttons">
            <button type="button" className="button-small" onClick={() => showMode("view")}>
              Cancel
            </button>
            <button type="submit" className="button-small button-confirm--primary">
              Save
            </button>
          </div>
        </form>
      ) : (
        <>
          <div className="project-manager-row__info">
            <h3>{project.title}</h3>
            <a href={project.repoUrl} target="_blank" rel="noreferrer noopener">
              {project.repoUrl.replace(/^https?:\/\/(www\.)?/, "")}
            </a>
          </div>

          {mode === "delete" ? (
            <div className="manager-row-buttons">
              <span className="manager-row-question">Remove from your board?</span>
              <button type="button" className="button-small" autoFocus onClick={() => showMode("view")}>
                Keep
              </button>
              <button
                type="button"
                className="button-small button-small--danger manager-confirm-delete"
                onClick={() => void run(onDeleteProject(project.id), "Unable to remove the repo.")}
              >
                Remove
              </button>
            </div>
          ) : (
            <div className="manager-row-buttons">
              <select
                className="manager-status-select button-small"
                aria-label={`Status of ${project.title}`}
                data-project-id={project.id}
                value={project.status}
                onChange={(event) =>
                  void run(
                    onUpdateProject(project.id, { status: event.target.value as ProjectStatus }),
                    "Unable to change the status."
                  )
                }
              >
                <option value="pending">Pending</option>
                <option value="done">Done</option>
              </select>
              <label className="check-label">
                <input
                  className="manager-favorite-input"
                  type="checkbox"
                  data-project-id={project.id}
                  checked={project.favorite}
                  onChange={(event) =>
                    void run(
                      onUpdateProject(project.id, { favorite: event.target.checked }),
                      "Unable to change the favorite."
                    )
                  }
                />
                Favorite
              </label>
              <button
                type="button"
                className="button-small"
                aria-label={`Edit ${project.title}`}
                onClick={() => showMode("edit")}
              >
                Edit
              </button>
              <button
                type="button"
                className="button-small manager-delete-button"
                aria-label={`Remove ${project.title}`}
                data-project-id={project.id}
                onClick={() => showMode("delete")}
              >
                Remove
              </button>
            </div>
          )}
        </>
      )}
      {error ? (
        <p className="modal-feedback" role="alert">
          {error}
        </p>
      ) : null}
    </article>
  );
};

export const RepoManagerModal = ({
  projects,
  onClose,
  onAddRepos,
  onUpdateProject,
  onDeleteProject,
}: RepoManagerModalProps) => {
  const [filter, setFilter] = useState("");
  const search = filter.trim().toLowerCase();
  const visibleProjects = projects.filter((project) =>
    `${project.title} ${project.repoUrl}`.toLowerCase().includes(search)
  );

  return (
    <Modal id="manager-modal" labelledBy="manager-heading" className="form form--wide" onClose={onClose}>
      <header className="dialog-header">
        <div>
          <h2 id="manager-heading">Repo Manager</h2>
          <p>Edit, move or remove repos</p>
        </div>
        <button
          id="close-manager-button"
          type="button"
          className="button-log"
          aria-label="Close repo manager"
          onClick={onClose}
        >
          ×
        </button>
      </header>

      <div className="manager-toolbar">
        <input
          id="manager-filter"
          type="search"
          className="input"
          placeholder="Filter repos"
          aria-label="Filter repos"
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
        />
        <button type="button" className="button-confirm" id="manager-add-button" onClick={onAddRepos}>
          Add repos
        </button>
      </div>

      <div className="dialog-scroll project-manager-list" id="project-manager-list">
        {visibleProjects.map((project) => (
          <ManagerRow
            key={project.id}
            project={project}
            onUpdateProject={onUpdateProject}
            onDeleteProject={onDeleteProject}
          />
        ))}
        {visibleProjects.length ? null : (
          <p className="dialog-empty">
            {projects.length ? `No repos match “${filter.trim()}”.` : "There's nothing on your board yet."}
          </p>
        )}
      </div>
    </Modal>
  );
};
