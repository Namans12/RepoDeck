import type { Project, ProjectPatch } from "../types";
import { EditRepoForm } from "./EditRepoForm";
import { Modal } from "./Modal";

type EditRepoModalProps = {
  project: Project;
  onSave: (patch: ProjectPatch) => Promise<void>;
  onClose: () => void;
};

export const EditRepoModal = ({ project, onSave, onClose }: EditRepoModalProps) => (
  <Modal id="edit-repo-modal" labelledBy="edit-repo-heading" className="form form--edit" onClose={onClose}>
    <header className="dialog-header">
      <div>
        <h2 id="edit-repo-heading">Edit repo</h2>
        <p>Rename it or change its links</p>
      </div>
      <button type="button" className="button-log" aria-label="Close edit repo" onClick={onClose}>
        ×
      </button>
    </header>
    <EditRepoForm project={project} onSave={onSave} onClose={onClose} />
  </Modal>
);
