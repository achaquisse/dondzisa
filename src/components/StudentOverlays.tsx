import { useTranslation } from "react-i18next";
import { ActionMenu } from "./ActionMenu.tsx";
import { css } from "../style.ts";
import { display } from "./render.ts";
import { DiscountEditor } from "./DiscountEditor.tsx";
import { CameraCapture } from "./CameraCapture.tsx";
import { ClassOptionCard } from "./ClassOptionCard.tsx";
import { ContactIcon } from "./ContactIcon.tsx";
import { LIMITS } from "../data/inputRules.ts";
import { ReceiptDeliveryNote, WizardPaymentBar } from "./ReceiptActions.tsx";
/**
 * Placeholder rows shown while the student's data loads for the first time,
 * sized like the real rows so nothing moves when the data arrives.
 */
function ProfileSkeleton({ rows = 3, height = 44, grid = false }) {
  return (
    <div
      aria-hidden="true"
      style={css(
        "display:flex;flex-direction:column;gap:9px;padding:11px 0" +
          (grid ? ";grid-column:1 / -1" : ""),
      )}
    >
      {Array.from({ length: rows }, (_, index) => (
        <div
          key={index}
          style={css(
            "height:" +
              height +
              "px;border-radius:12px;background:linear-gradient(90deg,#F4F0F1 0%,#FBF9F9 50%,#F4F0F1 100%);background-size:200% 100%;animation:skeleton 1.4s ease-in-out infinite;opacity:" +
              (1 - index * 0.2),
          )}
        />
      ))}
    </div>
  );
}

export function StudentOverlays({ v }) {
  const { t: translateUi } = useTranslation();
  return (
    <>
      {v.isStudent ? (
        <>
          <div
            onClick={v.closeSheet}
            style={css(
              "position:fixed;inset:0;z-index:70;background:rgba(31,26,28,.32);backdrop-filter:blur(5px);animation:fade .2s ease backwards",
            )}
          />
          <div
            style={css(
              "position:fixed;top:11px;right:11px;bottom:11px;width:min(700px,calc(100vw - 21px));z-index:71;background:#F4F2F2;border-radius:26px;box-shadow:0 35px 79px -26px rgba(31,26,28,.45);overflow-y:auto;animation:sheetIn .38s cubic-bezier(.2,.8,.2,1) backwards",
            )}
          >
            <div
              style={css(
                "position:sticky;top:0;z-index:3;display:flex;justify-content:space-between;align-items:center;padding:12px 16px 9px 19px;background:rgba(244,242,242,.85);backdrop-filter:blur(11px)",
              )}
            >
              <span style={css("font-size:11px;color:#7A7174")}>
                {translateUi("Perfil do estudante")}
              </span>
              {v.profileLoading ? (
                <div
                  role="status"
                  style={css(
                    "position:absolute;left:19px;right:19px;bottom:0;height:2px;border-radius:2px;overflow:hidden;background:rgba(217,18,63,.12);animation:loadBarIn .2s ease .25s backwards",
                  )}
                >
                  <span
                    style={css(
                      "position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap",
                    )}
                  >
                    {translateUi("A carregar o perfil…")}
                  </span>
                  <div
                    style={css(
                      "width:40%;height:100%;border-radius:2px;background:#D9123F;animation:loadBar 1.1s cubic-bezier(.4,0,.2,1) infinite",
                    )}
                  />
                </div>
              ) : null}
              <button
                className="om-d8532bcb09"
                onClick={v.closeSheet}
                style={css(
                  "border:0;background:#F4F0F1;border-radius:50%;width:35px;height:35px;cursor:pointer;display:grid;place-items:center;flex-shrink:0;transition:all .18s ease",
                )}
              >
                <span
                  style={css(
                    "font-family:'Material Symbols Rounded';font-size:18px;line-height:1",
                  )}
                >
                  {translateUi("close")}
                </span>
              </button>
            </div>
            <div
              style={css(
                "padding:0 18px 21px;display:flex;flex-direction:column;gap:16px",
              )}
            >
              {v.profileError ? (
                <div
                  role="alert"
                  style={css(
                    "display:flex;align-items:center;justify-content:space-between;gap:11px;padding:12px 16px;border-radius:16px;background:#FFF0F3;color:#B50F35;font-size:11px",
                  )}
                >
                  <span>{display(v.profileError)}</span>
                  <button
                    onClick={v.retryProfile}
                    disabled={v.profileLoading}
                    style={css(
                      "border:0;border-radius:999px;background:#fff;color:#B50F35;padding:7px 12px;font-weight:500;cursor:pointer;flex-shrink:0",
                    )}
                  >
                    {translateUi("Tentar novamente")}
                  </button>
                </div>
              ) : null}
              <div
                style={css(
                  "background:#fff;border:1px solid rgba(31,26,28,.04);border-radius:21px;box-shadow:0 1px 2px rgba(31,26,28,.04),0 11px 28px -12px rgba(31,26,28,.14);padding:18px;display:flex;gap:18px;align-items:center;flex-wrap:wrap",
                )}
              >
                <button
                  className="om-6d1f75763b om-121e9873ad"
                  onClick={v.openPhoto}
                  disabled={v.profileImageBusy}
                  title={translateUi("Ver ou actualizar fotografia")}
                  style={css(
                    "position:relative;width:77px;height:77px;border-radius:23px;border:0;padding:0;cursor:pointer;flex-shrink:0;overflow:hidden;background:" +
                      (v.p.avBg ?? "") +
                      ";transition:all .2s ease",
                  )}
                >
                  {v.p.imageUrl ? (
                    <img
                      src={v.p.imageUrl}
                      alt={v.p.name}
                      style={css(
                        "position:absolute;inset:0;width:100%;height:100%;object-fit:cover",
                      )}
                    />
                  ) : null}
                  {!v.p.imageUrl ? (
                    <div
                      style={css(
                        "position:absolute;inset:0;display:grid;place-items:center;font-size:25px;font-weight:600;color:" +
                          (v.p.avFg ?? "") +
                          "",
                      )}
                    >
                      {display(v.p.ini)}
                    </div>
                  ) : null}
                  {!v.isProf ? (
                    <span
                      style={css(
                        "position:absolute;right:5px;bottom:5px;width:25px;height:25px;border-radius:50%;background:#fff;box-shadow:0 2px 7px rgba(31,26,28,.25);display:grid;place-items:center;color:#1F1A1C",
                      )}
                    >
                      <span
                        style={css(
                          "font-family:'Material Symbols Rounded';font-size:14px;line-height:1;",
                        )}
                      >
                        {translateUi("photo_camera")}
                      </span>
                    </span>
                  ) : null}
                </button>
                <div
                  style={css(
                    "flex:1;min-width:193px;display:flex;flex-direction:column;gap:5px",
                  )}
                >
                  <div
                    style={css(
                      "font-size:21px;font-weight:600;letter-spacing:-.01em",
                    )}
                  >
                    {display(v.p.name)}
                  </div>
                  <div
                    style={css(
                      "display:flex;gap:7px;flex-wrap:wrap;align-items:center;font-size:11px;color:#6E6668",
                    )}
                  >
                    <span>{display(v.p.code)}</span>
                    <span>{translateUi("·")}</span>
                    <span>{display(v.p.age)}</span>
                    <span
                      style={css(
                        "font-size:11px;font-weight:500;padding:3px 8px;border-radius:87px;background:" +
                          (v.p.stBg ?? "") +
                          ";color:" +
                          (v.p.stFg ?? "") +
                          "",
                      )}
                    >
                      {display(v.p.st)}
                    </span>
                  </div>
                  <div
                    aria-label={translateUi("Matrículas")}
                    style={css(
                      "display:flex;gap:5px;flex-wrap:wrap;align-items:center;font-size:11px;color:#6E6668",
                    )}
                  >
                    <span
                      aria-hidden="true"
                      style={css(
                        "font-family:'Material Symbols Rounded';font-size:14px;line-height:1",
                      )}
                    >
                      event_available
                    </span>
                    {v.pYearsNone ? (
                      <span>{translateUi("Sem matrícula")}</span>
                    ) : (
                      <span>{translateUi("Matriculado em")}</span>
                    )}
                    {(v.pYears || []).map((y) => (
                      <span
                        key={y.label}
                        style={css(
                          "font-weight:600;padding:2px 7px;border-radius:999px;" +
                            (y.current
                              ? "background:#E6F4EC;color:#1E6B43"
                              : "background:#F4F0F1;color:#6E6668"),
                        )}
                      >
                        {display(y.label)}
                      </span>
                    ))}
                  </div>
                </div>
                <ActionMenu
                  items={v.pActions || []}
                  label="Acções"
                  icon="tune"
                  testId="student-actions"
                />
              </div>
              <div
                style={css(
                  "display:flex;gap:4px;border-bottom:1px solid #ECE7E8;overflow-x:auto",
                )}
              >
                {(v.pTabs || []).map((t, $index) => {
                  return (
                    <button
                      key={$index}
                      className="om-6eb836d8b0 om-121e9873ad"
                      onClick={t.onClick}
                      style={css(
                        "border:0;background:transparent;padding:11px 12px;cursor:pointer;color:" +
                          (t.fg ?? "") +
                          ";font-weight:500;border-bottom:2px solid " +
                          (t.bd ?? "") +
                          ";margin-bottom:-1px;white-space:nowrap;transition:all .2s cubic-bezier(.2,.8,.2,1)",
                      )}
                    >
                      {display(t.label)}
                    </button>
                  );
                })}
              </div>
              {v.tabResumo ? (
                <div
                  style={css(
                    "display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,333px),1fr));gap:18px",
                  )}
                >
                  <div
                    style={css("display:flex;flex-direction:column;gap:12px")}
                  >
                    <div
                      style={css(
                        "display:flex;justify-content:space-between;align-items:center;min-height:30px",
                      )}
                    >
                      <span
                        style={css(
                          "font-size:11px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:#8A8083",
                        )}
                      >
                        {translateUi("Inscrições")}
                      </span>
                      <span style={css("font-size:11px;color:#8A8083")}>
                        {display(v.pEnrolCount)}
                      </span>
                    </div>
                    {(v.pEnrolActive || []).length === 0 &&
                    (v.pEnrolHistory || []).length === 0 &&
                    !v.profilePending ? (
                      <div
                        style={css(
                          "padding:18px;border-radius:16px;background:#fff;color:#6E6668;font-size:11px;text-align:center",
                        )}
                      >
                        {translateUi("Nenhuma inscrição encontrada.")}
                      </div>
                    ) : null}
                    {(v.pEnrolActive || []).map((e, $index) => {
                      return (
                        <div
                          key={$index}
                          data-testid="enrolment-active"
                          style={css(
                            "background:linear-gradient(180deg,#F3FAF6,#fff 55%);border:1px solid #CFE9DA;border-left:4px solid #1E6B43;border-radius:21px;box-shadow:0 1px 2px rgba(31,26,28,.04),0 11px 28px -12px rgba(30,107,67,.22);padding:16px;display:flex;flex-direction:column;gap:12px;animation:fadeUp .35s cubic-bezier(.2,.8,.2,1) backwards",
                          )}
                        >
                          {e.dropped ? (
                            <div
                              style={css(
                                "display:flex;gap:9px;align-items:center;padding:9px 11px;border-radius:12px;background:#FFF4E3;color:#7A4A00;font-size:11px",
                              )}
                            >
                              <span
                                style={css(
                                  "font-family:'Material Symbols Rounded';font-size:16px;line-height:1;",
                                )}
                              >
                                {translateUi("directions_walk")}
                              </span>
                              <div style={css("flex:1;min-width:0")}>
                                <b style={css("font-weight:600")}>
                                  {translateUi("Desistiu a") + " "}
                                  {display(e.date)}
                                </b>
                                {" " + translateUi("·") + " "}
                                {display(e.reason)}
                              </div>
                              {e.canRestore ? (
                                <button
                                  className="om-70e8d01b01"
                                  onClick={e.onRestore}
                                  style={css(
                                    "border:0;background:rgba(122,74,0,.08);color:#7A4A00;border-radius:999px;height:26px;padding:0 11px;font-size:11px;font-weight:500;cursor:pointer;transition:all .18s ease",
                                  )}
                                >
                                  {translateUi("Reactivar")}
                                </button>
                              ) : null}
                            </div>
                          ) : null}
                          {e.cancelled ? (
                            <div
                              style={css(
                                "display:flex;gap:9px;align-items:center;padding:9px 11px;border-radius:12px;background:#F4F2F2;color:#4A4245;font-size:11px",
                              )}
                            >
                              <span
                                style={css(
                                  "font-family:'Material Symbols Rounded';font-size:16px;line-height:1;",
                                )}
                              >
                                {translateUi("block")}
                              </span>
                              <div style={css("flex:1;min-width:0")}>
                                <b style={css("font-weight:600")}>
                                  {translateUi("Anulada a") + " "}
                                  {display(e.date)}
                                </b>
                                {" " + translateUi("·") + " "}
                                {display(e.reason)}
                              </div>
                              {e.canRestore ? (
                                <button
                                  className="om-bd86922253"
                                  onClick={e.onRestore}
                                  style={css(
                                    "border:0;background:rgba(31,26,28,.06);color:#4A4245;border-radius:999px;height:26px;padding:0 11px;font-size:11px;font-weight:500;cursor:pointer;transition:all .18s ease",
                                  )}
                                >
                                  {translateUi("Repor")}
                                </button>
                              ) : null}
                            </div>
                          ) : null}
                          <div
                            style={css(
                              "display:flex;justify-content:space-between;gap:11px;align-items:flex-start",
                            )}
                          >
                            <div style={css("min-width:0")}>
                              <div
                                style={css(
                                  "font-weight:600;font-size:14px;color:" +
                                    (e.fg ?? "") +
                                    "",
                                )}
                              >
                                {display(e.name)}
                                {" " + translateUi("·") + " "}
                                {display(e.start5)}
                              </div>
                              <div style={css("font-size:11px;color:#6E6668")}>
                                {display(e.course)}
                              </div>
                              {e.transferred ? (
                                <div
                                  style={css(
                                    "font-size:11px;color:#6E6668;display:flex;align-items:center;gap:4px;margin-top:4px",
                                  )}
                                >
                                  <span
                                    style={css(
                                      "font-family:'Material Symbols Rounded';font-size:12px;line-height:1;",
                                    )}
                                  >
                                    {translateUi("swap_horiz")}
                                  </span>
                                  {translateUi("Transferido de") + " "}
                                  {display(e.from)}
                                  {" " + translateUi("a") + " "}
                                  {display(e.tdate)}
                                </div>
                              ) : null}
                            </div>
                            <div
                              style={css(
                                "display:flex;flex-direction:column;align-items:flex-end;gap:5px;flex-shrink:0",
                              )}
                            >
                              <span
                                style={css(
                                  "font-size:11px;font-weight:500;padding:3px 8px;border-radius:87px;background:" +
                                    (e.stBg ?? "") +
                                    ";color:" +
                                    (e.stFg ?? "") +
                                    "",
                                )}
                              >
                                {display(e.stL)}
                              </span>
                              <span
                                style={css(
                                  "font-weight:600;color:" +
                                    (e.fg ?? "") +
                                    ";white-space:nowrap",
                                )}
                              >
                                {display(e.price)}
                              </span>
                            </div>
                          </div>
                          <div
                            style={css(
                              "display:grid;grid-template-columns:repeat(auto-fit,minmax(114px,1fr));gap:9px;font-size:11px;color:" +
                                (e.fg ?? "") +
                                "",
                            )}
                          >
                            <div>
                              <div style={css("color:#8A8083;font-size:11px")}>
                                {translateUi("Horário")}
                              </div>
                              {display(e.time)}
                            </div>
                            <div>
                              <div style={css("color:#8A8083;font-size:11px")}>
                                {translateUi("Período")}
                              </div>
                              {display(e.period)}
                            </div>
                            <div>
                              <div style={css("color:#8A8083;font-size:11px")}>
                                {translateUi("Professor")}
                              </div>
                              {display(e.prof)}
                            </div>
                            <div>
                              <div style={css("color:#8A8083;font-size:11px")}>
                                {translateUi("Sala")}
                              </div>
                              {display(e.room)}
                            </div>
                          </div>
                          {e.canAct ? (
                            <div
                              style={css(
                                "display:flex;gap:5px;flex-wrap:wrap;padding-top:11px;border-top:1px solid #F4F0F1",
                              )}
                            >
                              <button
                                className="om-68465076a1 om-121e9873ad"
                                onClick={e.onTransfer}
                                style={css(
                                  "background:#fff;color:#1F1A1C;border:1px solid #E7E1E2;border-radius:999px;height:32px;padding:0 11px;font-weight:500;font-size:11px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:5px;transition:all .2s cubic-bezier(.2,.8,.2,1)",
                                )}
                              >
                                <span
                                  style={css(
                                    "font-family:'Material Symbols Rounded';font-size:14px;line-height:1;",
                                  )}
                                >
                                  {translateUi("swap_horiz")}
                                </span>
                                {translateUi("Transferir turma")}
                              </button>
                              <button
                                className="om-68465076a1 om-121e9873ad"
                                onClick={e.onDrop}
                                style={css(
                                  "background:#fff;color:#1F1A1C;border:1px solid #E7E1E2;border-radius:999px;height:32px;padding:0 11px;font-weight:500;font-size:11px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:5px;transition:all .2s cubic-bezier(.2,.8,.2,1)",
                                )}
                              >
                                <span
                                  style={css(
                                    "font-family:'Material Symbols Rounded';font-size:14px;line-height:1;",
                                  )}
                                >
                                  {translateUi("directions_walk")}
                                </span>
                                {translateUi("Registar desistência")}
                              </button>
                              <button
                                className="om-b7add82c7b om-121e9873ad"
                                onClick={e.onCancel}
                                style={css(
                                  "border:0;background:transparent;color:#B50F35;cursor:pointer;font-size:11px;font-weight:500;height:30px;padding:0 9px;border-radius:999px;display:inline-flex;align-items:center;gap:4px;transition:all .18s ease",
                                )}
                              >
                                {translateUi("Anular inscrição")}
                              </button>
                            </div>
                          ) : null}
                        </div>
                      );
                    })}
                    {v.profilePending ? (
                      <ProfileSkeleton rows={2} height={40} />
                    ) : null}
                    {(v.pEnrolHistory || []).length ? (
                      <div
                        style={css(
                          "display:flex;align-items:center;gap:7px;font-size:11px;color:#8A8083;margin-top:4px",
                        )}
                      >
                        <span
                          aria-hidden="true"
                          style={css(
                            "font-family:'Material Symbols Rounded';font-size:15px;line-height:1",
                          )}
                        >
                          history
                        </span>
                        {translateUi("Histórico")}
                      </div>
                    ) : null}
                    {(v.pEnrolHistory || []).map((h) => (
                      <div
                        key={h.key}
                        data-testid="enrolment-history"
                        style={css(
                          "background:#FAF8F8;border:1px solid #EFEAEB;border-left:4px solid #D6CCCF;border-radius:16px;padding:11px 14px;display:flex;flex-direction:column;gap:6px;font-size:11px;color:#6E6668",
                        )}
                      >
                        <div
                          style={css(
                            "display:flex;justify-content:space-between;gap:9px;align-items:flex-start",
                          )}
                        >
                          <div style={css("min-width:0")}>
                            <div
                              style={css(
                                "font-weight:600;font-size:12px;color:#4A4245",
                              )}
                            >
                              {display(h.name)}
                            </div>
                            <div>{display(h.sub)}</div>
                          </div>
                          <span
                            style={css(
                              "font-size:11px;font-weight:500;padding:3px 8px;border-radius:87px;white-space:nowrap;background:" +
                                h.stBg +
                                ";color:" +
                                h.stFg,
                            )}
                          >
                            {translateUi(h.stL)}
                          </span>
                        </div>
                        {h.note || h.result || h.canRestore ? (
                          <div
                            style={css(
                              "display:flex;align-items:center;gap:9px;flex-wrap:wrap",
                            )}
                          >
                            <span style={css("flex:1;min-width:0")}>
                              {display(h.note || h.result)}
                            </span>
                            {h.canRestore ? (
                              <button
                                className="om-bd86922253"
                                onClick={h.onRestore}
                                style={css(
                                  "border:0;background:rgba(31,26,28,.06);color:#4A4245;border-radius:999px;height:26px;padding:0 11px;font-size:11px;font-weight:500;cursor:pointer;transition:all .18s ease",
                                )}
                              >
                                {translateUi(h.restoreL)}
                              </button>
                            ) : null}
                          </div>
                        ) : null}
                      </div>
                    ))}
                    <div
                      style={css(
                        "display:flex;justify-content:space-between;align-items:center;min-height:30px;margin-top:5px",
                      )}
                    >
                      <span
                        style={css(
                          "font-size:11px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:#8A8083",
                        )}
                      >
                        {translateUi("Matrículas")}
                      </span>
                    </div>
                    <div
                      data-testid="enrolment-years"
                      style={css(
                        "background:#fff;border:1px solid rgba(31,26,28,.04);border-radius:21px;box-shadow:0 1px 2px rgba(31,26,28,.04),0 11px 28px -12px rgba(31,26,28,.14);padding:5px 16px",
                      )}
                    >
                      {(v.pEnrolYears || []).length === 0 ? (
                        <div
                          style={css(
                            "padding:12px 0;color:#6E6668;font-size:11px",
                          )}
                        >
                          {translateUi("Sem matrículas registadas.")}
                        </div>
                      ) : null}
                      {(v.pEnrolYears || []).map((y, $index) => (
                        <div
                          key={y.year}
                          data-testid={"enrolment-year-" + y.year}
                          style={css(
                            "display:flex;align-items:center;gap:11px;padding:11px 0;flex-wrap:wrap" +
                              ($index ? ";border-top:1px solid #F4F0F1" : ""),
                          )}
                        >
                          <span
                            style={css(
                              "font-size:16px;font-weight:600;letter-spacing:-.01em;min-width:46px;" +
                                (y.active ? "" : "color:#A39A9D"),
                            )}
                          >
                            {display(y.year)}
                          </span>
                          <div style={css("flex:1 1 175px;min-width:0")}>
                            <span
                              style={css(
                                "font-size:11px;font-weight:500;padding:3px 8px;border-radius:87px;background:" +
                                  y.stBg +
                                  ";color:" +
                                  y.stFg,
                              )}
                            >
                              {translateUi(y.stL)}
                            </span>
                            <div
                              style={css(
                                "font-size:11px;color:#6E6668;margin-top:4px;overflow-wrap:anywhere",
                              )}
                            >
                              {display(y.sub)}
                            </div>
                          </div>
                          {(y.menu || []).length ? (
                            <ActionMenu
                              items={y.menu}
                              label="Mais acções"
                              compact
                              testId={"enrolment-year-menu-" + y.year}
                            />
                          ) : null}
                        </div>
                      ))}
                    </div>
                  </div>
                  <div
                    style={css("display:flex;flex-direction:column;gap:12px")}
                  >
                    <div
                      style={css(
                        "display:flex;justify-content:space-between;align-items:center;min-height:30px",
                      )}
                    >
                      <span
                        style={css(
                          "font-size:11px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:#8A8083",
                        )}
                      >
                        {translateUi("Dados pessoais")}
                      </span>
                    </div>
                    <div
                      style={css(
                        "background:#fff;border:1px solid rgba(31,26,28,.04);border-radius:21px;box-shadow:0 1px 2px rgba(31,26,28,.04),0 11px 28px -12px rgba(31,26,28,.14);padding:5px 16px",
                      )}
                    >
                      {(v.pInfo || []).map((i, $index) => {
                        return (
                          <div
                            key={$index}
                            style={css(
                              "display:flex;gap:14px;padding:10px 0;border-bottom:1px solid #F4F0F1;font-size:12px",
                            )}
                          >
                            <div
                              style={css(
                                "width:123px;flex-shrink:0;color:#6E6668",
                              )}
                            >
                              {display(i.k)}
                            </div>
                            <div
                              style={css(
                                "flex:1;min-width:0;overflow-wrap:anywhere",
                              )}
                            >
                              {display(i.v)}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              ) : null}
              {v.tabPag ? (
                <>
                  <div
                    style={css(
                      "display:flex;gap:9px;padding:11px 14px;background:#F7F5F5;color:#4A4245;border-radius:16px;font-size:11px;align-items:center",
                    )}
                  >
                    <span
                      style={css(
                        "font-family:'Material Symbols Rounded';font-size:18px;line-height:1;color:#8A8083",
                      )}
                    >
                      {translateUi("info")}
                    </span>
                    {translateUi(
                      "A taxa de inscrição ({fee}) é anual e cobre todos os cursos do estudante em 2026.",
                    ).replace("{fee}", display(v.newEnrolmentFee))}
                  </div>
                  <div
                    style={css(
                      "background:#fff;border:1px solid rgba(31,26,28,.04);border-radius:21px;box-shadow:0 1px 2px rgba(31,26,28,.04),0 11px 28px -12px rgba(31,26,28,.14);overflow-x:auto",
                    )}
                  >
                    <div style={css("min-width:595px")}>
                      <div
                        style={css(
                          "display:grid;grid-template-columns:2fr 1.5fr 1fr 1fr 1fr 149px;gap:11px;padding:11px 18px;font-size:11px;font-weight:600;color:#6E6668;letter-spacing:.04em;text-transform:uppercase;border-bottom:1px solid #ECE7E8;background:#FBFAFA",
                        )}
                      >
                        <div>{translateUi("Item")}</div>
                        <div>{translateUi("Turma")}</div>
                        <div>{translateUi("Valor")}</div>
                        <div>{translateUi("Vencimento")}</div>
                        <div>{translateUi("Estado")}</div>
                        <div />
                      </div>
                      {v.profilePending ? (
                        <ProfileSkeleton rows={4} height={52} />
                      ) : v.pCharges.length === 0 ? (
                        <div
                          style={css(
                            "padding:18px;border-radius:16px;background:#fff;color:#6E6668;font-size:11px;text-align:center",
                          )}
                        >
                          {translateUi("Nenhuma cobrança encontrada.")}
                        </div>
                      ) : null}
                      {(v.pCharges || []).map((c, $index) => {
                        return (
                          <div
                            key={$index}
                            style={css(
                              "display:grid;grid-template-columns:2fr 1.5fr 1fr 1fr 1fr 149px;gap:11px;align-items:center;padding:11px 18px;border-bottom:1px solid #F4F0F1",
                            )}
                          >
                            <div>
                              <div style={css("font-weight:500")}>
                                {display(c.item)}
                              </div>
                              {c.hasNote ? (
                                <div
                                  style={css(
                                    "font-size:11px;color:#8A4B00;margin-top:2px",
                                  )}
                                >
                                  {display(c.note)}
                                </div>
                              ) : null}
                            </div>
                            <div style={css("font-size:11px;color:#6E6668")}>
                              {display(c.turma)}
                            </div>
                            <div>
                              <div style={css("font-weight:500")}>
                                {display(c.amtL)}
                              </div>
                              {c.hasDisc ? (
                                <div className="charge-disc" title={c.discL}>
                                  <s>{display(c.grossL)}</s> {display(c.discL)}
                                </div>
                              ) : null}
                              {c.hasFine ? (
                                <div
                                  style={css(
                                    "font-size:11px;color:#8A4B00;margin-top:2px",
                                  )}
                                >
                                  {display(c.fineL)}
                                </div>
                              ) : null}
                            </div>
                            <div>
                              <div>{display(c.due)}</div>
                              {c.fineFromL ? (
                                <div
                                  style={css(
                                    "font-size:11px;color:#8A8083;margin-top:2px",
                                  )}
                                >
                                  {display(c.fineFromL)}
                                </div>
                              ) : null}
                            </div>
                            <div>
                              <span
                                style={css(
                                  "font-size:11px;font-weight:500;padding:3px 8px;border-radius:87px;background:" +
                                    (c.stBg ?? "") +
                                    ";color:" +
                                    (c.stFg ?? "") +
                                    "",
                                )}
                              >
                                {display(c.stL)}
                              </span>
                            </div>
                            <div
                              style={css(
                                "display:flex;justify-content:flex-end;gap:2px;align-items:center",
                              )}
                            >
                              {c.canPay ? (
                                <>
                                  <button
                                    className="om-f2f98c58d1 om-121e9873ad"
                                    onClick={c.onPay}
                                    style={css(
                                      "background:#D9123F;color:#fff;border:0;border-radius:999px;height:30px;padding:0 12px;font-weight:500;font-size:11px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:5px;box-shadow:0 7px 16px -7px rgba(217,18,63,.6);transition:all .2s cubic-bezier(.2,.8,.2,1)",
                                    )}
                                  >
                                    {translateUi("Pagar")}
                                  </button>
                                  <button
                                    className="om-3d50b9577e"
                                    onClick={c.onWaive}
                                    title={translateUi("Cancelar cobrança")}
                                    style={css(
                                      "border:0;background:transparent;width:30px;height:30px;border-radius:50%;cursor:pointer;display:grid;place-items:center;color:#8A8083;transition:all .18s ease",
                                    )}
                                  >
                                    <span
                                      style={css(
                                        "font-family:'Material Symbols Rounded';font-size:16px",
                                      )}
                                    >
                                      {translateUi("block")}
                                    </span>
                                  </button>
                                </>
                              ) : null}
                              {c.isCancel ? (
                                <button
                                  className="om-574ccf92bd"
                                  onClick={c.onWhy}
                                  style={css(
                                    "background:#fff;color:#1F1A1C;border:1px solid #E7E1E2;border-radius:999px;padding:5px 11px;font-weight:500;cursor:pointer;font-size:11px;display:inline-flex;align-items:center;gap:4px;transition:all .18s ease",
                                  )}
                                >
                                  <span
                                    style={css(
                                      "font-family:'Material Symbols Rounded';font-size:14px",
                                    )}
                                  >
                                    {translateUi("info")}
                                  </span>
                                  {translateUi("Ver motivo")}
                                </button>
                              ) : null}
                              {c.canRestore ? (
                                <button
                                  className="om-b7add82c7b"
                                  onClick={c.onRestoreCharge}
                                  style={css(
                                    "border:0;background:transparent;color:#4A4245;cursor:pointer;font-size:11px;font-weight:500;height:30px;padding:0 9px;border-radius:999px;display:inline-flex;align-items:center;gap:4px;transition:all .18s ease",
                                  )}
                                >
                                  <span
                                    style={css(
                                      "font-family:'Material Symbols Rounded';font-size:14px",
                                    )}
                                  >
                                    {translateUi("undo")}
                                  </span>
                                  {translateUi("Repor")}
                                </button>
                              ) : null}
                              {c.isPaid ? (
                                <>
                                  <button
                                    className="om-b7add82c7b om-121e9873ad"
                                    onClick={c.onReceipt}
                                    style={css(
                                      "border:0;background:transparent;color:#4A4245;cursor:pointer;font-size:11px;font-weight:500;height:30px;padding:0 9px;border-radius:999px;display:inline-flex;align-items:center;gap:4px;transition:all .18s ease",
                                    )}
                                  >
                                    <span
                                      style={css(
                                        "font-family:'Material Symbols Rounded';font-size:14px;line-height:1;",
                                      )}
                                    >
                                      {translateUi("receipt")}
                                    </span>
                                    {translateUi("Recibo")}
                                  </button>
                                  <button
                                    className="om-b7add82c7b om-121e9873ad"
                                    onClick={c.onCancelPay}
                                    style={css(
                                      "border:0;background:transparent;color:#B50F35;cursor:pointer;font-size:11px;font-weight:500;height:30px;padding:0 9px;border-radius:999px;display:inline-flex;align-items:center;gap:4px;transition:all .18s ease",
                                    )}
                                  >
                                    {translateUi("Anular")}
                                  </button>
                                </>
                              ) : null}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </>
              ) : null}
              {v.tabPres ? (
                <>
                  <div
                    style={css(
                      "display:flex;gap:7px;overflow-x:auto;padding-bottom:2px",
                    )}
                  >
                    {(v.prEnrols || []).map((a, $index) => {
                      return (
                        <button
                          key={$index}
                          className="om-456ccd393d om-b9b3a67b9c"
                          onClick={a.onClick}
                          style={css(
                            "flex-shrink:0;border:1.5px solid " +
                              (a.bd ?? "") +
                              ";background:#fff;border-radius:16px;padding:9px 12px;cursor:pointer;text-align:left;transition:all .18s ease",
                          )}
                        >
                          <div style={css("font-weight:500;font-size:11px")}>
                            {display(a.name)}
                          </div>
                          <div style={css("font-size:11px;color:#8A8083")}>
                            {display(a.sub)}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                  <div
                    style={css(
                      "display:grid;grid-template-columns:repeat(auto-fit,minmax(131px,1fr));gap:12px",
                    )}
                  >
                    {(v.pAttStats || []).map((k, $index) => {
                      return (
                        <div
                          key={$index}
                          style={css(
                            "background:#fff;border:1px solid rgba(31,26,28,.04);border-radius:21px;box-shadow:0 1px 2px rgba(31,26,28,.04),0 11px 28px -12px rgba(31,26,28,.14);padding:14px",
                          )}
                        >
                          <div style={css("font-size:11px;color:#6E6668")}>
                            {display(k.label)}
                          </div>
                          <div style={css("font-size:21px;font-weight:600")}>
                            {display(k.val)}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <div
                    style={css(
                      "background:#fff;border:1px solid rgba(31,26,28,.04);border-radius:21px;box-shadow:0 1px 2px rgba(31,26,28,.04),0 11px 28px -12px rgba(31,26,28,.14);padding:18px;display:flex;flex-direction:column;gap:12px",
                    )}
                  >
                    <div
                      style={css(
                        "display:flex;justify-content:space-between;gap:9px;flex-wrap:wrap;align-items:baseline",
                      )}
                    >
                      <div style={css("font-weight:600")}>
                        {display(v.prTitle)}
                      </div>
                      <div style={css("font-size:11px;color:#8A8083")}>
                        {translateUi("Clique numa aula para alterar o estado")}
                      </div>
                    </div>
                    <div
                      style={css(
                        "display:grid;grid-template-columns:repeat(auto-fill,minmax(54px,1fr));gap:7px",
                      )}
                    >
                      {v.profilePending ? (
                        <ProfileSkeleton rows={2} height={56} grid />
                      ) : v.prDots.length === 0 ? (
                        <div
                          style={css(
                            "padding:18px;border-radius:16px;background:#fff;color:#6E6668;font-size:11px;text-align:center;grid-column:1 / -1",
                          )}
                        >
                          {translateUi("Sem registos de presença.")}
                        </div>
                      ) : null}
                      {(v.prDots || []).map((d, $index) => {
                        return (
                          <button
                            key={$index}
                            className="om-b08bac3b36 om-35b4562058"
                            onClick={d.onClick}
                            title={d.title}
                            style={css(
                              "position:relative;border:0;border-radius:12px;padding:7px 5px;background:" +
                                (d.bg ?? "") +
                                ";color:" +
                                (d.fg ?? "") +
                                ";text-align:center;cursor:pointer;box-shadow:" +
                                (d.ring ?? "") +
                                ";transition:all .18s ease",
                            )}
                          >
                            <div style={css("font-size:10px;opacity:.85")}>
                              {display(d.date)}
                            </div>
                            <div style={css("font-weight:600")}>
                              {display(d.s)}
                            </div>
                            {d.edited ? (
                              <span
                                style={css(
                                  "position:absolute;top:4px;right:5px;width:5px;height:5px;border-radius:50%;background:currentColor;opacity:.6",
                                )}
                              />
                            ) : null}
                          </button>
                        );
                      })}
                    </div>
                    {v.prEdit ? (
                      <div
                        style={css(
                          "display:flex;flex-direction:column;gap:9px;padding:12px;border-radius:16px;background:#F7F5F5;animation:fadeUp .25s cubic-bezier(.2,.8,.2,1) backwards",
                        )}
                      >
                        <div
                          style={css(
                            "display:flex;justify-content:space-between;align-items:center;gap:9px",
                          )}
                        >
                          <div>
                            <div style={css("font-weight:500")}>
                              {display(v.prEditDate)}
                            </div>
                            <div style={css("font-size:11px;color:#6E6668")}>
                              {display(v.prEditSub)}
                            </div>
                          </div>
                          <button
                            className="om-211d6e80f6"
                            onClick={v.closePrDot}
                            title={translateUi("Fechar")}
                            style={css(
                              "border:0;background:transparent;width:28px;height:28px;border-radius:50%;cursor:pointer;display:grid;place-items:center;color:#6E6668;transition:all .18s ease",
                            )}
                          >
                            <span
                              style={css(
                                "font-family:'Material Symbols Rounded';font-size:16px;line-height:1;",
                              )}
                            >
                              {translateUi("close")}
                            </span>
                          </button>
                        </div>
                        <div
                          style={css(
                            "display:grid;grid-template-columns:repeat(auto-fit,minmax(105px,1fr));gap:5px",
                          )}
                        >
                          {(v.prOpts || []).map((o, $index) => {
                            return (
                              <button
                                key={$index}
                                className="om-0882f375f4 om-121e9873ad"
                                onClick={o.onClick}
                                style={css(
                                  "display:flex;align-items:center;gap:7px;height:37px;padding:0 11px;border:1.5px solid " +
                                    (o.bd ?? "") +
                                    ";background:" +
                                    (o.bg ?? "") +
                                    ";color:" +
                                    (o.fg ?? "") +
                                    ";border-radius:999px;cursor:pointer;font-weight:500;font-size:11px;transition:all .18s ease",
                                )}
                              >
                                <span
                                  style={css(
                                    "width:19px;height:19px;border-radius:50%;background:" +
                                      (o.dotBg ?? "") +
                                      ";color:" +
                                      (o.dotFg ?? "") +
                                      ";display:grid;place-items:center;font-size:10px;font-weight:600;flex-shrink:0",
                                  )}
                                >
                                  {display(o.s)}
                                </span>
                                {display(o.label)}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ) : null}
                    <div
                      style={css(
                        "display:flex;gap:14px;flex-wrap:wrap;font-size:11px;color:#6E6668",
                      )}
                    >
                      <span>{translateUi("P Presente")}</span>
                      <span>{translateUi("F Falta")}</span>
                      <span>{translateUi("A Atraso")}</span>
                      <span>{translateUi("J Falta justificada")}</span>
                      <span>{translateUi("• Alterado manualmente")}</span>
                    </div>
                  </div>
                </>
              ) : null}
              {v.tabAval && !v.avHasEnrollment ? (
                <div
                  style={css(
                    "padding:18px;border-radius:16px;background:#fff;color:#6E6668;font-size:11px;text-align:center",
                  )}
                >
                  {translateUi("Nenhuma inscrição disponível para avaliações.")}
                </div>
              ) : null}
              {v.tabAval && v.avHasEnrollment ? (
                <>
                  {!v.avHasGrades ? (
                    <div
                      style={css(
                        "padding:18px;border-radius:16px;background:#fff;color:#6E6668;font-size:11px;text-align:center",
                      )}
                    >
                      {translateUi("Ainda não existem avaliações registadas.")}
                    </div>
                  ) : null}
                  <div
                    style={css(
                      "display:flex;gap:7px;overflow-x:auto;padding-bottom:2px",
                    )}
                  >
                    {(v.avEnrols || []).map((a, $index) => {
                      return (
                        <button
                          key={$index}
                          className="om-456ccd393d om-b9b3a67b9c"
                          onClick={a.onClick}
                          style={css(
                            "flex-shrink:0;border:1.5px solid " +
                              (a.bd ?? "") +
                              ";background:#fff;border-radius:16px;padding:9px 12px;cursor:pointer;text-align:left;transition:all .18s ease",
                          )}
                        >
                          <div style={css("font-weight:500;font-size:11px")}>
                            {display(a.name)}
                          </div>
                          <div style={css("font-size:11px;color:#8A8083")}>
                            {display(a.sub)}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                  <div
                    style={css(
                      "background:#fff;border:1px solid rgba(31,26,28,.04);border-radius:21px;box-shadow:0 1px 2px rgba(31,26,28,.04),0 11px 28px -12px rgba(31,26,28,.14);padding:5px 18px",
                    )}
                  >
                    {(v.avCats || []).map((c, $index) => {
                      const v127 = {
                        ...v,
                        c,
                        $index,
                      };
                      return (
                        <div
                          key={$index}
                          style={css(
                            "padding:12px 0;border-bottom:1px solid #F4F0F1;display:flex;flex-direction:column;gap:7px",
                          )}
                        >
                          <div
                            style={css(
                              "display:flex;align-items:center;gap:11px",
                            )}
                          >
                            <span
                              style={css(
                                "font-family:'Material Symbols Rounded';font-size:18px;color:#8A8083",
                              )}
                            >
                              {display(v127.c.icon)}
                            </span>
                            <div style={css("flex:1;min-width:0")}>
                              <div style={css("font-weight:500")}>
                                {display(v127.c.label)}
                              </div>
                              <div style={css("font-size:11px;color:#6E6668")}>
                                {display(v127.c.count)}
                                {" " + translateUi("· média") + " "}
                                {display(v127.c.avg)}
                              </div>
                            </div>
                            {v127.c.canAdd ? (
                              <button
                                className="om-b7add82c7b om-121e9873ad"
                                onClick={v127.c.onAdd}
                                style={css(
                                  "border:0;background:transparent;color:#4A4245;cursor:pointer;font-size:11px;font-weight:500;height:28px;padding:0 9px;border-radius:999px;display:inline-flex;align-items:center;gap:4px;transition:all .18s ease",
                                )}
                              >
                                <span
                                  style={css(
                                    "font-family:'Material Symbols Rounded';font-size:14px;line-height:1;",
                                  )}
                                >
                                  {translateUi("add")}
                                </span>
                                {translateUi("Adicionar")}
                              </button>
                            ) : null}
                          </div>
                          <div
                            style={css(
                              "display:flex;flex-direction:column;gap:4px;padding-left:28px",
                            )}
                          >
                            {(v127.c.items || []).map((it, $index) => {
                              const v128 = {
                                ...v127,
                                it,
                                $index,
                              };
                              return (
                                <div
                                  key={$index}
                                  style={css(
                                    "display:flex;align-items:center;gap:7px;animation:fadeUp .25s ease backwards",
                                  )}
                                >
                                  <div
                                    style={css(
                                      "flex:1;min-width:0;font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis",
                                    )}
                                  >
                                    <span style={css("font-weight:500")}>
                                      {display(v128.it.name)}
                                    </span>
                                    <span style={css("color:#8A8083")}>
                                      {" " + translateUi("·") + " "}
                                      {display(v128.it.date)}
                                    </span>
                                  </div>
                                  <input
                                    maxLength={LIMITS.examGrade}
                                    className="om-af5a0dda1a om-085f976b12"
                                    value={v128.it.v}
                                    onChange={v128.it.onChange}
                                    placeholder={translateUi("nota")}
                                    inputMode="decimal"
                                    style={css(
                                      "height:30px;width:56px;border:1px solid transparent;background:#F5F2F3;border-radius:9px;padding:0 7px;text-align:center;font-weight:600;transition:all .18s ease",
                                    )}
                                  />
                                  <span
                                    style={css("font-size:11px;color:#8A8083")}
                                  >
                                    {translateUi("/20")}
                                  </span>
                                  {v128.it.canRemove ? (
                                    <button
                                      className="om-ec4fb52db1"
                                      onClick={v128.it.onRemove}
                                      title={translateUi("Remover")}
                                      style={css(
                                        "border:0;background:transparent;width:26px;height:26px;border-radius:50%;cursor:pointer;display:grid;place-items:center;color:#B5ABAE;transition:all .18s ease",
                                      )}
                                    >
                                      <span
                                        style={css(
                                          "font-family:'Material Symbols Rounded';font-size:14px;line-height:1;",
                                        )}
                                      >
                                        {translateUi("close")}
                                      </span>
                                    </button>
                                  ) : null}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                    <div
                      style={css(
                        "display:flex;align-items:center;gap:12px;padding:11px 0;border-bottom:1px solid #F4F0F1;flex-wrap:wrap",
                      )}
                    >
                      <span
                        style={css(
                          "font-family:'Material Symbols Rounded';font-size:18px;line-height:1;color:#8A8083",
                        )}
                      >
                        {translateUi("flag")}
                      </span>
                      <div style={css("flex:1;min-width:123px")}>
                        <div style={css("font-weight:500")}>
                          {translateUi("Exame final")}
                        </div>
                        <div style={css("font-size:11px;color:#6E6668")}>
                          {display(v.avExamDate)}
                        </div>
                      </div>
                      {v.avExamDone ? (
                        <>
                          <div style={css("font-size:16px;font-weight:600")}>
                            {display(v.avExamVal)}
                          </div>
                          <div
                            style={css(
                              "font-size:11px;color:#6E6668;width:21px",
                            )}
                          >
                            {translateUi("/20")}
                          </div>
                          <button
                            className="om-5fef1e9c1b"
                            onClick={v.avEditExam}
                            title={translateUi("Corrigir nota")}
                            style={css(
                              "border:0;background:transparent;width:28px;height:28px;border-radius:50%;cursor:pointer;display:grid;place-items:center;color:#8A8083;transition:all .18s ease",
                            )}
                          >
                            <span
                              style={css(
                                "font-family:'Material Symbols Rounded';font-size:14px;line-height:1;",
                              )}
                            >
                              {translateUi("edit")}
                            </span>
                          </button>
                        </>
                      ) : null}
                      {v.avExamTodo ? (
                        <>
                          <input
                            maxLength={LIMITS.examGrade}
                            className="om-af5a0dda1a om-085f976b12"
                            value={v.avExamIn}
                            onChange={v.onAvExamIn}
                            placeholder={translateUi("0–20")}
                            inputMode="decimal"
                            style={css(
                              "height:33px;width:74px;border:1px solid transparent;background:#F5F2F3;border-radius:11px;padding:0 9px;text-align:center;transition:all .18s ease",
                            )}
                          />
                          <button
                            className="om-f2f98c58d1 om-121e9873ad"
                            onClick={v.saveExam}
                            style={css(
                              "background:#D9123F;color:#fff;border:0;border-radius:999px;height:33px;padding:0 12px;font-weight:500;font-size:11px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:5px;box-shadow:0 7px 16px -7px rgba(217,18,63,.6);transition:all .2s cubic-bezier(.2,.8,.2,1)",
                            )}
                          >
                            {translateUi("Registar")}
                          </button>
                        </>
                      ) : null}
                    </div>
                    <div
                      style={css(
                        "display:flex;justify-content:space-between;padding:12px 0 11px;font-size:12px",
                      )}
                    >
                      <span style={css("color:#6E6668")}>
                        {translateUi("Média de frequência")}
                      </span>
                      <span style={css("font-weight:600")}>
                        {display(v.avFreq)}
                      </span>
                    </div>
                    {v.avExamDone ? (
                      <div
                        style={css(
                          "display:flex;justify-content:space-between;align-items:center;padding:11px 0 14px;border-top:1px solid #F4F0F1",
                        )}
                      >
                        <span style={css("font-weight:600")}>
                          {translateUi("Nota final")}
                        </span>
                        <span
                          style={css("display:flex;align-items:center;gap:9px")}
                        >
                          <span style={css("font-size:19px;font-weight:600")}>
                            {display(v.avFinal)}
                          </span>
                          <span
                            style={css(
                              "font-size:11px;font-weight:500;padding:3px 8px;border-radius:87px;background:" +
                                (v.avResBg ?? "") +
                                ";color:" +
                                (v.avResFg ?? "") +
                                "",
                            )}
                          >
                            {display(v.avRes)}
                          </span>
                        </span>
                      </div>
                    ) : null}
                  </div>
                  {v.avCanCert ? (
                    <div
                      style={css(
                        "display:flex;align-items:center;gap:14px;padding:16px;border-radius:21px;background:linear-gradient(135deg,#FFF6F8,#fff 70%);border:1px solid #F6DCE2;flex-wrap:wrap;animation:fadeUp .35s cubic-bezier(.2,.8,.2,1) backwards",
                      )}
                    >
                      <div
                        style={css(
                          "width:42px;height:42px;border-radius:50%;background:#fff;box-shadow:0 5px 14px -7px rgba(217,18,63,.35);display:grid;place-items:center;flex-shrink:0",
                        )}
                      >
                        <span
                          style={css(
                            "font-family:'Material Symbols Rounded';font-size:23px;line-height:1;color:#D9123F",
                          )}
                        >
                          {translateUi("workspace_premium")}
                        </span>
                      </div>
                      <div style={css("flex:1;min-width:175px")}>
                        <div style={css("font-weight:600;font-size:14px")}>
                          {translateUi("Certificado disponível")}
                        </div>
                        <div style={css("font-size:11px;color:#6E6668")}>
                          {display(v.avCertSub)}
                        </div>
                      </div>
                      <button
                        className="om-f2f98c58d1 om-121e9873ad"
                        onClick={v.openCert}
                        style={css(
                          "background:#D9123F;color:#fff;border:0;border-radius:999px;height:39px;padding:0 18px;font-weight:500;font-size:12px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:5px;box-shadow:0 7px 16px -7px rgba(217,18,63,.6);transition:all .2s cubic-bezier(.2,.8,.2,1)",
                        )}
                      >
                        {translateUi("Gerar certificado")}
                      </button>
                    </div>
                  ) : null}
                  {v.avFailed ? (
                    <div
                      style={css(
                        "display:flex;gap:9px;padding:11px 14px;background:#F7F5F5;color:#4A4245;border-radius:16px;font-size:11px;align-items:center",
                      )}
                    >
                      <span
                        style={css(
                          "font-family:'Material Symbols Rounded';font-size:18px;line-height:1;color:#8A8083",
                        )}
                      >
                        {translateUi("info")}
                      </span>
                      {translateUi(
                        "Nota final abaixo de 10 valores — o certificado não pode ser emitido.",
                      )}
                    </div>
                  ) : null}
                  {v.avNoExam ? (
                    <div
                      style={css(
                        "display:flex;gap:9px;padding:11px 14px;background:#F7F5F5;color:#4A4245;border-radius:16px;font-size:11px;align-items:center",
                      )}
                    >
                      <span
                        style={css(
                          "font-family:'Material Symbols Rounded';font-size:18px;line-height:1;color:#8A8083",
                        )}
                      >
                        {translateUi("workspace_premium")}
                      </span>
                      {translateUi(
                        "Registe a nota do exame final para emitir o certificado desta inscrição.",
                      )}
                    </div>
                  ) : null}
                </>
              ) : null}
              {v.tabDocs ? (
                <div
                  style={css(
                    "display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,193px),1fr));gap:12px",
                  )}
                >
                  {v.pDocs.length === 0 ? (
                    <div
                      style={css(
                        "padding:18px;border-radius:16px;background:#fff;color:#6E6668;font-size:11px;text-align:center;grid-column:1 / -1",
                      )}
                    >
                      {translateUi("Nenhum documento encontrado.")}
                    </div>
                  ) : null}
                  {(v.pDocs || []).map((d, $index) => {
                    return (
                      <div
                        key={$index}
                        style={css(
                          "background:#fff;border:1px solid rgba(31,26,28,.04);border-radius:21px;box-shadow:0 1px 2px rgba(31,26,28,.04),0 11px 28px -12px rgba(31,26,28,.14);padding:12px;display:flex;flex-direction:column;gap:11px;animation:fadeUp .35s cubic-bezier(.2,.8,.2,1) backwards",
                        )}
                      >
                        {d.imageUrl ? (
                          <img
                            src={d.imageUrl}
                            alt={d.name}
                            style={css(
                              "width:100%;aspect-ratio:1.58;border-radius:12px;object-fit:cover",
                            )}
                          />
                        ) : (
                          <div
                            style={css(
                              "aspect-ratio:1.58;border-radius:12px;background:#F7F5F5;display:grid;place-items:center;font-size:11px;color:#8A8083;text-align:center;padding:7px",
                            )}
                          >
                            {translateUi("Sem imagem disponível")}
                          </div>
                        )}
                        <div
                          style={css(
                            "display:flex;justify-content:space-between;gap:7px;align-items:flex-start",
                          )}
                        >
                          <div style={css("min-width:0")}>
                            <div style={css("font-weight:500")}>
                              {display(d.name)}
                            </div>
                            <div style={css("font-size:11px;color:#6E6668")}>
                              {display(d.meta)}
                            </div>
                          </div>
                          <span
                            style={css(
                              "font-size:11px;font-weight:500;padding:3px 8px;border-radius:87px;background:" +
                                (d.stBg ?? "") +
                                ";color:" +
                                (d.stFg ?? "") +
                                ";white-space:nowrap",
                            )}
                          >
                            {display(d.stL)}
                          </span>
                        </div>
                        {!v.isProf ? (
                          <div style={css("display:flex;gap:5px")}>
                            {d.present ? (
                              <>
                                <button
                                  className="om-68465076a1 om-121e9873ad"
                                  onClick={d.onUpdate}
                                  disabled={v.profileImageBusy}
                                  style={css(
                                    "flex:1;background:#fff;color:#1F1A1C;border:1px solid #E7E1E2;border-radius:999px;height:33px;padding:0 11px;font-weight:500;font-size:11px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:5px;transition:all .2s cubic-bezier(.2,.8,.2,1)",
                                  )}
                                >
                                  <span
                                    style={css(
                                      "font-family:'Material Symbols Rounded';font-size:14px;line-height:1;",
                                    )}
                                  >
                                    {translateUi("refresh")}
                                  </span>
                                  {translateUi("Actualizar")}
                                </button>
                                <button
                                  className="om-17278d0c8b"
                                  onClick={d.onRemove}
                                  disabled={v.profileImageBusy}
                                  title={translateUi("Remover")}
                                  style={css(
                                    "border:0;background:transparent;width:33px;height:33px;border-radius:50%;cursor:pointer;display:grid;place-items:center;color:#B50F35;transition:all .18s ease",
                                  )}
                                >
                                  <span
                                    style={css(
                                      "font-family:'Material Symbols Rounded';font-size:16px;line-height:1;",
                                    )}
                                  >
                                    {translateUi("delete")}
                                  </span>
                                </button>
                              </>
                            ) : null}
                            {d.missing ? (
                              <button
                                className="om-f2f98c58d1 om-121e9873ad"
                                onClick={d.onUpdate}
                                disabled={v.profileImageBusy}
                                style={css(
                                  "flex:1;background:#D9123F;color:#fff;border:0;border-radius:999px;height:33px;padding:0 12px;font-weight:500;font-size:11px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:5px;box-shadow:0 7px 16px -7px rgba(217,18,63,.6);transition:all .2s cubic-bezier(.2,.8,.2,1)",
                                )}
                              >
                                <span
                                  style={css(
                                    "font-family:'Material Symbols Rounded';font-size:14px;line-height:1;",
                                  )}
                                >
                                  {translateUi("upload")}
                                </span>
                                {translateUi("Carregar")}
                              </button>
                            ) : null}
                          </div>
                        ) : null}
                      </div>
                    );
                  })}
                  {!v.isProf ? (
                    <button
                      className="om-2fda04e102 om-4d534fa175"
                      onClick={v.openAddDoc}
                      disabled={v.profileImageBusy}
                      style={css(
                        "border:1.5px dashed #DDD5D7;background:transparent;border-radius:21px;min-height:193px;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:7px;color:#4A4245;font-weight:500;transition:all .2s ease",
                      )}
                    >
                      <span
                        style={css(
                          "font-family:'Material Symbols Rounded';font-size:25px;line-height:1;",
                        )}
                      >
                        {translateUi("add")}
                      </span>
                      {translateUi("Adicionar documento")}
                    </button>
                  ) : null}
                </div>
              ) : null}
            </div>
          </div>
        </>
      ) : null}
      {v.isNew ? (
        <>
          <div
            onClick={v.closeNew}
            style={css(
              "position:fixed;inset:0;z-index:74;background:rgba(31,26,28,.32);backdrop-filter:blur(5px);animation:fade .2s ease backwards",
            )}
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label={translateUi("Matrícula")}
            style={css(
              "position:fixed;top:11px;right:11px;bottom:11px;width:min(700px,calc(100vw - 21px));z-index:75;display:flex;flex-direction:column;background:#fff;border-radius:26px;box-shadow:0 35px 79px -26px rgba(31,26,28,.45);overflow:hidden;animation:sheetIn .38s cubic-bezier(.2,.8,.2,1) backwards",
            )}
          >
            <div style={css("display:contents")}>
              <div
                style={css(
                  "display:flex;justify-content:space-between;align-items:center;gap:11px;padding:18px 21px 11px;flex-shrink:0",
                )}
              >
                <div style={css("min-width:0")}>
                  <div style={css("font-size:11px;color:#7A7174")}>
                    {display(v.wzTitle)}
                    {" " + translateUi("·") + " "}
                    {display(v.tenant.city)}
                  </div>
                  <div
                    style={css(
                      "font-size:19px;font-weight:600;letter-spacing:-.02em",
                    )}
                  >
                    {display(v.wzName)}
                  </div>
                </div>
                <button
                  className="om-d8532bcb09"
                  onClick={v.closeNew}
                  style={css(
                    "border:0;background:#F4F0F1;border-radius:50%;width:35px;height:35px;cursor:pointer;display:grid;place-items:center;flex-shrink:0;transition:all .18s ease",
                  )}
                >
                  <span
                    style={css(
                      "font-family:'Material Symbols Rounded';font-size:18px;line-height:1",
                    )}
                  >
                    {translateUi("close")}
                  </span>
                </button>
              </div>
              <div
                style={css(
                  "display:flex;align-items:center;gap:9px;flex-wrap:wrap;padding:0 21px 12px;flex-shrink:0",
                )}
              >
                <div
                  role="group"
                  aria-label={translateUi("Tipo de matrícula")}
                  style={css(
                    "display:inline-flex;gap:2px;padding:3px;border-radius:999px;background:#F4F0F1",
                  )}
                >
                  {(v.wzModes || []).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      aria-pressed={m.on}
                      data-testid={"enrol-mode-" + m.id}
                      onClick={m.pick}
                      style={css(
                        "border:0;border-radius:999px;height:30px;padding:0 12px;font-size:11px;font-weight:500;cursor:pointer;display:inline-flex;align-items:center;gap:5px;transition:all .18s ease;" +
                          (m.on
                            ? "background:#fff;color:#1F1A1C;box-shadow:0 1px 3px rgba(31,26,28,.12)"
                            : "background:transparent;color:#6E6668"),
                      )}
                    >
                      <span
                        aria-hidden="true"
                        style={css(
                          "font-family:'Material Symbols Rounded';font-size:15px;line-height:1",
                        )}
                      >
                        {m.icon}
                      </span>
                      {translateUi(m.label)}
                    </button>
                  ))}
                </div>
                <span style={css("flex:1")} />
                {v.wzYearChoice ? (
                  <div
                    role="group"
                    aria-label={translateUi("Ano da matrícula")}
                    style={css(
                      "display:inline-flex;align-items:center;gap:2px;padding:3px;border-radius:999px;background:#F4F0F1",
                    )}
                  >
                    <span
                      style={css(
                        "font-size:11px;color:#6E6668;padding:0 7px 0 9px",
                      )}
                    >
                      {translateUi("Ano")}
                    </span>
                    {(v.wzYears || []).map((y) => (
                      <button
                        key={y.label}
                        type="button"
                        aria-pressed={y.on}
                        title={
                          y.taken
                            ? translateUi("Já matriculado neste ano")
                            : translateUi(y.sub)
                        }
                        data-testid={"enrol-year-" + y.label}
                        disabled={y.taken && !y.on}
                        onClick={y.pick}
                        style={css(
                          "border:0;border-radius:999px;height:30px;padding:0 12px;font-size:11px;font-weight:600;transition:all .18s ease;" +
                            (y.taken && !y.on
                              ? "cursor:not-allowed;text-decoration:line-through;opacity:.45;"
                              : "cursor:pointer;") +
                            (y.on
                              ? "background:#D9123F;color:#fff;box-shadow:0 5px 12px -7px rgba(217,18,63,.7)"
                              : "background:transparent;color:#4A4245"),
                        )}
                      >
                        {display(y.label)}
                      </button>
                    ))}
                  </div>
                ) : (
                  <span
                    style={css(
                      "font-size:11px;font-weight:600;padding:7px 11px;border-radius:999px;background:#F4F0F1;color:#4A4245",
                    )}
                  >
                    {translateUi("Ano lectivo") + " "}
                    {display(v.wzYear)}
                  </span>
                )}
              </div>
              <div
                style={css(
                  "display:flex;align-items:center;padding:0 21px 16px;flex-shrink:0",
                )}
              >
                {(v.wzSteps || []).map((s, $index) => {
                  return (
                    <div
                      key={$index}
                      style={css(
                        "display:flex;align-items:center;flex:" +
                          (s.flex ?? "") +
                          ";min-width:0",
                      )}
                    >
                      <button
                        onClick={s.onClick}
                        title={s.label}
                        style={css(
                          "display:flex;align-items:center;gap:7px;border:0;background:transparent;padding:0;cursor:" +
                            (s.cursor ?? "") +
                            ";flex-shrink:0",
                        )}
                      >
                        <div
                          style={css(
                            "width:28px;height:28px;border-radius:50%;background:" +
                              (s.dotBg ?? "") +
                              ";color:" +
                              (s.dotFg ?? "") +
                              ";box-shadow:" +
                              (s.ring ?? "") +
                              ";display:grid;place-items:center;font-size:11px;font-weight:600;transition:all .3s ease",
                          )}
                        >
                          {s.done ? (
                            <span
                              style={css(
                                "font-family:'Material Symbols Rounded';font-size:16px;line-height:1",
                              )}
                            >
                              {translateUi("check")}
                            </span>
                          ) : null}
                          {s.todo ? <>{display(s.n)}</> : null}
                        </div>
                        {s.showLabel ? (
                          <span
                            style={css(
                              "font-size:11px;font-weight:" +
                                (s.fw ?? "") +
                                ";color:" +
                                (s.fg ?? "") +
                                ";white-space:nowrap",
                            )}
                          >
                            {display(s.label)}
                          </span>
                        ) : null}
                      </button>
                      {s.notLast ? (
                        <div
                          style={css(
                            "flex:1;height:2px;margin:0 9px;border-radius:2px;background:#F1ECED;overflow:hidden;min-width:11px",
                          )}
                        >
                          <div
                            style={css(
                              "height:100%;width:" +
                                (s.fill ?? "") +
                                ";background:#D9123F;transition:width .4s cubic-bezier(.2,.8,.2,1)",
                            )}
                          />
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
              <div style={css("height:1px;background:#F1ECED;flex-shrink:0")} />
              <div style={css("flex:1;overflow-y:auto;padding:21px")}>
                {v.wzPick ? (
                  <div
                    style={css(
                      "display:flex;flex-direction:column;gap:12px;animation:" +
                        (v.wzAnim ?? "") +
                        " .38s cubic-bezier(.2,.8,.2,1) backwards",
                    )}
                  >
                    <div>
                      <div
                        style={css(
                          "font-size:18px;font-weight:600;letter-spacing:-.015em",
                        )}
                      >
                        {translateUi("Que estudante vai matricular?")}
                      </div>
                      <div
                        style={css(
                          "font-size:12px;color:#6E6668;margin-top:4px;text-wrap:pretty",
                        )}
                      >
                        {display(v.renewPendingL)}
                        {" " + translateUi("·") + " "}
                        {translateUi(
                          "Os dados pessoais e documentos já registados mantêm-se.",
                        )}
                      </div>
                    </div>
                    <div style={css("position:relative")}>
                      <span
                        aria-hidden="true"
                        style={css(
                          "position:absolute;left:12px;top:50%;transform:translateY(-50%);font-family:'Material Symbols Rounded';font-size:18px;color:#8A8083;pointer-events:none",
                        )}
                      >
                        search
                      </span>
                      <input
                        type="search"
                        autoFocus
                        value={v.renewQ}
                        onChange={v.onRenewQ}
                        maxLength={80}
                        aria-label={translateUi("Pesquisar estudante")}
                        placeholder={translateUi(
                          "Pesquisar por nome, código ou Nº do BI",
                        )}
                        style={css(
                          "width:100%;height:40px;border:1px solid #ECE7E8;background:#F7F4F5;border-radius:12px;padding:0 12px 0 37px;font-size:12px",
                        )}
                      />
                    </div>
                    {v.renewEmpty ? (
                      <div
                        style={css(
                          "padding:21px;border-radius:16px;background:#FBF9F9;color:#6E6668;font-size:11px;text-align:center",
                        )}
                      >
                        {translateUi("Nenhum estudante encontrado.")}
                      </div>
                    ) : null}
                    <div
                      role="listbox"
                      aria-label={translateUi("Estudantes")}
                      style={css("display:flex;flex-direction:column;gap:7px")}
                    >
                      {(v.renewList || []).map((r) => (
                        <button
                          key={r.id}
                          type="button"
                          role="option"
                          aria-selected={r.on}
                          aria-disabled={r.done}
                          data-testid={"renew-student-" + r.id}
                          onClick={r.onClick}
                          style={css(
                            "display:flex;align-items:center;gap:11px;text-align:left;border:1.5px solid " +
                              r.bd +
                              ";background:" +
                              r.bg +
                              ";opacity:" +
                              r.op +
                              ";border-radius:16px;padding:9px 12px;cursor:" +
                              (r.done ? "default" : "pointer") +
                              ";transition:all .18s ease",
                          )}
                        >
                          <span
                            style={css(
                              "width:35px;height:35px;border-radius:12px;display:grid;place-items:center;font-size:11px;font-weight:600;flex-shrink:0;background:" +
                                r.avBg +
                                ";color:" +
                                r.avFg,
                            )}
                          >
                            {display(r.ini)}
                          </span>
                          <span style={css("flex:1;min-width:0")}>
                            <span
                              style={css(
                                "display:block;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis",
                              )}
                            >
                              {display(r.name)}
                            </span>
                            <span
                              style={css(
                                "display:block;font-size:11px;color:#6E6668;white-space:nowrap;overflow:hidden;text-overflow:ellipsis",
                              )}
                            >
                              {display(r.code)}
                              {" " + translateUi("·") + " "}
                              {display(r.done ? r.note : r.sub)}
                            </span>
                          </span>
                          <span
                            style={css(
                              "display:flex;gap:4px;flex-shrink:0;flex-wrap:wrap;justify-content:flex-end",
                            )}
                          >
                            {r.years.map((y) => (
                              <span
                                key={y.label}
                                style={css(
                                  "font-size:10px;font-weight:600;padding:3px 7px;border-radius:999px;" +
                                    (y.on
                                      ? "background:#E6F4EC;color:#1E6B43"
                                      : "background:#F4F0F1;color:#6E6668"),
                                )}
                              >
                                {display(y.label)}
                              </span>
                            ))}
                          </span>
                          {r.on ? (
                            <span
                              aria-hidden="true"
                              style={css(
                                "font-family:'Material Symbols Rounded';font-size:19px;color:#D9123F;font-variation-settings:'FILL' 1",
                              )}
                            >
                              check_circle
                            </span>
                          ) : null}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : null}
                {v.wz0 ? (
                  <div
                    style={css(
                      "display:flex;flex-direction:column;gap:16px;animation:" +
                        (v.wzAnim ?? "") +
                        " .38s cubic-bezier(.2,.8,.2,1) backwards",
                    )}
                  >
                    <section
                      aria-label={translateUi("Documento de identificação")}
                      style={css(
                        "display:flex;flex-direction:column;gap:12px;padding:16px;border:1px solid #EFEAEB;border-radius:21px",
                      )}
                    >
                      <div
                        style={css(
                          "display:flex;justify-content:space-between;align-items:flex-start;gap:11px;flex-wrap:wrap",
                        )}
                      >
                        <div style={css("min-width:0;flex:1 1 210px")}>
                          <div
                            style={css(
                              "display:flex;align-items:center;gap:7px;font-size:14px;font-weight:600;letter-spacing:-.01em",
                            )}
                          >
                            <span
                              style={css(
                                "display:grid;place-items:center;width:21px;height:21px;border-radius:50%;font-size:11px;font-weight:600;" +
                                  (v.docStatusOk
                                    ? "background:#E6F4EC;color:#1E6B43"
                                    : "background:#FDECEF;color:#B50F35"),
                              )}
                            >
                              1
                            </span>
                            {translateUi("Documento de identificação")}
                            <span
                              style={css(
                                "font-size:10px;font-weight:600;padding:3px 7px;border-radius:999px;" +
                                  (v.docStatusOk
                                    ? "background:#E6F4EC;color:#1E6B43"
                                    : "background:#F4F0F1;color:#6E6668"),
                              )}
                            >
                              {translateUi(v.docStatus)}
                              {v.capTwo ? " · " + v.docProgress : ""}
                            </span>
                          </div>
                          <div
                            style={css(
                              "font-size:11px;color:#6E6668;margin-top:4px;text-wrap:pretty",
                            )}
                          >
                            {display(v.capHint)}
                          </div>
                        </div>
                        <div style={css("position:relative;flex:0 1 245px")}>
                          <select
                            className="om-af5a0dda1a om-085f976b12"
                            aria-label={translateUi("Tipo de documento")}
                            value={v.docTypeVal}
                            onChange={v.onDocType}
                            style={css(
                              "appearance:none;-webkit-appearance:none;height:33px;border:1px solid transparent;background:#F5F2F3;border-radius:11px;padding:0 32px 0 11px;width:100%;font-size:11px;font-weight:500;cursor:pointer;transition:all .18s ease",
                            )}
                          >
                            {(v.docTypes || []).map((d, $index) => {
                              return (
                                <option key={$index} value={d.key}>
                                  {display(d.label)}
                                  {" " + translateUi("—") + " "}
                                  {display(d.sub)}
                                </option>
                              );
                            })}
                          </select>
                          <span
                            style={css(
                              "position:absolute;right:9px;top:50%;transform:translateY(-50%);pointer-events:none;font-family:'Material Symbols Rounded';font-size:18px;color:#6E6668",
                            )}
                          >
                            {translateUi("expand_more")}
                          </span>
                        </div>
                      </div>
                      <div
                        style={css(
                          "display:grid;grid-template-columns:" +
                            (v.capTwo
                              ? "repeat(auto-fit,minmax(193px,1fr))"
                              : "minmax(0,298px)") +
                            ";gap:11px",
                        )}
                      >
                        {(v.capSides || []).map((s) => {
                          return (
                            <div
                              key={s.key}
                              onDragOver={v.onDragOver}
                              onDrop={s.onDrop}
                              data-testid={"capture-" + s.key}
                              style={css(
                                "position:relative;aspect-ratio:1.586;border-radius:14px;overflow:hidden;border:1.5px " +
                                  (s.hasImg ? "solid " : "dashed ") +
                                  (s.bd ?? "") +
                                  ";background:" +
                                  (s.bg ?? "") +
                                  ";transition:border-color .25s ease",
                              )}
                            >
                              {s.noImg ? (
                                <div
                                  style={css(
                                    "position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:9px;text-align:center;padding:11px",
                                  )}
                                >
                                  <span
                                    style={css(
                                      "position:absolute;top:7px;left:7px;font-size:9px;font-weight:600;padding:3px 7px;border-radius:999px;background:#F1ECED;color:#4A4245;letter-spacing:.06em",
                                    )}
                                  >
                                    {display(s.badge)}
                                  </span>
                                  <span
                                    style={css(
                                      "font-family:'Material Symbols Rounded';font-size:25px;line-height:1;color:" +
                                        (s.ic ?? ""),
                                    )}
                                  >
                                    {display(s.icon)}
                                  </span>
                                  <div
                                    style={css(
                                      "display:flex;gap:5px;flex-wrap:wrap;justify-content:center",
                                    )}
                                  >
                                    {v.camAvailable ? (
                                      <button
                                        type="button"
                                        onClick={s.onCam}
                                        className="om-f2f98c58d1 om-121e9873ad"
                                        style={css(
                                          "border:0;background:#D9123F;color:#fff;border-radius:999px;height:28px;padding:0 11px;font-size:11px;font-weight:500;cursor:pointer;display:inline-flex;align-items:center;gap:4px;box-shadow:0 5px 12px -7px rgba(217,18,63,.7)",
                                        )}
                                      >
                                        <span
                                          aria-hidden="true"
                                          style={css(
                                            "font-family:'Material Symbols Rounded';font-size:14px;line-height:1",
                                          )}
                                        >
                                          photo_camera
                                        </span>
                                        {translateUi("Câmara")}
                                      </button>
                                    ) : null}
                                    <label
                                      className="om-574ccf92bd om-121e9873ad"
                                      style={css(
                                        "background:#fff;color:#1F1A1C;border:1px solid #E7E1E2;border-radius:999px;height:28px;padding:0 11px;font-size:11px;font-weight:500;cursor:pointer;display:inline-flex;align-items:center;gap:4px",
                                      )}
                                    >
                                      <input
                                        type="file"
                                        name={"doc-" + s.key}
                                        accept="image/*"
                                        capture={
                                          v.camAvailable
                                            ? undefined
                                            : "environment"
                                        }
                                        onChange={s.onFile}
                                        style={css("display:none")}
                                      />
                                      <span
                                        aria-hidden="true"
                                        style={css(
                                          "font-family:'Material Symbols Rounded';font-size:14px;line-height:1",
                                        )}
                                      >
                                        upload
                                      </span>
                                      {translateUi("Carregar")}
                                    </label>
                                  </div>
                                  <span
                                    style={css("font-size:10px;color:#8A8083")}
                                  >
                                    {translateUi(
                                      "ou arraste a imagem para aqui",
                                    )}
                                  </span>
                                </div>
                              ) : null}
                              {s.hasImg ? (
                                <>
                                  <div
                                    style={{
                                      ...css(
                                        "position:absolute;inset:0;background:#1A1517 center/cover no-repeat",
                                      ),
                                      backgroundImage: s.bgImg,
                                    }}
                                  />
                                  <span
                                    style={css(
                                      "position:absolute;top:7px;left:7px;font-size:9px;font-weight:600;padding:3px 7px;border-radius:999px;background:rgba(31,26,28,.62);color:#fff;letter-spacing:.06em",
                                    )}
                                  >
                                    {display(s.badge)}
                                  </span>
                                  {s.read ? (
                                    <span
                                      style={css(
                                        "position:absolute;top:5px;right:5px;width:21px;height:21px;border-radius:50%;background:#E6F4EC;color:#1E6B43;display:grid;place-items:center;font-family:'Material Symbols Rounded';font-size:14px;font-variation-settings:'FILL' 1",
                                      )}
                                    >
                                      {translateUi("check_circle")}
                                    </span>
                                  ) : null}
                                  {s.scanning ? (
                                    <div
                                      style={css(
                                        "position:absolute;left:0;right:0;top:" +
                                          (v.ocrLine ?? "") +
                                          ";height:2px;background:#fff;box-shadow:0 0 12px 2px rgba(255,255,255,.7)",
                                      )}
                                    />
                                  ) : null}
                                  <div
                                    style={css(
                                      "position:absolute;left:0;right:0;bottom:0;display:flex;gap:5px;justify-content:flex-end;flex-wrap:wrap;padding:21px 7px 7px;background:linear-gradient(180deg,transparent,rgba(31,26,28,.55))",
                                    )}
                                  >
                                    {v.camAvailable ? (
                                      <button
                                        type="button"
                                        onClick={s.onCam}
                                        className="om-574ccf92bd om-121e9873ad"
                                        style={css(
                                          "background:#fff;color:#1F1A1C;border:1px solid #E7E1E2;border-radius:999px;height:26px;padding:0 9px;font-size:11px;font-weight:500;cursor:pointer;display:inline-flex;align-items:center;gap:4px",
                                        )}
                                      >
                                        <span
                                          aria-hidden="true"
                                          style={css(
                                            "font-family:'Material Symbols Rounded';font-size:13px;line-height:1",
                                          )}
                                        >
                                          refresh
                                        </span>
                                        {translateUi("Refazer")}
                                      </button>
                                    ) : (
                                      <label
                                        className="om-574ccf92bd om-121e9873ad"
                                        style={css(
                                          "background:#fff;color:#1F1A1C;border:1px solid #E7E1E2;border-radius:999px;height:26px;padding:0 9px;font-size:11px;font-weight:500;cursor:pointer;display:inline-flex;align-items:center;gap:4px",
                                        )}
                                      >
                                        <input
                                          type="file"
                                          name={"doc-" + s.key + "-retake"}
                                          accept="image/*"
                                          capture="environment"
                                          onChange={s.onFile}
                                          style={css("display:none")}
                                        />
                                        <span
                                          aria-hidden="true"
                                          style={css(
                                            "font-family:'Material Symbols Rounded';font-size:13px;line-height:1",
                                          )}
                                        >
                                          refresh
                                        </span>
                                        {translateUi("Refazer")}
                                      </label>
                                    )}
                                  </div>
                                </>
                              ) : null}
                            </div>
                          );
                        })}
                      </div>
                      {v.ocrScanning ? (
                        <div
                          style={css(
                            "display:flex;align-items:center;gap:9px;max-width:525px",
                          )}
                        >
                          <div
                            style={css(
                              "flex:1;height:4px;border-radius:8px;background:#F1ECED;overflow:hidden",
                            )}
                          >
                            <div
                              style={css(
                                "height:100%;width:" +
                                  (v.ocrPctL ?? "") +
                                  ";background:#1F1A1C;transition:width .07s linear",
                              )}
                            />
                          </div>
                          <span
                            style={css(
                              "font-size:11px;color:#6E6668;white-space:nowrap",
                            )}
                          >
                            {translateUi("A ler o documento…") + " "}
                            {display(v.ocrPctL)}
                          </span>
                        </div>
                      ) : null}
                      {v.ocrFailed ? (
                        <div
                          role="alert"
                          style={css(
                            "display:flex;align-items:center;gap:9px;padding:9px 11px;border-radius:12px;background:#FDECEF;color:#B50F35;font-size:11px;max-width:525px",
                          )}
                        >
                          <span
                            style={css(
                              "font-family:'Material Symbols Rounded';font-size:18px;line-height:1",
                            )}
                          >
                            {translateUi("error")}
                          </span>
                          <span style={css("flex:1;min-width:0")}>
                            {display(v.ocrErr)}
                          </span>
                          <button
                            className="om-b7add82c7b"
                            onClick={v.retryScan}
                            style={css(
                              "border:0;background:transparent;color:#B50F35;cursor:pointer;font-size:11px;font-weight:500;padding:5px 9px;border-radius:999px;transition:all .18s ease",
                            )}
                          >
                            {translateUi("Tentar novamente")}
                          </button>
                        </div>
                      ) : null}
                      {v.ocrDone ? (
                        <div
                          style={css(
                            "display:flex;align-items:center;gap:9px;padding:9px 11px;border-radius:12px;background:#E6F4EC;color:#1E6B43;font-size:11px;max-width:525px",
                          )}
                        >
                          <span
                            style={css(
                              "font-family:'Material Symbols Rounded';font-size:18px;line-height:1;font-variation-settings:'FILL' 1",
                            )}
                          >
                            {translateUi("check_circle")}
                          </span>
                          <span style={css("flex:1;min-width:0")}>
                            <b style={css("font-weight:600")}>
                              {display(v.docName)}
                              {" " + translateUi("lido")}
                            </b>
                            {" · "}
                            {display(v.ocrSummary)}
                          </span>
                          <button
                            className="om-b7add82c7b"
                            onClick={v.redoDoc}
                            style={css(
                              "border:0;background:transparent;color:#1E6B43;cursor:pointer;font-size:11px;font-weight:500;padding:5px 9px;border-radius:999px;transition:all .18s ease",
                            )}
                          >
                            {translateUi("Limpar")}
                          </button>
                        </div>
                      ) : null}
                    </section>
                    <section
                      aria-label={translateUi("Fotografia do estudante")}
                      onDragOver={v.onDragOver}
                      onDrop={v.onPhotoDrop}
                      style={css(
                        "display:flex;align-items:center;gap:14px;flex-wrap:wrap;padding:16px;border:1px solid #EFEAEB;border-radius:21px",
                      )}
                    >
                      <button
                        type="button"
                        onClick={v.camAvailable ? v.openPhotoCam : undefined}
                        title={translateUi("Fotografia do estudante")}
                        data-testid="capture-photo"
                        style={{
                          ...css(
                            "position:relative;width:84px;height:105px;border-radius:42px;flex-shrink:0;cursor:pointer;overflow:hidden;display:grid;place-items:center;background:#F7F5F5 center/cover no-repeat;padding:0;border:2px " +
                              (v.phHas ? "solid #BFE3CD" : "dashed #D6CCCF"),
                          ),
                          backgroundImage: v.phImg,
                        }}
                      >
                        {v.phNone ? (
                          <span
                            aria-hidden="true"
                            style={css(
                              "font-family:'Material Symbols Rounded';font-size:35px;color:#B5ABAE",
                            )}
                          >
                            {translateUi("person")}
                          </span>
                        ) : null}
                      </button>
                      <div style={css("flex:1 1 175px;min-width:0")}>
                        <div
                          style={css(
                            "display:flex;align-items:center;gap:7px;font-size:14px;font-weight:600;letter-spacing:-.01em",
                          )}
                        >
                          <span
                            style={css(
                              "display:grid;place-items:center;width:21px;height:21px;border-radius:50%;font-size:11px;font-weight:600;" +
                                (v.phHas
                                  ? "background:#E6F4EC;color:#1E6B43"
                                  : "background:#FDECEF;color:#B50F35"),
                            )}
                          >
                            2
                          </span>
                          {translateUi("Fotografia do estudante")}
                          <span
                            style={css(
                              "font-size:10px;font-weight:600;padding:3px 7px;border-radius:999px;" +
                                (v.phHas
                                  ? "background:#E6F4EC;color:#1E6B43"
                                  : "background:#F4F0F1;color:#6E6668"),
                            )}
                          >
                            {translateUi(v.photoStatus)}
                          </span>
                        </div>
                        <div
                          style={css(
                            "font-size:11px;color:#6E6668;margin-top:4px;text-wrap:pretty",
                          )}
                        >
                          {v.phHas
                            ? translateUi(
                                "Usada no perfil e no cartão de estudante.",
                              )
                            : translateUi(
                                "Rosto centrado, fundo claro, sem óculos escuros nem chapéu.",
                              )}
                        </div>
                        <div
                          style={css(
                            "display:flex;gap:5px;flex-wrap:wrap;margin-top:11px",
                          )}
                        >
                          {v.camAvailable ? (
                            <button
                              type="button"
                              onClick={v.openPhotoCam}
                              className={
                                v.phHas
                                  ? "om-574ccf92bd om-121e9873ad"
                                  : "om-f2f98c58d1 om-121e9873ad"
                              }
                              style={css(
                                "border-radius:999px;height:32px;padding:0 12px;font-size:11px;font-weight:500;cursor:pointer;display:inline-flex;align-items:center;gap:5px;transition:all .2s cubic-bezier(.2,.8,.2,1);" +
                                  (v.phHas
                                    ? "background:#fff;color:#1F1A1C;border:1px solid #E7E1E2"
                                    : "background:#D9123F;color:#fff;border:0;box-shadow:0 7px 16px -7px rgba(217,18,63,.6)"),
                              )}
                            >
                              <span
                                aria-hidden="true"
                                style={css(
                                  "font-family:'Material Symbols Rounded';font-size:15px;line-height:1",
                                )}
                              >
                                {v.phHas ? "refresh" : "photo_camera_front"}
                              </span>
                              {v.phHas
                                ? translateUi("Repetir")
                                : translateUi("Tirar fotografia")}
                            </button>
                          ) : null}
                          <label
                            className="om-574ccf92bd om-121e9873ad"
                            style={css(
                              "background:#fff;color:#1F1A1C;border:1px solid #E7E1E2;border-radius:999px;height:32px;padding:0 12px;font-size:11px;font-weight:500;cursor:pointer;display:inline-flex;align-items:center;gap:5px",
                            )}
                          >
                            <input
                              type="file"
                              name="student-photo"
                              accept="image/*"
                              capture={v.camAvailable ? undefined : "user"}
                              onChange={v.onPhotoFile}
                              style={css("display:none")}
                            />
                            <span
                              aria-hidden="true"
                              style={css(
                                "font-family:'Material Symbols Rounded';font-size:15px;line-height:1",
                              )}
                            >
                              upload
                            </span>
                            {translateUi("Carregar")}
                          </label>
                          {v.phHas ? (
                            <button
                              className="om-b7add82c7b"
                              onClick={v.clearNewPhoto}
                              title={translateUi("Remover fotografia")}
                              aria-label={translateUi("Remover fotografia")}
                              style={css(
                                "border:0;background:transparent;color:#4A4245;cursor:pointer;width:32px;height:32px;border-radius:50%;display:grid;place-items:center;transition:all .18s ease",
                              )}
                            >
                              <span
                                aria-hidden="true"
                                style={css(
                                  "font-family:'Material Symbols Rounded';font-size:16px;line-height:1",
                                )}
                              >
                                delete
                              </span>
                            </button>
                          ) : null}
                        </div>
                      </div>
                    </section>
                  </div>
                ) : null}
                {v.wz1 ? (
                  <div
                    style={css(
                      "display:flex;flex-direction:column;gap:16px;animation:" +
                        (v.wzAnim ?? "") +
                        " .38s cubic-bezier(.2,.8,.2,1) backwards",
                    )}
                  >
                    {v.dupHas ? (
                      <div
                        role="alert"
                        data-testid="duplicate-student"
                        style={css(
                          "display:flex;gap:11px;align-items:center;flex-wrap:wrap;padding:11px 12px;border-radius:14px;background:#FFF4E3;color:#7A4A00;font-size:11px",
                        )}
                      >
                        <span
                          aria-hidden="true"
                          style={css(
                            "font-family:'Material Symbols Rounded';font-size:18px;line-height:1",
                          )}
                        >
                          person_search
                        </span>
                        <span style={css("flex:1 1 193px;text-wrap:pretty")}>
                          {display(v.dupText)}
                        </span>
                        <button
                          type="button"
                          onClick={v.dupOpen}
                          style={css(
                            "border:0;background:rgba(122,74,0,.08);color:#7A4A00;border-radius:999px;height:28px;padding:0 11px;font-size:11px;font-weight:500;cursor:pointer",
                          )}
                        >
                          {translateUi("Ver perfil")}
                        </button>
                        {v.dupCanEnrol ? (
                          <button
                            type="button"
                            onClick={v.dupEnrol}
                            style={css(
                              "border:0;background:#7A4A00;color:#fff;border-radius:999px;height:28px;padding:0 11px;font-size:11px;font-weight:500;cursor:pointer",
                            )}
                          >
                            {translateUi("Matricular como estudante existente")}
                          </button>
                        ) : null}
                      </div>
                    ) : null}
                    <div>
                      <div
                        style={css(
                          "font-size:18px;font-weight:600;letter-spacing:-.015em",
                        )}
                      >
                        {translateUi("Dados pessoais")}
                      </div>
                      <div
                        style={css(
                          "font-size:12px;color:#6E6668;margin-top:4px;text-wrap:pretty",
                        )}
                      >
                        {translateUi(
                          "Confirme a informação lida do BI. Campos com OCR estão destacados.",
                        )}
                      </div>
                    </div>
                    {v.ocrDone ? (
                      <div
                        style={css(
                          "display:flex;gap:9px;padding:11px 12px;border-radius:14px;background:#E6F4EC;color:#1E6B43;font-size:11px;align-items:center",
                        )}
                      >
                        <span
                          style={css(
                            "font-family:'Material Symbols Rounded';font-size:18px;line-height:1",
                          )}
                        >
                          {translateUi("task_alt")}
                        </span>
                        {display(v.ocrSummary)}
                      </div>
                    ) : null}
                    <div
                      style={css("display:flex;flex-direction:column;gap:12px")}
                    >
                      <div style={css("display:flex;gap:12px;flex-wrap:wrap")}>
                        <label
                          style={css(
                            "display:flex;flex-direction:column;gap:5px;flex:3 1 245px;min-width:0",
                          )}
                        >
                          <span
                            style={css(
                              "font-size:11px;color:#4A4245;display:flex;align-items:center;gap:5px",
                            )}
                          >
                            {display(v.fp.first.label)}
                            {v.fp.first.ocr ? (
                              <span
                                style={css(
                                  "font-size:9px;font-weight:600;padding:1px 5px;border-radius:4px;background:#FFE7B8;color:#7A4A00",
                                )}
                              >
                                {translateUi("OCR")}
                              </span>
                            ) : null}
                          </span>
                          <input
                            maxLength={v.fp.first.max}
                            required
                            className="om-af5a0dda1a om-bc94bb4ee8"
                            value={v.fp.first.value}
                            onChange={v.fp.first.onChange}
                            placeholder={v.fp.first.ph}
                            style={css(
                              "height:40px;border:1px solid " +
                                (v.fp.first.bd ?? "") +
                                ";background:" +
                                (v.fp.first.bg ?? "") +
                                ";border-radius:12px;padding:0 11px;width:100%;font:inherit;transition:all .18s ease",
                            )}
                          />
                        </label>
                        <label
                          style={css(
                            "display:flex;flex-direction:column;gap:5px;flex:2 1 158px;min-width:0",
                          )}
                        >
                          <span
                            style={css(
                              "font-size:11px;color:#4A4245;display:flex;align-items:center;gap:5px",
                            )}
                          >
                            {display(v.fp.last.label)}
                            {v.fp.last.ocr ? (
                              <span
                                style={css(
                                  "font-size:9px;font-weight:600;padding:1px 5px;border-radius:4px;background:#FFE7B8;color:#7A4A00",
                                )}
                              >
                                {translateUi("OCR")}
                              </span>
                            ) : null}
                          </span>
                          <input
                            maxLength={v.fp.last.max}
                            required
                            className="om-af5a0dda1a om-bc94bb4ee8"
                            value={v.fp.last.value}
                            onChange={v.fp.last.onChange}
                            placeholder={v.fp.last.ph}
                            style={css(
                              "height:40px;border:1px solid " +
                                (v.fp.last.bd ?? "") +
                                ";background:" +
                                (v.fp.last.bg ?? "") +
                                ";border-radius:12px;padding:0 11px;width:100%;font:inherit;transition:all .18s ease",
                            )}
                          />
                        </label>
                      </div>
                      <div style={css("display:flex;gap:12px;flex-wrap:wrap")}>
                        <label
                          style={css(
                            "display:flex;flex-direction:column;gap:5px;flex:1 1 140px;min-width:0",
                          )}
                        >
                          <span
                            style={css(
                              "font-size:11px;color:#4A4245;display:flex;align-items:center;gap:5px",
                            )}
                          >
                            {display(v.fp.gender.label)}
                            {v.fp.gender.ocr ? (
                              <span
                                style={css(
                                  "font-size:9px;font-weight:600;padding:1px 5px;border-radius:4px;background:#FFE7B8;color:#7A4A00",
                                )}
                              >
                                {translateUi("OCR")}
                              </span>
                            ) : null}
                          </span>
                          <div style={css("position:relative")}>
                            <select
                              className="om-af5a0dda1a om-bc94bb4ee8"
                              value={v.fp.gender.value}
                              onChange={v.fp.gender.onChange}
                              style={css(
                                "height:40px;border:1px solid " +
                                  (v.fp.gender.bd ?? "") +
                                  ";background:" +
                                  (v.fp.gender.bg ?? "") +
                                  ";border-radius:12px;padding:0 11px;width:100%;font:inherit;transition:all .18s ease;appearance:none;-webkit-appearance:none;padding-right:33px;cursor:pointer",
                              )}
                            >
                              <option value="">
                                {translateUi("Seleccione…")}
                              </option>
                              <option value="Feminino">
                                {translateUi("Feminino")}
                              </option>
                              <option value="Masculino">
                                {translateUi("Masculino")}
                              </option>
                            </select>
                            <span
                              style={css(
                                "position:absolute;right:11px;top:50%;transform:translateY(-50%);pointer-events:none;font-family:'Material Symbols Rounded';font-size:18px;color:#6E6668",
                              )}
                            >
                              {translateUi("expand_more")}
                            </span>
                          </div>
                        </label>
                        <label
                          style={css(
                            "display:flex;flex-direction:column;gap:5px;flex:1 1 149px;min-width:0",
                          )}
                        >
                          <span
                            style={css(
                              "font-size:11px;color:#4A4245;display:flex;align-items:center;gap:5px",
                            )}
                          >
                            {display(v.fp.birth.label)}
                            {v.fp.birth.ocr ? (
                              <span
                                style={css(
                                  "font-size:9px;font-weight:600;padding:1px 5px;border-radius:4px;background:#FFE7B8;color:#7A4A00",
                                )}
                              >
                                {translateUi("OCR")}
                              </span>
                            ) : null}
                          </span>
                          <input
                            className="om-af5a0dda1a om-bc94bb4ee8"
                            type="date"
                            value={v.fp.birth.value}
                            onChange={v.fp.birth.onChange}
                            max="2026-10-01"
                            style={css(
                              "height:40px;border:1px solid " +
                                (v.fp.birth.bd ?? "") +
                                ";background:" +
                                (v.fp.birth.bg ?? "") +
                                ";border-radius:12px;padding:0 11px;width:100%;font:inherit;transition:all .18s ease",
                            )}
                          />
                          {v.ageHas ? (
                            <span
                              style={css(
                                "font-size:11px;color:" + (v.ageFg ?? "") + "",
                              )}
                            >
                              {display(v.ageL)}
                            </span>
                          ) : null}
                        </label>
                        <label
                          style={css(
                            "display:flex;flex-direction:column;gap:5px;flex:1.4 1 193px;min-width:0",
                          )}
                        >
                          <span
                            style={css(
                              "font-size:11px;color:#4A4245;display:flex;align-items:center;gap:5px",
                            )}
                          >
                            {display(v.fp.birthplace.label)}
                            {v.fp.birthplace.ocr ? (
                              <span
                                style={css(
                                  "font-size:9px;font-weight:600;padding:1px 5px;border-radius:4px;background:#FFE7B8;color:#7A4A00",
                                )}
                              >
                                {translateUi("OCR")}
                              </span>
                            ) : null}
                          </span>
                          <div style={css("position:relative")}>
                            <select
                              className="om-af5a0dda1a om-bc94bb4ee8"
                              value={v.fp.birthplace.value}
                              onChange={v.fp.birthplace.onChange}
                              style={css(
                                "height:40px;border:1px solid " +
                                  (v.fp.birthplace.bd ?? "") +
                                  ";background:" +
                                  (v.fp.birthplace.bg ?? "") +
                                  ";border-radius:12px;padding:0 11px;width:100%;font:inherit;transition:all .18s ease;appearance:none;-webkit-appearance:none;padding-right:33px;cursor:pointer",
                              )}
                            >
                              <option value="">
                                {translateUi("Seleccione…")}
                              </option>
                              {(v.natGroups || []).map((g, $index) => {
                                const v133 = {
                                  ...v,
                                  g,
                                  $index,
                                };
                                return (
                                  <optgroup key={$index} label={v133.g.prov}>
                                    {(v133.g.cities || []).map((c, $index) => {
                                      const v134 = {
                                        ...v133,
                                        c,
                                        $index,
                                      };
                                      return (
                                        <option key={$index} value={v134.c.v}>
                                          {display(v134.c.label)}
                                        </option>
                                      );
                                    })}
                                  </optgroup>
                                );
                              })}
                              <option value="Estrangeiro">
                                {translateUi("Estrangeiro")}
                              </option>
                              {v.fp.birthplace.value &&
                              v.fp.birthplace.value !== "Estrangeiro" &&
                              !(v.natGroups || []).some((group) =>
                                group.cities.some(
                                  (city) => city.v === v.fp.birthplace.value,
                                ),
                              ) ? (
                                <option value={v.fp.birthplace.value}>
                                  {display(v.fp.birthplace.value)}
                                </option>
                              ) : null}
                            </select>
                            <span
                              style={css(
                                "position:absolute;right:11px;top:50%;transform:translateY(-50%);pointer-events:none;font-family:'Material Symbols Rounded';font-size:18px;color:#6E6668",
                              )}
                            >
                              {translateUi("expand_more")}
                            </span>
                          </div>
                        </label>
                      </div>
                      <div style={css("display:flex;gap:12px;flex-wrap:wrap")}>
                        <label
                          style={css(
                            "display:flex;flex-direction:column;gap:5px;flex:3 1 210px;min-width:0",
                          )}
                        >
                          <span
                            style={css(
                              "font-size:11px;color:#4A4245;display:flex;align-items:center;gap:5px",
                            )}
                          >
                            {display(v.fp.bi.label)}
                            {v.fp.bi.ocr ? (
                              <span
                                style={css(
                                  "font-size:9px;font-weight:600;padding:1px 5px;border-radius:4px;background:#FFE7B8;color:#7A4A00",
                                )}
                              >
                                {translateUi("OCR")}
                              </span>
                            ) : null}
                          </span>
                          <input
                            maxLength={v.fp.bi.max}
                            className="om-af5a0dda1a om-bc94bb4ee8"
                            value={v.fp.bi.value}
                            onChange={v.fp.bi.onChange}
                            placeholder={v.fp.bi.ph}
                            style={css(
                              "height:40px;border:1px solid " +
                                (v.fp.bi.bd ?? "") +
                                ";background:" +
                                (v.fp.bi.bg ?? "") +
                                ";border-radius:12px;padding:0 11px;width:100%;font:inherit;transition:all .18s ease",
                            )}
                          />
                        </label>
                        <label
                          style={css(
                            "display:flex;flex-direction:column;gap:5px;flex:2 1 149px;min-width:0",
                          )}
                        >
                          <span
                            style={css(
                              "font-size:11px;color:#4A4245;display:flex;align-items:center;gap:5px",
                            )}
                          >
                            {display(v.fp.biValid.label)}
                            {v.fp.biValid.ocr ? (
                              <span
                                style={css(
                                  "font-size:9px;font-weight:600;padding:1px 5px;border-radius:4px;background:#FFE7B8;color:#7A4A00",
                                )}
                              >
                                {translateUi("OCR")}
                              </span>
                            ) : null}
                          </span>
                          <input
                            className="om-af5a0dda1a om-bc94bb4ee8"
                            type="date"
                            value={v.fp.biValid.value}
                            onChange={v.fp.biValid.onChange}
                            style={css(
                              "height:40px;border:1px solid " +
                                (v.fp.biValid.bd ?? "") +
                                ";background:" +
                                (v.fp.biValid.bg ?? "") +
                                ";border-radius:12px;padding:0 11px;width:100%;font:inherit;transition:all .18s ease",
                            )}
                          />
                        </label>
                      </div>
                    </div>
                  </div>
                ) : null}
                {v.wz2 ? (
                  <div
                    style={css(
                      "display:flex;flex-direction:column;gap:16px;animation:" +
                        (v.wzAnim ?? "") +
                        " .38s cubic-bezier(.2,.8,.2,1) backwards",
                    )}
                  >
                    <div>
                      <div
                        style={css(
                          "font-size:18px;font-weight:600;letter-spacing:-.015em",
                        )}
                      >
                        {v.guardShow
                          ? translateUi("Contacto e encarregado")
                          : translateUi("Contacto")}
                      </div>
                      <div
                        style={css(
                          "font-size:12px;color:#6E6668;margin-top:4px;text-wrap:pretty",
                        )}
                      >
                        {translateUi(
                          "Telefone (WhatsApp) e email do estudante.",
                        )}
                      </div>
                    </div>
                    <div
                      style={css(
                        "display:grid;grid-template-columns:repeat(auto-fill,minmax(175px,1fr));gap:12px",
                      )}
                    >
                      {(v.fContact || []).map((f, $index) => {
                        return (
                          <label
                            key={$index}
                            style={css(
                              "display:flex;flex-direction:column;gap:5px",
                            )}
                          >
                            <span style={css("font-size:11px;color:#4A4245")}>
                              {display(f.label)}
                            </span>
                            <span
                              style={css("position:relative;display:block")}
                            >
                              {f.icon ? <ContactIcon kind={f.icon} /> : null}
                              <input
                                type={f.type}
                                maxLength={f.max}
                                className="om-af5a0dda1a om-bc94bb4ee8"
                                value={f.value}
                                onChange={f.onChange}
                                placeholder={f.ph}
                                style={css(
                                  "height:40px;border:1px solid transparent;background:#F7F4F5;border-radius:12px;padding:0 11px " +
                                    (f.icon ? "0 35px" : "0 11px") +
                                    ";width:100%;transition:all .18s ease",
                                )}
                              />
                            </span>
                          </label>
                        );
                      })}
                    </div>
                    <div
                      data-testid="contact-use-note"
                      style={css(
                        "display:flex;gap:8px;align-items:flex-start;padding:10px 12px;border-radius:12px;background:#EEF0F4;color:#4A5160;font-size:11px;line-height:1.45;text-wrap:pretty",
                      )}
                    >
                      <span
                        aria-hidden="true"
                        style={css(
                          "font-family:'Material Symbols Rounded';font-size:16px;line-height:1",
                        )}
                      >
                        info
                      </span>
                      {translateUi(
                        "Estes contactos poderão ser utilizados para o envio de recibos e comunicações do centro.",
                      )}
                    </div>
                    <label
                      style={css("display:flex;flex-direction:column;gap:5px")}
                    >
                      <span style={css("font-size:11px;color:#4A4245")}>
                        {translateUi("Morada")}
                      </span>
                      <textarea
                        maxLength={v.fAddr.max}
                        className="om-af5a0dda1a om-bc94bb4ee8"
                        value={v.fAddr.value}
                        onChange={v.fAddr.onChange}
                        rows={3}
                        placeholder={translateUi(
                          "Bairro, quarteirão, rua, nº da casa e ponto de referência",
                        )}
                        style={css(
                          "border:1px solid transparent;background:#F7F4F5;border-radius:12px;padding:11px;width:100%;resize:vertical;font:inherit;line-height:1.45;transition:all .18s ease",
                        )}
                      />
                    </label>
                    {v.guardShow ? (
                      <div
                        data-testid="guardian-section"
                        style={css(
                          "display:flex;flex-direction:column;gap:11px;padding:14px;border-radius:11px;animation:fadeUp .3s cubic-bezier(.2,.8,.2,1) backwards;background:" +
                            (v.guardBg ?? "") +
                            "",
                        )}
                      >
                        <div
                          style={css(
                            "display:flex;align-items:center;gap:7px;font-weight:600",
                          )}
                        >
                          <span
                            style={css(
                              "font-family:'Material Symbols Rounded';font-size:18px;color:#D9123F",
                            )}
                          >
                            {translateUi("family_restroom")}
                          </span>
                          {translateUi("Encarregado de educação")}
                          <span
                            style={css(
                              "font-size:11px;font-weight:400;color:#6E6668",
                            )}
                          >
                            {display(v.guardNote)}
                          </span>
                        </div>
                        <div
                          style={css(
                            "display:grid;grid-template-columns:repeat(auto-fill,minmax(175px,1fr));gap:12px",
                          )}
                        >
                          {(v.fGuard || []).map((f, $index) => {
                            return (
                              <label
                                key={$index}
                                style={css(
                                  "display:flex;flex-direction:column;gap:5px",
                                )}
                              >
                                <span
                                  style={css("font-size:11px;color:#4A4245")}
                                >
                                  {display(f.label)}
                                </span>
                                <span
                                  style={css("position:relative;display:block")}
                                >
                                  {f.icon ? (
                                    <ContactIcon kind={f.icon} />
                                  ) : null}
                                  <input
                                    type={f.type}
                                    maxLength={f.max}
                                    className="om-af5a0dda1a om-bc94bb4ee8"
                                    value={f.value}
                                    onChange={f.onChange}
                                    placeholder={f.ph}
                                    style={css(
                                      "height:40px;border:1px solid transparent;background:#fff;border-radius:12px;padding:0 11px " +
                                        (f.icon ? "0 35px" : "0 11px") +
                                        ";width:100%;transition:all .18s ease",
                                    )}
                                  />
                                </span>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    ) : null}
                  </div>
                ) : null}
                {v.wz3 ? (
                  <div
                    style={css(
                      "display:flex;flex-direction:column;gap:16px;animation:" +
                        (v.wzAnim ?? "") +
                        " .38s cubic-bezier(.2,.8,.2,1) backwards",
                    )}
                  >
                    <div>
                      <div
                        style={css(
                          "font-size:18px;font-weight:600;letter-spacing:-.015em",
                        )}
                      >
                        {translateUi("Inscrição numa turma")}
                      </div>
                      <div
                        style={css(
                          "font-size:12px;color:#6E6668;margin-top:4px;text-wrap:pretty",
                        )}
                      >
                        {v.wzExisting
                          ? translateUi(
                              "Opcional — o estudante mantém as turmas actuais. Seleccione uma turma para o inscrever também nela.",
                            )
                          : translateUi(
                              "Opcional — pode inscrever o estudante mais tarde a partir do perfil.",
                            )}
                      </div>
                    </div>
                    {v.wzYearNote ? (
                      <div
                        style={css(
                          "display:flex;gap:9px;align-items:flex-start;padding:11px 12px;border-radius:14px;background:#EEF0F4;color:#4A5160;font-size:11px;text-wrap:pretty",
                        )}
                      >
                        <span
                          aria-hidden="true"
                          style={css(
                            "font-family:'Material Symbols Rounded';font-size:16px;line-height:1",
                          )}
                        >
                          info
                        </span>
                        {translateUi(v.wzYearNote)}
                      </div>
                    ) : null}
                    {v.newTurmasEmpty ? (
                      <div
                        style={css(
                          "padding:18px;border-radius:16px;background:#FBF9F9;color:#6E6668;font-size:11px;text-align:center",
                        )}
                      >
                        {translateUi(v.newTurmasEmptyL)}
                      </div>
                    ) : null}
                    <div
                      style={css(
                        "display:grid;grid-template-columns:repeat(auto-fill,minmax(193px,1fr));gap:9px",
                      )}
                    >
                      {(v.newTurmas || []).map((t) => (
                        <ClassOptionCard key={t.id} t={t} />
                      ))}
                    </div>
                  </div>
                ) : null}
                {v.wz4 ? (
                  <div
                    style={css(
                      "display:flex;flex-direction:column;gap:16px;animation:" +
                        (v.wzAnim ?? "") +
                        " .38s cubic-bezier(.2,.8,.2,1) backwards",
                    )}
                  >
                    <div>
                      <div
                        style={css(
                          "font-size:18px;font-weight:600;letter-spacing:-.015em",
                        )}
                      >
                        {translateUi("Revisão e pagamento")}
                      </div>
                      <div
                        style={css(
                          "font-size:12px;color:#6E6668;margin-top:4px;text-wrap:pretty",
                        )}
                      >
                        {translateUi(
                          "Verifique os dados antes de confirmar. O recibo é emitido automaticamente.",
                        )}
                      </div>
                    </div>
                    <div
                      data-testid="wizard-payment-summary"
                      style={css(
                        "display:flex;flex-direction:column;gap:7px;padding:14px;border:1.5px solid #F4A3B5;background:#FFF8F9;border-radius:18px;font-size:12px",
                      )}
                    >
                      <div
                        style={css(
                          "display:flex;justify-content:space-between",
                        )}
                      >
                        <span style={css("color:#6E6668")}>
                          {translateUi(v.newFeeLabel)}
                        </span>
                        <span>{display(v.newFeeDue)}</span>
                      </div>
                      {v.newHasTuition ? (
                        <div
                          style={css(
                            "display:flex;justify-content:space-between",
                          )}
                        >
                          <span style={css("color:#6E6668")}>
                            {translateUi("1ª propina mensal")}
                          </span>
                          <span>{display(v.newFirstFee)}</span>
                        </div>
                      ) : null}
                      {v.newHasDiscount ? (
                        <div
                          style={css(
                            "display:flex;justify-content:space-between;color:#1E6B43",
                          )}
                        >
                          <span>{translateUi("Desconto")}</span>
                          <span>{display(v.newDiscountL)}</span>
                        </div>
                      ) : null}
                      <div
                        style={css(
                          "display:flex;justify-content:space-between;padding-top:7px;border-top:1px solid #F4F0F1;font-weight:600;font-size:14px",
                        )}
                      >
                        <span>{translateUi("Total a pagar hoje")}</span>
                        <span>{display(v.newTotal)}</span>
                      </div>
                    </div>
                    <div
                      style={css("display:flex;flex-direction:column;gap:9px")}
                    >
                      {(v.wzReview || []).map((g, $index) => {
                        const v138 = {
                          ...v,
                          g,
                          $index,
                        };
                        return (
                          <div
                            key={$index}
                            style={css(
                              "border:1px solid #EFEAEB;border-radius:18px;padding:5px 14px",
                            )}
                          >
                            <div
                              style={css(
                                "display:flex;justify-content:space-between;align-items:center;padding:9px 0 4px",
                              )}
                            >
                              <span
                                style={css(
                                  "font-size:11px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:#B50F35",
                                )}
                              >
                                {display(v138.g.title)}
                              </span>
                              <button
                                className="om-17278d0c8b"
                                onClick={v138.g.onEdit}
                                style={css(
                                  "border:0;background:transparent;color:#B50F35;cursor:pointer;font-size:11px;font-weight:500;padding:4px 7px;border-radius:999px;transition:all .18s ease",
                                )}
                              >
                                {translateUi("Editar")}
                              </button>
                            </div>
                            {(v138.g.rows || []).map((r, $index) => {
                              const v139 = {
                                ...v138,
                                r,
                                $index,
                              };
                              return (
                                <div
                                  key={$index}
                                  style={css(
                                    "display:flex;gap:14px;padding:7px 0;border-top:1px solid #F6F2F3;font-size:12px",
                                  )}
                                >
                                  <span
                                    style={css(
                                      "width:131px;flex-shrink:0;color:#6E6668",
                                    )}
                                  >
                                    {display(v139.r.k)}
                                  </span>
                                  <span
                                    style={css(
                                      "flex:1;min-width:0;overflow-wrap:anywhere;color:" +
                                        (v139.r.fg ?? "") +
                                        "",
                                    )}
                                  >
                                    {display(v139.r.v)}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        );
                      })}
                    </div>
                    {v.newFeeKept ? null : (
                      <DiscountEditor d={v.newDisc}>
                        {v.newDiscScopesShow ? (
                          <div
                            className="disc-kind"
                            role="group"
                            aria-label={translateUi("Aplicar o desconto a")}
                          >
                            {(v.newDiscScopes || []).map((scope) => (
                              <button
                                key={scope.id}
                                type="button"
                                aria-pressed={scope.on}
                                className={
                                  scope.on
                                    ? "disc-chip disc-chip-on"
                                    : "disc-chip"
                                }
                                onClick={scope.pick}
                              >
                                {translateUi(scope.label)}
                              </button>
                            ))}
                          </div>
                        ) : null}
                      </DiscountEditor>
                    )}
                    <ReceiptDeliveryNote text={v.receiptDeliveryNote} />
                  </div>
                ) : null}
              </div>
              <WizardPaymentBar v={v} />
              <div
                style={css(
                  "display:flex;align-items:center;gap:9px;padding:12px 21px;border-top:1px solid #F1ECED;flex-shrink:0;background:#fff",
                )}
              >
                <button
                  className="om-68465076a1 om-121e9873ad"
                  onClick={v.wzBack}
                  style={css(
                    "background:#fff;color:#1F1A1C;border:1px solid #E7E1E2;border-radius:999px;height:40px;padding:0 18px;font-weight:500;cursor:pointer;display:inline-flex;align-items:center;gap:5px;transition:all .2s cubic-bezier(.2,.8,.2,1)",
                  )}
                >
                  <span
                    style={css(
                      "font-family:'Material Symbols Rounded';font-size:16px;line-height:1",
                    )}
                  >
                    {display(v.wzBackIcon)}
                  </span>
                  {display(v.wzBackLabel)}
                </button>
                <span
                  style={css(
                    "flex:1;text-align:center;font-size:11px;color:#8A8083",
                  )}
                >
                  {display(v.wzCounter)}
                </span>
                <button
                  className="om-2b6c6464b2 om-121e9873ad"
                  onClick={v.wzNext}
                  style={css(
                    "background:#D9123F;color:#fff;border:0;border-radius:999px;height:40px;padding:0 19px;font-weight:500;cursor:pointer;display:inline-flex;align-items:center;gap:5px;box-shadow:0 7px 16px -7px rgba(217,18,63,.65);transition:all .2s cubic-bezier(.2,.8,.2,1)",
                  )}
                >
                  {display(v.wzNextLabel)}
                  <span
                    style={css(
                      "font-family:'Material Symbols Rounded';font-size:16px;line-height:1",
                    )}
                  >
                    {display(v.wzNextIcon)}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </>
      ) : null}
      {v.camOpen ? (
        <CameraCapture
          key={v.camTarget}
          title={v.camTitle}
          photo={v.camPhoto}
          onFile={v.onCamFile}
          onClose={v.closeCam}
        />
      ) : null}
    </>
  );
}
