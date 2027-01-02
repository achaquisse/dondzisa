import { useEffect, useState } from "react";
import { leaveCentre, readCentreAccess } from "../admin/centreAccess.ts";

/**
 * Shown while a platform administrator accesses `centre` as its Gestor
 * principal: who they are acting as, until when, and how to end the access.
 */
export function CentreAccessBanner({ centre }: { centre: string | null }) {
  const [now, setNow] = useState(() => Date.now());
  const [leaving, setLeaving] = useState(false);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);
  const access = readCentreAccess();
  if (!access || !centre || access.centre_id !== centre) return null;
  const expires = Date.parse(access.expires_at);
  const expired = !(expires > now);
  const until = new Date(expires).toLocaleTimeString("pt-MZ", {
    hour: "2-digit",
    minute: "2-digit",
  });
  return (
    <div
      role="status"
      data-testid="centre-access-banner"
      className="above-nav fixed bottom-4 left-4 z-[96] flex max-w-[calc(100vw-28px)] flex-wrap items-center gap-2.5 rounded-2xl bg-[#7a0f2a] py-2 pr-2 pl-3.5 text-[12px] text-white shadow-[0_18px_40px_-12px_rgba(122,15,42,.55)]"
    >
      <span className="font-['Material_Symbols_Rounded'] text-[18px] leading-none">
        admin_panel_settings
      </span>
      <span className="min-w-0">
        {expired ? (
          "O acesso de administração a este centro expirou."
        ) : (
          <>
            Administração da plataforma ·{" "}
            <b className="font-semibold">{access.centre_name}</b> como Gestor
            principal até às {until}
          </>
        )}
      </span>
      <button
        type="button"
        disabled={leaving}
        onClick={() => {
          setLeaving(true);
          void leaveCentre();
        }}
        className="h-[30px] cursor-pointer rounded-full border-0 bg-white/15 px-3 text-[12px] font-medium text-white hover:bg-white/25 disabled:opacity-60"
      >
        {expired ? "Voltar à administração" : "Terminar acesso"}
      </button>
    </div>
  );
}
