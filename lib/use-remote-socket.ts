"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import type { RemoteClient, RemoteEvent } from "@/lib/remote-types";

type Pending = {
  resolve: (value: unknown) => void;
  reject: (error: Error) => void;
  timer: ReturnType<typeof setTimeout>;
};

type Options = {
  onClients: (clients: RemoteClient[]) => void;
  onEvent: (event: RemoteEvent & { clientId: string }) => void;
};

export function useRemoteSocket({ onClients, onEvent }: Options) {
  const wsRef = useRef<WebSocket | null>(null);
  const pending = useRef(new Map<string, Pending>());
  const listeners = useRef(new Set<(e: RemoteEvent & { clientId: string }) => void>());
  const retryRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const closedRef = useRef(false);
  const [connected, setConnected] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    listeners.current.add(onEvent);
    return () => {
      listeners.current.delete(onEvent);
    };
  }, [onEvent]);

  const connect = useCallback(async () => {
    closedRef.current = false;
    try {
      const res = await fetch("/api/ws/ticket", { method: "POST" });
      if (!res.ok) throw new Error("Could not get a socket ticket");
      const { ticket, url } = (await res.json()) as { ticket: string; url: string };
      const ws = new WebSocket(`${url}/ws/panel?ticket=${encodeURIComponent(ticket)}`);
      wsRef.current = ws;
      ws.onopen = () => {
        setConnected(true);
        setAttempt(0);
      };
      ws.onmessage = (message) => {
        let data: {
          type?: string;
          id?: string;
          ok?: boolean;
          data?: unknown;
          error?: string;
          clients?: RemoteClient[];
          event?: string;
          clientId?: string;
          payload?: unknown;
        };
        try {
          data = JSON.parse(String(message.data));
        } catch {
          return;
        }
        if (data.type === "clients") {
          onClients(data.clients ?? []);
        } else if (data.type === "result" && data.id) {
          const entry = pending.current.get(data.id);
          if (!entry) return;
          clearTimeout(entry.timer);
          pending.current.delete(data.id);
          if (data.ok) entry.resolve(data.data);
          else entry.reject(new Error(data.error || "Remote command failed"));
        } else if (data.type === "event" && data.event && data.clientId) {
          const evt = {
            event: data.event,
            clientId: data.clientId,
            data: (data.payload ?? {}) as Record<string, unknown>,
          };
          listeners.current.forEach((listener) => listener(evt));
        } else if (data.type === "agent:offline" && data.clientId) {
          onClients(([] as RemoteClient[]));
        }
      };
      ws.onclose = () => {
        setConnected(false);
        if (!closedRef.current) {
          retryRef.current = setTimeout(() => {
            setAttempt((a) => a + 1);
            void connect();
          }, Math.min(8000, 1000 * (attempt + 1)));
        }
      };
      ws.onerror = () => setConnected(false);
    } catch {
      setConnected(false);
      retryRef.current = setTimeout(() => void connect(), 2500);
    }
  }, [attempt, onClients]);

  useEffect(() => {
    void connect();
    return () => {
      closedRef.current = true;
      if (retryRef.current) clearTimeout(retryRef.current);
      wsRef.current?.close();
      pending.current.forEach((p) => {
        clearTimeout(p.timer);
        p.reject(new Error("Socket closed"));
      });
      pending.current.clear();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const send = useCallback(
    <T,>(clientId: string, cmd: string, payload: unknown = {}, timeout = 30000): Promise<T> => {
      return new Promise<T>((resolve, reject) => {
        const ws = wsRef.current;
        if (!ws || ws.readyState !== WebSocket.OPEN) {
          reject(new Error("Panel socket is reconnecting. Try again in a moment."));
          return;
        }
        const id = crypto.randomUUID();
        const timer = setTimeout(() => {
          pending.current.delete(id);
          reject(new Error(`Command "${cmd}" timed out after ${Math.round(timeout / 1000)}s`));
        }, timeout);
        pending.current.set(id, {
          resolve: resolve as (value: unknown) => void,
          reject,
          timer,
        });
        ws.send(JSON.stringify({ type: "command", clientId, id, cmd, payload }));
      });
    },
    [],
  );

  const subscribe = useCallback((listener: (e: RemoteEvent & { clientId: string }) => void) => {
    listeners.current.add(listener);
    return () => listeners.current.delete(listener);
  }, []);

  useEffect(() => {
    const onOnline = () => {
      if (wsRef.current?.readyState !== WebSocket.OPEN) void connect();
    };
    window.addEventListener("online", onOnline);
    return () => window.removeEventListener("online", onOnline);
  }, [connect]);

  useEffect(() => {
    if (!connected) toast.dismiss("socket");
  }, [connected]);

  return { connected, send, subscribe };
}
