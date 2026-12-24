import type { ImportResult, NewProject, Project, ProjectPatch } from "../types";

const unreachable = "Can't reach the RepoDeck API. Start it with npm start, then try again.";

export const request = async <T>(path: string, method = "GET", body?: unknown): Promise<T> => {
  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new Error(unreachable);
  }

  if (!response.ok) {
    // An empty error comes from Vite's proxy when the API isn't running.
    throw new Error((await response.text()) || unreachable);
  }

  return (await response.json()) as T;
};

export const projectApi = {
  fetchProjects: () => request<Project[]>("/projects"),
  createProject: (project: NewProject) => request<Project>("/projects", "POST", project),
  importProjects: (projects: NewProject[]) => request<ImportResult>("/projects/import", "POST", { projects }),
  updateProject: (id: string, patch: ProjectPatch) =>
    request<Project>(`/projects/${encodeURIComponent(id)}`, "PATCH", patch),
  deleteProject: (id: string) => request<{ success: true }>(`/projects/${encodeURIComponent(id)}`, "DELETE"),
};
