import { useTranslation } from "react-i18next";

export function Toast({ v }) {
  const { t } = useTranslation();
  if (!v.hasToast) return null;

  return (
    <div
      role="status"
      className="above-nav fixed inset-x-0 bottom-6 z-[90] mx-auto flex w-fit max-w-[calc(100vw-28px)] items-center gap-2.5 rounded-full bg-[#1f1a1c] px-5 py-3 text-white shadow-[0_18px_40px_-12px_rgba(0,0,0,.4)]"
      style={{ animation: "toastIn .35s cubic-bezier(.2,.8,.2,1) both" }}
    >
      <span className="font-['Material_Symbols_Rounded'] text-xl text-[#7ee0a8]">
        {t("check_circle")}
      </span>
      {v.toast}
    </div>
  );
}
