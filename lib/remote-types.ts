export type RemoteClient = {
  id: string;
  clientId: string;
  hostname: string;
  user: string;
  ip: string;
  geo: string | null;
  os: string;
  browser: string | null;
  version: string | null;
  ping: number;
  online: boolean;
  connectedAt: string;
  lastSeen: string;
};

export type FileEntry = {
  name: string;
  isDir: boolean;
  size: number;
  modified: string;
  type: string;
  hidden: boolean;
};

export type FileList = {
  path: string;
  entries: FileEntry[];
  drives?: string[];
};

export type ProcessInfo = {
  pid: number;
  name: string;
  cpu: number;
  ram: number;
};

export type ScreenFrame = {
  mime: string;
  data: string;
  width?: number;
  height?: number;
};

export type RemoteEvent = {
  event: string;
  data: Record<string, unknown>;
};

export type UploadResult = { path: string };
