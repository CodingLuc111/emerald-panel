"use client";

import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { toast } from "sonner";
import type { RemoteClient, RemoteEvent, UploadResult } from "@/lib/remote-types";

type RemoteContextValue = {
  client: RemoteClient | null;
  connected: boolean;
  send: <T>(cmd: string, payload?: unknown, timeout?: number) => Promise<T>;
  subscribe: (listener: (e: RemoteEvent & { clientId: string }) => void) => () => void;
  upload: (
    file: File,
    dest: string,
    onProgress?: (pct: number) => void,
  ) => Promise<UploadResult>;
};

const RemoteContext = createContext<RemoteContextValue | null>(null);

export function useRemote() {
  const ctx = useContext(RemoteContext);
  if (!ctx) throw new Error("useRemote must be used inside RemoteProvider");
  return ctx;
}

export function RemoteProvider({
  client,
  connected,
  send: rawSend,
  subscribe,
  children,
}: {
  client: RemoteClient | null;
  connected: boolean;
  send: <T>(clientId: string, cmd: string, payload?: unknown, timeout?: number) => Promise<T>;
  subscribe: (listener: (e: RemoteEvent & { clientId: string }) => void) => () => void;
  children: ReactNode;
}) {
  const [uploading, setUploading] = useState(false);

  const send = useCallback(
    <T,>(cmd: string, payload: unknown = {}, timeout = 30000) => {
      if (!client) return Promise.reject(new Error("No client selected"));
      return rawSend<T>(client.clientId, cmd, payload, timeout);
    },
    [client, rawSend],
  );

  const upload = useCallback(
    async (file: File, dest: string, onProgress?: (pct: number) => void) => {
      if (uploading) throw new Error("Another upload is already running");
      setUploading(true);
      try {
        const begin = await send<{ uploadId: string; path: string }>(
          "fs.upload.begin",
          { name: file.name, size: file.size, dest },
          30000,
        );
        const chunkSize = 768 * 1024;
        let seq = 0;
        for (let offset = 0; offset < file.size; offset += chunkSize) {
          const slice = file.slice(offset, offset + chunkSize);
          const buffer = await slice.arrayBuffer();
          const data = btoa(
            Array.from(new Uint8Array(buffer))
              .map((b) => String.fromCharCode(b))
              .join(""),
          );
          await send(
            "fs.upload.chunk",
            { uploadId: begin.uploadId, seq: seq++, data },
            45000,
          );
          onProgress?.(Math.round((Math.min(file.size, offset + chunkSize) / file.size) * 100));
        }
        await send("fs.upload.end", { uploadId: begin.uploadId }, 60000);
        toast.success(`Uploaded ${file.name}`);
        return { path: begin.path };
      } finally {
        setUploading(false);
      }
    },
    [send, uploading],
  );

  return (
    <RemoteContext.Provider value={{ client, connected, send, subscribe, upload }}>
      {children}
    </RemoteContext.Provider>
  );
}
