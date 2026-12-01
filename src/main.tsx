import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { I18nextProvider } from "react-i18next";
import i18n from "./i18n.ts";
import { BrowserRouter } from "react-router-dom";
import { Management } from "./Management.tsx";
import { ErrorBoundary } from "./components/ErrorBoundary.tsx";
import "./app.css";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 2,
      retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 8000),
    },
  },
});

async function start() {
  const root = document.getElementById("root");
  if (!root) throw new Error("Missing #root element");

  // "supabase" (default): Supabase serves the API.
  // "mock": an in-browser MSW API with demo data.
  // "http": plain HTTP to VITE_API_BASE_URL (used by the e2e network stubs).
  const mode = import.meta.env.VITE_API_MODE || "supabase";
  if (mode === "mock") {
    const { worker } = await import("./data/browser.ts");
    await worker.start({ onUnhandledFrame: "bypass" });
  } else if (mode !== "http") {
    const { installSupabaseBackend } =
      await import("./data/supabase/backend.ts");
    installSupabaseBackend();
  }

  createRoot(root).render(
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <I18nextProvider i18n={i18n}>
          <BrowserRouter>
            <Management />
          </BrowserRouter>
        </I18nextProvider>
      </QueryClientProvider>
    </ErrorBoundary>,
  );
}

void start();
