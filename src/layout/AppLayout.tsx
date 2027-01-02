import { Suspense } from "react";
import { AppOverlays } from "../components/AppOverlays.tsx";
import { BottomNav, TopNav } from "./TopNav.tsx";
import { Header } from "./Header.tsx";
import { ScreenRoutes } from "./ScreenRoutes.tsx";

export function AppLayout({ v }) {
  return (
    <div className="app-shell flex min-h-screen flex-col text-sm tabular-nums">
      <div aria-hidden="true" className="app-bg">
        <span className="app-orb app-orb-a" />
        <span className="app-orb app-orb-b" />
      </div>
      <TopNav v={v} />
      <main className="flex min-w-0 flex-1 flex-col">
        <div className="mx-auto flex w-full max-w-[1190px] flex-col gap-5 px-[clamp(14px,3vw,28px)] pt-[5px] pb-[clamp(21px,4vw,42px)]">
          <Header v={v} />
          <Suspense
            fallback={
              <div className="min-h-40" role="status" aria-label="A carregar" />
            }
          >
            <ScreenRoutes v={v} />
          </Suspense>
        </div>
      </main>
      <BottomNav v={v} />
      <AppOverlays v={v} />
    </div>
  );
}
