import { useState } from "react";
import type { FormEvent } from "react";
import { errorMessage, optionalUrl, withProtocol } from "../repoUrl";
import type { Project, ProjectPatch } from "../types";

type EditRepoFormProps = {
  project: Project;
  onSave: (patch: ProjectPatch) => Promise<void>;
  onClose: () => void;
};

export const EditRepoForm = ({ project, onSave, onClose }: EditRepoFormProps) => {
  const [title, setTitle] = useState(project.title);
  const [repoUrl, setRepoUrl] = useState(project.repoUrl);
  const [liveUrl, setLiveUrl] = useState(project.liveUrl ?? "");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const save = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    setSaving(true);
    try {
      await onSave({ title: title.trim(), repoUrl: withProtocol(repoUrl), liveUrl: optionalUrl(liveUrl) });
      onClose();
    } catch (nextError) {
      setError(errorMessage(nextError, "Unable to save the changes."));
      setSaving(false);
    }
  };

  return (
    <form className="dialog-form edit-repo-form" onSubmit={save}>
      <label className="field">
        Title
        <input
          type="text"
          required
          maxLength={100}
          autoFocus
          data-autofocus
          autoComplete="off"
          className="input"
          value={title}
          onFocus={(event) => event.target.select()}
          onChange={(event) => setTitle(event.target.value)}
        />
      </label>
      <label className="field">
        Repo link
        <input
          type="text"
          inputMode="url"
          autoCapitalize="none"
          autoComplete="off"
          spellCheck={false}
          required
          className="input"
          value={repoUrl}
          onChange={(event) => setRepoUrl(event.target.value)}
        />
      </label>
      <label className="field">
        Live link (optional)
        <input
          type="text"
          inputMode="url"
          autoCapitalize="none"
          autoComplete="off"
          spellCheck={false}
          placeholder="my-project.vercel.app"
          className="input"
          value={liveUrl}
          onChange={(event) => setLiveUrl(event.target.value)}
        />
      </label>
      <p className="modal-feedback" role="alert">
        {error}
      </p>
      <div className="manager-row-buttons">
        <button type="button" className="button-small" onClick={onClose}>
          Cancel
        </button>
        <button type="submit" className="button-small button-confirm--primary" disabled={saving}>
          Save
        </button>
      </div>
    </form>
  );
};
