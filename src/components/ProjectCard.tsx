import type { Project } from "../types";
import { Tip } from "./Tip";

const githubIcon = (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.09 3.29 9.41 7.86 10.94.58.11.79-.25.79-.56 0-.27-.01-1.17-.02-2.12-3.2.69-3.88-1.36-3.88-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.35.95.1-.75.4-1.25.72-1.54-2.55-.29-5.23-1.28-5.23-5.68 0-1.25.45-2.27 1.18-3.07-.12-.29-.51-1.46.11-3.05 0 0 .96-.31 3.15 1.17a10.9 10.9 0 0 1 5.74 0c2.19-1.48 3.14-1.17 3.14-1.17.63 1.59.24 2.76.12 3.05.73.8 1.18 1.82 1.18 3.07 0 4.41-2.68 5.39-5.24 5.67.41.35.78 1.05.78 2.11 0 1.52-.01 2.75-.01 3.12 0 .31.21.68.8.56A11.5 11.5 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
  </svg>
);

const liveIcon = (
  <svg className="card-icon__stroked" viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="12" cy="12" r="10" />
    <path d="M2 12h20M12 2c3 3 4.2 6.4 4.2 10S15 19 12 22c-3-3-4.2-6.4-4.2-10S9 5 12 2Z" />
  </svg>
);

const editIcon = (
  <svg className="card-icon__stroked" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M4 20l1.2-4.8L16.4 4a2 2 0 0 1 2.8 0l.8.8a2 2 0 0 1 0 2.8L8.8 18.8 4 20ZM14.4 6l3.6 3.6" />
  </svg>
);

type ProjectCardProps = {
  index: number;
  project: Project;
  onFavoriteChange: (projectId: string, favorite: boolean) => void;
  onEdit: (projectId: string) => void;
  onRequestDone: (projectId: string) => void;
};

export const ProjectCard = ({
  index,
  project,
  onFavoriteChange,
  onEdit,
  onRequestDone,
}: ProjectCardProps) => {
  const favoriteId = `favorite-${project.id}`;
  const doneId = `done-${project.id}`;
  const showDoneToggle = project.status !== "done";

  return (
    <article
      className={`project-card card-gradient-${index % 8}${project.favorite ? " project-card--favorite" : ""}`}
      data-project-id={project.id}
    >
      <div className="project-card__top">
        <h2>{project.title}</h2>
        <div className="heart-container project-favorite-toggle has-tip">
          <input
            id={favoriteId}
            className="checkbox"
            type="checkbox"
            aria-label={`Favorite ${project.title}`}
            data-project-id={project.id}
            checked={project.favorite}
            onChange={(event) => onFavoriteChange(project.id, event.target.checked)}
          />
          <div className="svg-container">
            <svg xmlns="http://www.w3.org/2000/svg" className="svg-outline" viewBox="0 0 24 24">
              <path d="M17.5,1.917a6.4,6.4,0,0,0-5.5,3.3,6.4,6.4,0,0,0-5.5-3.3A6.8,6.8,0,0,0,0,8.967c0,4.547,4.786,9.513,8.8,12.88a4.974,4.974,0,0,0,6.4,0C19.214,18.48,24,13.514,24,8.967A6.8,6.8,0,0,0,17.5,1.917Zm-3.585,18.4a2.973,2.973,0,0,1-3.83,0C4.947,16.006,2,11.87,2,8.967a4.8,4.8,0,0,1,4.5-5.05A4.8,4.8,0,0,1,11,8.967a1,1,0,0,0,2,0,4.8,4.8,0,0,1,4.5-5.05A4.8,4.8,0,0,1,22,8.967C22,11.87,19.053,16.006,13.915,20.313Z"></path>
            </svg>
            <svg xmlns="http://www.w3.org/2000/svg" className="svg-filled" viewBox="0 0 24 24">
              <path d="M17.5,1.917a6.4,6.4,0,0,0-5.5,3.3,6.4,6.4,0,0,0-5.5-3.3A6.8,6.8,0,0,0,0,8.967c0,4.547,4.786,9.513,8.8,12.88a4.974,4.974,0,0,0,6.4,0C19.214,18.48,24,13.514,24,8.967A6.8,6.8,0,0,0,17.5,1.917Z"></path>
            </svg>
          </div>
          <Tip side="below-end">{project.favorite ? "Remove from favorites" : "Add to favorites"}</Tip>
        </div>
      </div>

      <div className="project-card__actions">
        <div className="project-card__links">
          <a
            className="card-icon project-github-link has-tip"
            href={project.repoUrl}
            target="_blank"
            rel="noreferrer noopener"
            aria-label={`Open ${project.title} on GitHub`}
          >
            {githubIcon}
            <Tip side="above-start">Open on GitHub</Tip>
          </a>
          {project.liveUrl ? (
            <a
              className="card-icon project-live-link has-tip"
              href={project.liveUrl}
              target="_blank"
              rel="noreferrer noopener"
              aria-label={`Open the live site of ${project.title}`}
            >
              {liveIcon}
              <Tip side="above-start">Open live site</Tip>
            </a>
          ) : null}
          <button
            type="button"
            className="card-icon project-edit-button has-tip"
            aria-label={`Edit ${project.title}`}
            onClick={() => onEdit(project.id)}
          >
            {editIcon}
            <Tip side="above-start">Rename or edit</Tip>
          </button>
        </div>
        {showDoneToggle ? (
          <label
            className="project-tickbox project-tickbox--pending has-tip"
            data-project-id={project.id}
            htmlFor={doneId}
          >
            <input
              id={doneId}
              type="checkbox"
              aria-label={`Mark ${project.title} as done`}
              checked={false}
              onChange={() => {
                onRequestDone(project.id);
              }}
            />
            <div className="checkmark">
              <svg className="tick-mark" viewBox="0 0 58 58" aria-hidden="true">
                <path className="tick-path tick-stroke--short" d="M17 30.5L25 38.5" />
                <path className="tick-path tick-stroke--long" d="M25 38.5L42 21.5" />
              </svg>
            </div>
            <Tip side="above-end">Mark as done</Tip>
          </label>
        ) : null}
      </div>
    </article>
  );
};
