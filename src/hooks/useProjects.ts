import { useCallback, useEffect, useState } from "react";
import { projectApi } from "../api/projects";
import { errorMessage } from "../repoUrl";
import type { ImportResult, NewProject, Project, ProjectPatch } from "../types";

export const useProjects = () => {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);

  const refreshProjects = useCallback(async (): Promise<void> => {
    try {
      setProjects(await projectApi.fetchProjects());
      setError(null);
      setLoadFailed(false);
    } catch (nextError) {
      setError(errorMessage(nextError, "Unable to load your repos."));
      setLoadFailed(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshProjects();
  }, [refreshProjects]);

  const createProject = async (project: NewProject): Promise<void> => {
    await projectApi.createProject(project);
    await refreshProjects();
  };

  const importProjects = async (nextProjects: NewProject[]): Promise<ImportResult> => {
    const result = await projectApi.importProjects(nextProjects);
    await refreshProjects();
    return result;
  };

  const updateProject = async (id: string, patch: ProjectPatch): Promise<void> => {
    await projectApi.updateProject(id, patch);
    await refreshProjects();
  };

  const deleteProject = async (id: string): Promise<void> => {
    await projectApi.deleteProject(id);
    await refreshProjects();
  };

  return {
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
  };
};
