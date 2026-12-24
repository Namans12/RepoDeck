import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { AccountSwitch } from "./components/AccountSwitch";
import { ProjectCard } from "./components/ProjectCard";
import { AddProjectModal } from "./components/AddProjectModal";
import { EditRepoModal } from "./components/EditRepoModal";
import { RepoManagerModal } from "./components/RepoManagerModal";
import { DoneConfirmModal } from "./components/DoneConfirmModal";
import { ThemeSwitch } from "./components/ThemeSwitch";
import { Tip } from "./components/Tip";
import { useProjects } from "./hooks/useProjects";
import { errorMessage, repoOwner } from "./repoUrl";
import type { NewProject, Project, ProjectStatus } from "./types";

const sortProjects = (items: Project[]): Project[] =>
  [...items].sort((left, right) => {
    if (left.favorite !== right.favorite) {
      return left.favorite ? -1 : 1;
    }

    if (left.favorite && right.favorite) {
      const leftOrder = left.favoriteOrder ?? Number.MAX_SAFE_INTEGER;
      const rightOrder = right.favoriteOrder ?? Number.MAX_SAFE_INTEGER;
      if (leftOrder !== rightOrder) {
        return leftOrder - rightOrder;
      }
    }

    return left.title.localeCompare(right.title);
  });

const sameAccount = (left: string, right: string) => left.toLowerCase() === right.toLowerCase();

/** Every account with a repo on the board, in alphabetical order. */
const listAccounts = (projects: Project[]): string[] => {
  const accounts = new Map<string, string>();
  for (const { repoUrl } of projects) {
    const owner = repoOwner(repoUrl);
    if (owner && !accounts.has(owner.toLowerCase())) {
      accounts.set(owner.toLowerCase(), owner);
    }
  }
  return [...accounts.values()].sort((left, right) => left.localeCompare(right));
};

export const App = () => {
  const {
    projects,
    loading,
    loadFailed,
    error,
    setError,
    refreshProjects,
    createProject,
    importProjects,
    updateProject,
    deleteProject,
  } = useProjects();
  const projectGridRef = useRef<HTMLElement | null>(null);
  const previousCardPositionsRef = useRef<Map<string, { left: number; top: number }>>(new Map());
  const reorderCleanupTimersRef = useRef<Map<HTMLElement, number>>(new Map());
  const [currentProjectStatus, setCurrentProjectStatus] = useState<ProjectStatus>(() => {
    const savedStatus = localStorage.getItem("project-view");
    return savedStatus === "done" || savedStatus === "pending" ? savedStatus : "pending";
  });
  const [savedAccount, setSavedAccount] = useState(() => localStorage.getItem("project-account"));
  const [searchTerm, setSearchTerm] = useState("");
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [managerOpen, setManagerOpen] = useState(false);
  const [editingProjectId, setEditingProjectId] = useState<string | null>(null);
  const [pendingDoneProjectId, setPendingDoneProjectId] = useState<string | null>(null);

  useEffect(() => {
    localStorage.setItem("project-view", currentProjectStatus);
  }, [currentProjectStatus]);

  const updateFromCard = (projectId: string, patch: { favorite?: boolean; status?: ProjectStatus }) =>
    updateProject(projectId, patch).catch((nextError) => setError(errorMessage(nextError, "Unable to update the repo.")));

  const chooseAccount = (nextAccount: string | null) => {
    setSavedAccount(nextAccount);
    if (nextAccount) {
      localStorage.setItem("project-account", nextAccount);
    } else {
      localStorage.removeItem("project-account");
    }
  };

  const accounts = listAccounts(projects);
  // With one account left there is nothing to switch between, so show everything.
  const account =
    accounts.length > 1 ? accounts.find((name) => savedAccount && sameAccount(name, savedAccount)) ?? null : null;
  const accountProjects = account
    ? projects.filter((project) => sameAccount(repoOwner(project.repoUrl), account))
    : projects;

  // Never hide a repo that was just added.
  const showAdded = (added: NewProject[]) => {
    if (account && added.some((project) => !sameAccount(repoOwner(project.repoUrl), account))) {
      chooseAccount(null);
    }
  };

  const normalizedSearch = searchTerm.trim().toLowerCase();
  const matchingProjects = sortProjects(accountProjects).filter((project) =>
    project.title.toLowerCase().includes(normalizedSearch)
  );
  const visibleProjects = matchingProjects.filter((project) => project.status === currentProjectStatus);
  const otherMatches = matchingProjects.length - visibleProjects.length;
  const otherStatus: ProjectStatus = currentProjectStatus === "done" ? "pending" : "done";
  const doneCount = accountProjects.filter((project) => project.status === "done").length;
  const pendingDoneProject = projects.find((project) => project.id === pendingDoneProjectId);
  const editingProject = projects.find((project) => project.id === editingProjectId);
  const visibleProjectOrderKey = visibleProjects.map((project) => project.id).join("|");

  useLayoutEffect(() => {
    const grid = projectGridRef.current;
    if (!grid) {
      return;
    }

    // Measured from the grid, so scrolling between two changes doesn't count as movement.
    const gridRect = grid.getBoundingClientRect();
    const cards = Array.from(grid.querySelectorAll<HTMLElement>(".project-card[data-project-id]"));
    const nextPositions = new Map<string, { left: number; top: number }>();

    for (const card of cards) {
      const projectId = card.dataset.projectId;
      if (projectId) {
        const cardRect = card.getBoundingClientRect();
        nextPositions.set(projectId, { left: cardRect.left - gridRect.left, top: cardRect.top - gridRect.top });
      }
    }

    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!prefersReducedMotion) {
      for (const card of cards) {
        const projectId = card.dataset.projectId;
        if (!projectId) {
          continue;
        }

        const previous = previousCardPositionsRef.current.get(projectId);
        const next = nextPositions.get(projectId);
        if (!previous || !next) {
          continue;
        }

        const deltaX = previous.left - next.left;
        const deltaY = previous.top - next.top;
        if (Math.abs(deltaX) < 1 && Math.abs(deltaY) < 1) {
          continue;
        }

        const activeTimer = reorderCleanupTimersRef.current.get(card);
        if (typeof activeTimer === "number") {
          window.clearTimeout(activeTimer);
        }

        card.getAnimations().forEach((animation) => animation.cancel());
        card.classList.add("project-card--reordering");
        card.animate(
          [
            { transform: `translate3d(${deltaX}px, ${deltaY}px, 0)` },
            { transform: "translate3d(0, 0, 0)" },
          ],
          {
            duration: 520,
            easing: "cubic-bezier(0.22, 1, 0.36, 1)",
          }
        );

        const cleanupTimer = window.setTimeout(() => {
          card.classList.remove("project-card--reordering");
          reorderCleanupTimersRef.current.delete(card);
        }, 560);

        reorderCleanupTimersRef.current.set(card, cleanupTimer);
      }
    }

    previousCardPositionsRef.current = nextPositions;
  }, [visibleProjectOrderKey]);

  useEffect(
    () => () => {
      for (const timer of reorderCleanupTimersRef.current.values()) {
        window.clearTimeout(timer);
      }
      reorderCleanupTimersRef.current.clear();
    },
    []
  );

  const openAddModal = () => {
    setManagerOpen(false);
    setAddModalOpen(true);
  };

  return (
    <div className="page-shell">
      <nav className="navbar">
        <div className="brand">RepoDeck</div>
        <ThemeSwitch />
      </nav>

      <main className="hero">
        <div className="hero-top">
          <div className="hero-title-row">
            <h1 id="project-heading">{currentProjectStatus === "done" ? "Done" : "Pending"}</h1>
            <div className="hero-tools">
              <button
                id="add-project-button"
                className="add-project-button has-tip"
                type="button"
                aria-label="Add repos"
                onClick={openAddModal}
              >
                <span className="add-project-button__plus" aria-hidden="true">+</span>
                <Tip side="below">Add repos</Tip>
              </button>
              <div className="search-shell">
                <div className="project-search-container has-tip">
                  <input
                    type="search"
                    id="project-search-input"
                    className="project-search-input"
                    placeholder="Search repos"
                    aria-label="Search repos"
                    value={searchTerm}
                    onChange={(event) => setSearchTerm(event.target.value)}
                  />
                  <div className="project-search-icon" aria-hidden="true">
                    <svg xmlns="http://www.w3.org/2000/svg" className="ionicon" viewBox="0 0 512 512">
                      <path d="M221.09 64a157.09 157.09 0 10157.09 157.09A157.1 157.1 0 00221.09 64z" fill="none" stroke="currentColor" strokeMiterlimit="10" strokeWidth="32" />
                      <path fill="none" stroke="currentColor" strokeLinecap="round" strokeMiterlimit="10" strokeWidth="32" d="M338.29 338.29L448 448" />
                    </svg>
                  </div>
                  <Tip side="below">Search repos</Tip>
                </div>
              </div>
            </div>
          </div>

          <label className="switch status-switch" aria-label="Toggle pending and done projects">
            <input
              className="switch__input"
              id="status-toggle"
              type="checkbox"
              role="switch"
              aria-label="Toggle pending and done projects"
              checked={currentProjectStatus === "done"}
              onChange={(event) => setCurrentProjectStatus(event.target.checked ? "done" : "pending")}
            />
            <span className="switch__base-outer"></span>
            <span className="switch__base-inner"></span>
            <svg className="switch__base-neon" viewBox="0 0 40 24" width="40" height="24" aria-hidden="true">
              <defs>
                <filter id="switch-glow">
                  <feGaussianBlur result="coloredBlur" stdDeviation="1"></feGaussianBlur>
                  <feMerge>
                    <feMergeNode in="coloredBlur"></feMergeNode>
                    <feMergeNode in="SourceGraphic"></feMergeNode>
                  </feMerge>
                </filter>
                <linearGradient id="switch-gradient1" x1="0" y1="0" x2="1" y2="0">
                  <stop className="switch-stop-1" offset="0%" stopColor="hsl(var(--filter-on-hue1),90%,70%)" />
                  <stop className="switch-stop-2" offset="100%" stopColor="hsl(var(--filter-on-hue2),90%,70%)" />
                </linearGradient>
                <linearGradient id="switch-gradient2" x1="0.7" y1="0" x2="0.3" y2="1">
                  <stop className="switch-stop-3" offset="25%" stopColor="hsla(var(--filter-on-hue1),90%,70%,0)" />
                  <stop className="switch-stop-4" offset="50%" stopColor="hsla(var(--filter-on-hue1),90%,70%,0.3)" />
                  <stop className="switch-stop-5" offset="100%" stopColor="hsla(var(--filter-on-hue2),90%,70%,0.3)" />
                </linearGradient>
              </defs>
              <path fill="none" filter="url(#switch-glow)" stroke="url(#switch-gradient1)" strokeWidth="1" strokeDasharray="0 104.26 0" strokeDashoffset="0.01" strokeLinecap="round" d="m.5,12C.5,5.649,5.649.5,12,.5h16c6.351,0,11.5,5.149,11.5,11.5s-5.149,11.5-11.5,11.5H12C5.649,23.5.5,18.351.5,12Z"></path>
            </svg>
            <span className="switch__knob-shadow"></span>
            <span className="switch__knob-container">
              <span className="switch__knob">
                <svg className="switch__knob-neon" viewBox="0 0 48 48" width="48" height="48" aria-hidden="true">
                  <circle fill="none" stroke="url(#switch-gradient2)" strokeDasharray="0 90.32 0 54.19" strokeLinecap="round" strokeWidth="1" r="23" cx="24" cy="24" transform="rotate(-112.5,24,24)" />
                </svg>
              </span>
            </span>
            <span className="switch__led"></span>
            <span className="switch__text">Project status filter</span>
          </label>
        </div>

        <div className="board-bar">
          <p id="project-count">
            {loading || loadFailed ? "" : `${accountProjects.length - doneCount} pending · ${doneCount} done`}
          </p>
          {accounts.length > 1 ? <AccountSwitch accounts={accounts} value={account} onChange={chooseAccount} /> : null}
          <button
            id="open-manager-button"
            className="repo-manager-button"
            type="button"
            onClick={() => setManagerOpen(true)}
          >
            Repo Manager
          </button>
        </div>

        {error ? (
          <div className="status-banner" id="api-status" role="alert">
            <span>{error}</span>
            <button type="button" onClick={() => (loadFailed ? void refreshProjects() : setError(null))}>
              {loadFailed ? "Try again" : "Dismiss"}
            </button>
          </div>
        ) : null}

        <section ref={projectGridRef} className="project-grid" id="project-grid" aria-label="Repos" aria-busy={loading}>
          {visibleProjects.map((project, index) => (
            <ProjectCard
              key={project.id}
              index={index}
              project={project}
              onFavoriteChange={(projectId, favorite) => void updateFromCard(projectId, { favorite })}
              onEdit={setEditingProjectId}
              onRequestDone={setPendingDoneProjectId}
            />
          ))}
          {visibleProjects.length || (loadFailed && !projects.length) ? null : (
            <div className="empty-state">
              {loading ? (
                <p>Loading your repos…</p>
              ) : !projects.length ? (
                <>
                  <p>Your board is empty. Add your first repos to get started.</p>
                  <button type="button" onClick={openAddModal}>
                    Add repos
                  </button>
                </>
              ) : (
                <>
                  <p>
                    {normalizedSearch
                      ? `No ${currentProjectStatus} repos match “${searchTerm.trim()}”.`
                      : currentProjectStatus === "pending"
                        ? `Nothing pending${account ? ` for ${account}` : ""}. Everything here is done.`
                        : `Nothing done yet${account ? ` for ${account}` : ""}. Tick a pending repo when you finish it.`}
                  </p>
                  {otherMatches ? (
                    <button type="button" onClick={() => setCurrentProjectStatus(otherStatus)}>
                      Show {otherMatches} {otherStatus}
                    </button>
                  ) : null}
                </>
              )}
            </div>
          )}
        </section>

        {addModalOpen ? (
          <AddProjectModal
            currentStatus={currentProjectStatus}
            projects={projects}
            onClose={() => setAddModalOpen(false)}
            onCreateProject={async (project) => {
              await createProject(project);
              showAdded([project]);
            }}
            onImportProjects={async (nextProjects) => {
              const result = await importProjects(nextProjects);
              showAdded(nextProjects);
              return result;
            }}
          />
        ) : null}

        {managerOpen ? (
          <RepoManagerModal
            projects={sortProjects(projects)}
            onClose={() => setManagerOpen(false)}
            onAddRepos={openAddModal}
            onUpdateProject={updateProject}
            onDeleteProject={deleteProject}
          />
        ) : null}

        {editingProject ? (
          <EditRepoModal
            project={editingProject}
            onSave={(patch) => updateProject(editingProject.id, patch)}
            onClose={() => setEditingProjectId(null)}
          />
        ) : null}

        {pendingDoneProject ? (
          <DoneConfirmModal
            title={pendingDoneProject.title}
            onCancel={() => setPendingDoneProjectId(null)}
            onConfirm={() => {
              setPendingDoneProjectId(null);
              void updateFromCard(pendingDoneProject.id, { status: "done" });
            }}
          />
        ) : null}
      </main>
    </div>
  );
};
