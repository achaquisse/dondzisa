import { toApiError } from "./api.ts";
import type { ApiError, WriteOperation } from "./api.ts";

export type SaveState = "idle" | "saving" | "retrying" | "error";

export type SaveStatus = {
  state: SaveState;
  pending: number;
  error: ApiError | null;
};

type SaveQueueOptions = {
  save: (operation: WriteOperation) => Promise<unknown>;
  retries?: number;
  baseDelayMs?: number;
  sleep?: (ms: number) => Promise<void>;
};

export function mergeOperations(
  older: WriteOperation,
  newer: WriteOperation,
): WriteOperation | null {
  if (older.method !== "POST") return newer;
  if (newer.method === "DELETE") return null;
  if (newer.method === "POST") return newer;
  if ("kind" in newer && newer.kind === "image") return newer;
  if (!older.localId) return { ...older, body: newer.body };
  const { id: _id, ...body } = newer.body;
  return { ...older, body };
}

const defaultSleep = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));

export function createSaveQueue({
  save,
  retries = 3,
  baseDelayMs = 500,
  sleep = defaultSleep,
}: SaveQueueOptions) {
  const pending = new Map<string, WriteOperation>();
  const listeners = new Set<() => void>();
  let status: SaveStatus = { state: "idle", pending: 0, error: null };
  let running: Promise<void> | null = null;
  let generation = 0;

  const setStatus = (next: Partial<SaveStatus>) => {
    status = { ...status, ...next, pending: pending.size };
    listeners.forEach((listener) => listener());
  };

  const saveWithRetry = async (operation: WriteOperation) => {
    for (let attempt = 0; ; attempt++) {
      try {
        await save(operation);
        return;
      } catch (cause) {
        const error = toApiError(cause);
        if (!error.retryable || attempt >= retries) throw error;
        setStatus({ state: "retrying", error });
        await sleep(baseDelayMs * 2 ** attempt);
      }
    }
  };

  const drain = async () => {
    const current = generation;
    while (pending.size && generation === current) {
      const [path, operation] = pending.entries().next().value!;
      pending.delete(path);
      setStatus({ state: "saving" });
      try {
        await saveWithRetry(operation);
      } catch (cause) {
        const error = toApiError(cause);
        if (generation !== current) return;
        if (error.retryable) {
          const newer = pending.get(path);
          const merged = newer ? mergeOperations(operation, newer) : operation;
          pending.delete(path);
          if (merged) pending.set(path, merged);
        }
        setStatus({ state: "error", error });
        return;
      }
    }
    setStatus({ state: "idle", error: null });
  };

  const run = () => {
    if (running) return running;
    const current: Promise<void> = drain().finally(() => {
      if (running === current) running = null;
    });
    running = current;
    return current;
  };

  return {
    enqueue(operations: WriteOperation[]) {
      if (!operations.length) return;
      for (const operation of operations) {
        const older = pending.get(operation.path);
        const merged = older ? mergeOperations(older, operation) : operation;
        pending.delete(operation.path);
        if (merged) pending.set(operation.path, merged);
      }
      setStatus({});
      void run();
    },
    retry() {
      return run();
    },
    flush() {
      return running ?? Promise.resolve();
    },
    reset() {
      generation += 1;
      pending.clear();
      running = null;
      setStatus({ state: "idle", error: null });
    },
    getStatus() {
      return status;
    },
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

export type SaveQueue = ReturnType<typeof createSaveQueue>;
