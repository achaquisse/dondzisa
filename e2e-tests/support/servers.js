import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const webRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

export const MOCK_PORT = Number(process.env.E2E_MOCK_PORT || 5280);
export const REAL_PORT = Number(process.env.E2E_REAL_PORT || 5281);
export const MOCK_URL = process.env.E2E_BASE_URL || `http://localhost:${MOCK_PORT}`;
export const REAL_URL = process.env.E2E_REAL_URL || `http://localhost:${REAL_PORT}`;

const children = [];

async function isUp(url) {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(1500) });
    return response.ok;
  } catch {
    return false;
  }
}

async function waitUntilUp(url, timeoutMs = 60_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (await isUp(url)) return;
    await new Promise((resolve) => setTimeout(resolve, 300));
  }
  throw new Error(`Server ${url} did not start within ${timeoutMs}ms`);
}

async function startVite(url, port, env) {
  if (await isUp(url)) return;
  // Vite refuses a second server for the same project unless told otherwise.
  const child = spawn(
    process.execPath,
    [path.join(webRoot, "node_modules/vite/bin/vite.js"), "--port", String(port), "--strictPort", "--bypass-lock"],
    { cwd: webRoot, env: { ...process.env, ...env }, stdio: "ignore" },
  );
  children.push(child);
  await waitUntilUp(url);
}

export async function startServers() {
  await Promise.all([
    startVite(MOCK_URL, MOCK_PORT, { VITE_API_MODE: "mock", VITE_MOCK_PERSIST: "true" }),
    startVite(REAL_URL, REAL_PORT, { VITE_API_MODE: "http", VITE_API_BASE_URL: "/api" }),
  ]);
}

export async function stopServers() {
  for (const child of children.splice(0)) child.kill();
}
