import { setupWorker } from "msw/browser";
import { createMockApi } from "./handlers.ts";

const mockApi = createMockApi({
  latencyMs: Number(import.meta.env.VITE_MOCK_LATENCY_MS) || 0,
  storage:
    import.meta.env.VITE_MOCK_PERSIST === "false" ? undefined : localStorage,
});

export const worker = setupWorker(...mockApi.handlers);
export const resetMockApi = mockApi.reset;
