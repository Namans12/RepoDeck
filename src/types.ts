export type ProjectStatus = "done" | "pending";

export type Project = {
  id: string;
  title: string;
  repoUrl: string;
  liveUrl: string | null;
  status: ProjectStatus;
  favorite: boolean;
  favoriteOrder: number | null;
};

export type NewProject = Pick<Project, "title" | "repoUrl" | "liveUrl" | "status">;

export type ProjectPatch = Partial<Pick<Project, "title" | "repoUrl" | "liveUrl" | "status" | "favorite">>;

export type ImportResult = {
  added: number;
  skipped: number;
};
