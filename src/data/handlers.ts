import { delay, http, HttpResponse } from "msw";
import { createMockServer } from "./mockServer.ts";
import type { MockStorage } from "./mockServer.ts";

type MockApiOptions = {
  latencyMs?: number;
  storage?: MockStorage;
};

export function createMockApi({ latencyMs = 0, storage }: MockApiOptions = {}) {
  const server = createMockServer({ storage });

  const handler = http.all("*/api/*", async ({ request }) => {
    if (latencyMs > 0) await delay(latencyMs);
    const body =
      request.method === "GET" || request.method === "HEAD"
        ? null
        : await request.text();
    const response = server.handle({
      method: request.method,
      url: request.url,
      headers: Object.fromEntries(request.headers.entries()),
      body,
    });
    return new HttpResponse(
      response.body === undefined ? null : JSON.stringify(response.body),
      { status: response.status, headers: response.headers },
    );
  });

  return {
    handlers: [handler],
    reset: server.reset,
  };
}

const defaultMockApi = createMockApi();

export const handlers = defaultMockApi.handlers;
export const resetMockData = defaultMockApi.reset;
