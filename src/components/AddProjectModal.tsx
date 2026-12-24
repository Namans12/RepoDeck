import { useState } from "react";
import type { FormEvent } from "react";
import { errorMessage, withProtocol } from "../repoUrl";
import type { ImportResult, NewProject, Project, ProjectStatus } from "../types";
import { GitHubImport } from "./GitHubImport";
import { Modal } from "./Modal";

type AddProjectModalProps = {
  currentStatus: ProjectStatus;
  projects: Project[];
  onClose: () => void;
  onCreateProject: (project: NewProject) => Promise<void>;
  onImportProjects: (projects: NewProject[]) => Promise<ImportResult>;
};

export const AddProjectModal = ({
  currentStatus,
  projects,
  onClose,
  onCreateProject,
  onImportProjects,
}: AddProjectModalProps) => {
  const [source, setSource] = useState<"github" | "manual">("github");
  const [title, setTitle] = useState("");
  const [repoUrl, setRepoUrl] = useState("");
  const [status, setStatus] = useState<ProjectStatus>(currentStatus);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const saveProject = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    setSaving(true);
    try {
      await onCreateProject({ title: title.trim(), repoUrl: withProtocol(repoUrl), status });
      onClose();
    } catch (nextError) {
      setError(errorMessage(nextError, "Unable to save the repo."));
      setSaving(false);
    }
  };

  return (
    <Modal id="add-project-modal" labelledBy="add-project-heading" className="form" onClose={onClose}>
      <header className="dialog-header">
        <div>
          <h2 id="add-project-heading">Add repos</h2>
          <p>From GitHub or by hand</p>
        </div>
        <button
          id="close-add-project-button"
          type="button"
          className="button-log"
          aria-label="Close add repos"
          onClick={onClose}
        >
          ×
        </button>
      </header>

      <div className="source-switch" role="group" aria-label="How to add repos">
        <button type="button" aria-pressed={source === "github"} onClick={() => setSource("github")}>
          From GitHub
        </button>
        <button type="button" aria-pressed={source === "manual"} onClick={() => setSource("manual")}>
          By hand
        </button>
      </div>

      {source === "github" ? (
        <GitHubImport
          currentStatus={currentStatus}
          projects={projects}
          onImportProjects={onImportProjects}
          onClose={onClose}
        />
      ) : (
        <form id="quick-add-project-form" className="dialog-form" onSubmit={saveProject}>
          <label className="field">
            Title
            <input
              id="quick-project-title-input"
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
              id="quick-project-repo-input"
              type="text"
              inputMode="url"
              autoCapitalize="none"
              spellCheck={false}
              required
              placeholder="github.com/username/repo"
              className="input"
              value={repoUrl}
              onChange={(event) => setRepoUrl(event.target.value)}
            />
          </label>
          <div className="dialog-form__row">
            <label className="field">
              Status
              <select
                id="quick-project-status-input"
                className="input"
                value={status}
                onChange={(event) => setStatus(event.target.value as ProjectStatus)}
              >
                <option value="pending">Pending</option>
                <option value="done">Done</option>
              </select>
            </label>
            <button type="submit" className="button-confirm" disabled={saving}>
              Save repo
            </button>
          </div>
          <p className="modal-feedback" id="quick-manager-feedback" role="alert">
            {error}
          </p>
        </form>
      )}
    </Modal>
  );
};
