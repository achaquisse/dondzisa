import { createRoot } from "react-dom/client";
import {
  MutationCache,
  QueryCache,
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";
import { I18nextProvider } from "react-i18next";
import i18n from "./i18n.ts";
import { BrowserRouter } from "react-router-dom";
import { Management } from "./Management.tsx";
import { ErrorBoundary } from "./components/ErrorBoundary.tsx";
import { StatusScreen } from "./components/StatusScreen.tsx";
import { errorCause, logError } from "./data/errors.ts";
import { startAppUpdates } from "./pwa/appUpdate.ts";
import { isIos, listenForInstall } from "./pwa/install.ts";
import "./fonts/fonts.css";
import "./app.css";
import "./phone.css";

listenForInstall();
// Safari on iPhone zooms in on small fields when they get the focus. This stops
// it; users can still zoom with their fingers there (elsewhere they could not).
if (isIos(navigator))
  document
    .querySelector('meta[name="viewport"]')
    ?.setAttribute(
      "content",
      "width=device-width, initial-scale=1, maximum-scale=1, viewport-fit=cover",
    );

const queryClient = new QueryClient({
  // Failed requests are logged where they are made (data/api.ts); these are the
  // failures in what the app does with the answers.
  queryCache: new QueryCache({
    onError: (error, query) => logError(`Loading ${query.queryKey[0]}`, error),
  }),
  mutationCache: new MutationCache({
    onError: (error) => logError("Saving", error),
  }),
  defaultOptions: {
    queries: {
      retry: 2,
      retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 8000),
    },
  },
});

const container = document.getElementById("root");
if (!container) throw new Error("Missing #root element");
const root = createRoot(container);

async function start() {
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
    await installSupabaseBackend();
  }
  // The mock API has its own service worker, which cannot share the page.
  if (import.meta.env.PROD && mode !== "mock") startAppUpdates();

  root.render(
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

start().catch((error) => {
  logError("Starting the app", error);
  root.render(
    <I18nextProvider i18n={i18n}>
      <StatusScreen
        role="alert"
        message={i18n.t("Não foi possível iniciar a aplicação.")}
        cause={errorCause(error)}
        action={i18n.t("Recarregar")}
        onAction={() => window.location.reload()}
      />
    </I18nextProvider>,
  );
});
