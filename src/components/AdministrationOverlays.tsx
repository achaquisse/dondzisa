import { useTranslation } from "react-i18next";
import { RemoveUserDialog } from "./RemoveUserDialog.tsx";
import { css } from "../style.ts";
import { display } from "./render.ts";
import { StudentPhoto } from "./StudentPhoto.tsx";
import { LIMITS, INPUT_RULES as IR } from "../data/inputRules.ts";
export function AdministrationOverlays({ v }) {
  const { t: translateUi } = useTranslation();
  return (
    <>
      {v.ivOpen ? (
        <>
          <div
            onClick={v.closeInv}
            style={css(
              "position:fixed;inset:0;z-index:76;background:rgba(31,26,28,.32);backdrop-filter:blur(5px);animation:fade .2s ease backwards",
            )}
          />
          <div
            className="sheet-layer"
            style={css(
              "position:fixed;inset:0;z-index:77;display:grid;place-items:center;padding:14px;pointer-events:none",
            )}
          >
            <div
              style={css(
                "pointer-events:auto;width:100%;max-width:525px;max-height:calc(100vh - 28px);overflow-y:auto;background:#fff;border-radius:26px;padding:21px;display:flex;flex-direction:column;gap:14px;box-shadow:0 35px 79px -26px rgba(31,26,28,.45);animation:pop .32s cubic-bezier(.2,.8,.2,1) backwards",
              )}
            >
              <div
                style={css(
                  "display:flex;justify-content:space-between;align-items:center;gap:11px",
                )}
              >
                <div>
                  <div
                    style={css(
                      "font-size:18px;font-weight:600;letter-spacing:-.01em",
                    )}
                  >
                    {translateUi("Adicionar pessoas")}
                  </div>
                  <div style={css("font-size:11px;color:#7A7174")}>
                    {translateUi(
                      "Defina o papel e os centros a que terá acesso",
                    )}
                  </div>
                </div>
                <button
                  className="om-d8532bcb09"
                  onClick={v.closeInv}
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
              {v.iv.isInvite ? (
                <>
                  <label
                    style={css("display:flex;flex-direction:column;gap:5px")}
                  >
                    <span style={css("font-size:11px;color:#4A4245")}>
                      {translateUi("Emails · separe vários por vírgula")}
                    </span>
                    <input
                      maxLength={2000}
                      autoComplete="off"
                      className="om-af5a0dda1a om-bc94bb4ee8"
                      value={v.iv.email}
                      onChange={v.onIvEmail}
                      placeholder={translateUi(
                        "nome@exemplo.com, outro@exemplo.com",
                      )}
                      style={css(
                        "height:40px;border:1px solid transparent;background:#F5F2F3;border-radius:12px;padding:0 12px;width:100%;font:inherit;transition:all .18s ease",
                      )}
                    />
                  </label>
                  <label
                    style={css("display:flex;flex-direction:column;gap:5px")}
                  >
                    <span style={css("font-size:11px;color:#4A4245")}>
                      {translateUi("Nome (opcional)")}
                    </span>
                    <input
                      maxLength={LIMITS.invitationName}
                      className="om-af5a0dda1a om-bc94bb4ee8"
                      value={v.iv.name}
                      onChange={v.onIvName}
                      style={css(
                        "height:40px;border:1px solid transparent;background:#F5F2F3;border-radius:12px;padding:0 12px;width:100%;font:inherit;transition:all .18s ease",
                      )}
                    />
                  </label>
                </>
              ) : null}
              {v.iv.hasErr ? (
                <div
                  style={css(
                    "display:flex;gap:7px;align-items:center;font-size:11px;color:#B50F35",
                  )}
                >
                  <span
                    style={css(
                      "font-family:'Material Symbols Rounded';font-size:16px",
                    )}
                  >
                    {translateUi("error")}
                  </span>
                  {display(v.iv.err)}
                </div>
              ) : null}
              <label style={css("display:flex;flex-direction:column;gap:5px")}>
                <span style={css("font-size:11px;color:#4A4245")}>
                  {translateUi("Papel")}
                </span>
                <div style={css("position:relative")}>
                  <select
                    className="om-af5a0dda1a om-bc94bb4ee8"
                    value={v.iv.role}
                    onChange={v.onIvRole}
                    style={css(
                      "height:40px;border:1px solid transparent;background:#F5F2F3;border-radius:12px;padding:0 32px 0 12px;appearance:none;-webkit-appearance:none;cursor:pointer;width:100%;font:inherit;transition:all .18s ease",
                    )}
                  >
                    {(v.inviteRoleOpts || []).map((o, $index) => {
                      return (
                        <option key={$index} value={o.id}>
                          {display(o.name)}
                        </option>
                      );
                    })}
                  </select>
                  <span
                    style={css(
                      "position:absolute;right:9px;top:50%;transform:translateY(-50%);pointer-events:none;font-family:'Material Symbols Rounded';font-size:16px;color:#6E6668",
                    )}
                  >
                    {translateUi("expand_more")}
                  </span>
                </div>
                <span style={css("font-size:11px;color:#6E6668")}>
                  {display(v.iv.roleDesc)}
                </span>
              </label>
              <div style={css("display:flex;flex-direction:column;gap:7px")}>
                <span style={css("font-size:11px;color:#4A4245")}>
                  {translateUi("Centros")}
                </span>
                <div style={css("display:flex;gap:5px;flex-wrap:wrap")}>
                  {(v.ivCens || []).map((c, $index) => {
                    return (
                      <button
                        key={$index}
                        onClick={c.onClick}
                        style={css(
                          "border:1px solid " +
                            (c.bd ?? "") +
                            ";background:" +
                            (c.bg ?? "") +
                            ";color:" +
                            (c.fg ?? "") +
                            ";border-radius:999px;height:33px;padding:0 12px;cursor:pointer;font-weight:500;font-size:11px",
                        )}
                      >
                        {display(c.label)}
                      </button>
                    );
                  })}
                </div>
              </div>
              {v.iv.isProf ? (
                <div style={css("display:flex;flex-direction:column;gap:7px")}>
                  <span style={css("font-size:11px;color:#4A4245")}>
                    {translateUi("Turmas a atribuir (opcional)")}
                  </span>
                  {v.iv.manyEmails ? (
                    <span style={css("font-size:11px;color:#6E6668")}>
                      {translateUi(
                        "Para atribuir turmas, convide uma pessoa de cada vez.",
                      )}
                    </span>
                  ) : null}
                  <div
                    style={css(
                      "display:grid;grid-template-columns:repeat(auto-fill,minmax(193px,1fr));gap:5px;max-height:175px;overflow-y:auto",
                    )}
                  >
                    {(v.ivTurmas || []).map((t, $index) => {
                      return (
                        <button
                          key={$index}
                          onClick={t.onClick}
                          style={css(
                            "border:1px solid " +
                              (t.bd ?? "") +
                              ";background:" +
                              (t.bg ?? "") +
                              ";border-radius:11px;padding:7px 11px;cursor:pointer;text-align:left;font:inherit",
                          )}
                        >
                          <div
                            style={css(
                              "font-size:11px;font-weight:500;color:" +
                                (t.fg ?? "") +
                                "",
                            )}
                          >
                            {display(t.label)}
                          </div>
                          <div style={css("font-size:10px;color:#6E6668")}>
                            {display(t.sub)}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : null}
              <div style={css("display:flex;justify-content:flex-end;gap:7px")}>
                <button
                  className="om-68465076a1 om-121e9873ad"
                  onClick={v.closeInv}
                  style={css(
                    "background:#fff;color:#1F1A1C;border:1px solid #E7E1E2;border-radius:999px;font-weight:500;padding:11px 18px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:5px;transition:all .2s cubic-bezier(.2,.8,.2,1)",
                  )}
                >
                  {translateUi("Cancelar")}
                </button>
                <button
                  className="om-f2f98c58d1 om-121e9873ad"
                  onClick={v.saveInv}
                  style={css(
                    "background:#D9123F;color:#fff;border:0;border-radius:999px;font-weight:500;padding:11px 18px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:5px;box-shadow:0 7px 16px -7px rgba(217,18,63,.65);transition:all .2s cubic-bezier(.2,.8,.2,1)",
                  )}
                >
                  {display(v.iv.cta)}
                </button>
              </div>
            </div>
          </div>
        </>
      ) : null}
      {v.udOpen ? (
        <>
          <div
            onClick={v.closeUd}
            style={css(
              "position:fixed;inset:0;z-index:76;background:rgba(31,26,28,.32);backdrop-filter:blur(5px);animation:fade .2s ease backwards",
            )}
          />
          <div
            className="sheet-layer"
            style={css(
              "position:fixed;inset:0;z-index:77;display:grid;place-items:center;padding:14px;pointer-events:none",
            )}
          >
            <div
              style={css(
                "pointer-events:auto;width:100%;max-width:490px;max-height:calc(100vh - 28px);overflow-y:auto;background:#fff;border-radius:26px;padding:21px;display:flex;flex-direction:column;gap:14px;box-shadow:0 35px 79px -26px rgba(31,26,28,.45);animation:pop .32s cubic-bezier(.2,.8,.2,1) backwards",
              )}
            >
              <div style={css("display:flex;gap:12px;align-items:center")}>
                <div
                  style={css(
                    "width:46px;height:46px;border-radius:50%;background:" +
                      (v.ud.avBg ?? "") +
                      ";color:" +
                      (v.ud.avFg ?? "") +
                      ";display:grid;place-items:center;font-size:11px;font-weight:600;flex-shrink:0;position:relative;overflow:hidden",
                  )}
                >
                  {display(v.ud.ini)}
                  {v.ud.photo ? (
                    <img
                      key={v.ud.photo}
                      src={v.ud.photo}
                      alt=""
                      referrerPolicy="no-referrer"
                      onError={(event) =>
                        (event.currentTarget.style.display = "none")
                      }
                      style={css(
                        "position:absolute;inset:0;width:100%;height:100%;object-fit:cover",
                      )}
                    />
                  ) : null}
                </div>
                <div style={css("flex:1;min-width:0")}>
                  <div
                    style={css(
                      "font-size:18px;font-weight:600;letter-spacing:-.01em",
                    )}
                  >
                    {display(v.ud.name)}
                  </div>
                  <div style={css("font-size:11px;color:#6E6668")}>
                    {display(v.ud.email)}
                    {" " + translateUi("·") + " "}
                    {display(v.ud.phone)}
                  </div>
                </div>
                <button
                  className="om-d8532bcb09"
                  onClick={v.closeUd}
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
                  "display:flex;gap:7px;flex-wrap:wrap;align-items:center",
                )}
              >
                <span
                  style={css(
                    "font-size:11px;font-weight:500;padding:3px 8px;border-radius:87px;background:" +
                      (v.ud.stBg ?? "") +
                      ";color:" +
                      (v.ud.stFg ?? "") +
                      ";white-space:nowrap",
                  )}
                >
                  {display(v.ud.stL)}
                </span>
                {v.ud.last ? (
                  <span style={css("font-size:11px;color:#6E6668")}>
                    {translateUi("Último login:") + " "}
                    {display(v.ud.last)}
                  </span>
                ) : null}
                <div style={css("flex:1")} />
                <button
                  className="om-17278d0c8b"
                  onClick={v.ud.onProfile}
                  style={css(
                    "border:0;background:transparent;color:#B50F35;font-weight:500;cursor:pointer;font-size:11px;padding:5px 9px;border-radius:999px;display:inline-flex;align-items:center;gap:4px",
                  )}
                >
                  <span
                    style={css(
                      "font-family:'Material Symbols Rounded';font-size:15px",
                    )}
                  >
                    {translateUi("account_circle")}
                  </span>
                  {translateUi("Ver perfil completo")}
                </button>
              </div>
              <div style={css("display:flex;flex-direction:column;gap:7px")}>
                <div style={css("font-weight:600")}>
                  {translateUi("Acesso por centro")}
                </div>
                {(v.ud.cens || []).map((c, $index) => {
                  const v159 = {
                    ...v,
                    c,
                    $index,
                  };
                  return (
                    <div
                      key={$index}
                      data-testid="user-centre"
                      data-centre={v159.c.slug}
                      style={css(
                        "display:flex;align-items:center;gap:11px;padding:7px 11px;border:1px solid #F1ECED;border-radius:12px;flex-wrap:wrap",
                      )}
                    >
                      <div style={css("flex:1;min-width:140px")}>
                        <div style={css("font-weight:500;font-size:12px")}>
                          {display(v159.c.name)}
                        </div>
                        <div
                          style={css(
                            "font-size:10px;color:#8A8083;font-family:ui-monospace,Menlo,Consolas,monospace",
                          )}
                        >
                          {display(v159.c.slug)}
                        </div>
                      </div>
                      {v159.c.locked ? (
                        <span
                          style={css(
                            "font-size:11px;font-weight:500;padding:7px 12px;border-radius:999px;background:#F4F0F1;color:#3D3638",
                          )}
                        >
                          {display(v159.c.valLabel)}
                        </span>
                      ) : (
                        <div style={css("position:relative")}>
                          <select
                            value={v159.c.val}
                            onChange={v159.c.onChange}
                            style={css(
                              "appearance:none;-webkit-appearance:none;height:35px;border:1px solid #E3DCDE;background:#fff;border-radius:999px;padding:0 30px 0 12px;cursor:pointer;font:inherit;font-size:11px;max-width:210px",
                            )}
                          >
                            <option value="">
                              {translateUi("Sem acesso")}
                            </option>
                            {(v159.ud.roleOpts || []).map((o, $index) => {
                              const v160 = {
                                ...v159,
                                o,
                                $index,
                              };
                              return (
                                <option key={$index} value={v160.o.id}>
                                  {display(v160.o.name)}
                                </option>
                              );
                            })}
                          </select>
                          <span
                            style={css(
                              "position:absolute;right:9px;top:50%;transform:translateY(-50%);pointer-events:none;font-family:'Material Symbols Rounded';font-size:16px;color:#6E6668",
                            )}
                          >
                            {translateUi("expand_more")}
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })}
                {v.ud.cens?.length ? null : (
                  <div style={css("font-size:12px;color:#6E6668")}>
                    {translateUi("Sem acesso a nenhum centro.")}
                  </div>
                )}
              </div>
              {v.ud.isProfLike ? (
                <div style={css("display:flex;flex-direction:column;gap:7px")}>
                  <div
                    style={css(
                      "display:flex;align-items:center;justify-content:space-between",
                    )}
                  >
                    <div style={css("font-weight:600")}>
                      {translateUi("Turmas atribuídas")}
                    </div>
                    <button
                      className="om-17278d0c8b"
                      onClick={v.ud.onTurmas}
                      style={css(
                        "border:0;background:transparent;color:#B50F35;font-weight:500;cursor:pointer;font-size:11px;padding:5px 9px;border-radius:999px",
                      )}
                    >
                      {translateUi("Gerir turmas")}
                    </button>
                  </div>
                  <div style={css("display:flex;gap:5px;flex-wrap:wrap")}>
                    {(v.ud.turmas || []).map((t, $index) => {
                      return (
                        <span
                          key={$index}
                          style={css(
                            "font-size:11px;padding:4px 9px;border-radius:7px;background:#F4F0F1",
                          )}
                        >
                          {display(t.label)}
                        </span>
                      );
                    })}
                  </div>
                </div>
              ) : null}
              <div style={css("display:flex;flex-direction:column;gap:2px")}>
                <div style={css("font-weight:600;margin-bottom:5px")}>
                  {translateUi("Segurança")}
                </div>
                <div
                  style={css(
                    "display:flex;justify-content:space-between;font-size:12px;padding:7px 0;border-bottom:1px solid #F4F0F1",
                  )}
                >
                  <span style={css("color:#6E6668")}>
                    {translateUi("Verificação em dois passos")}
                  </span>
                  <span
                    style={css(
                      "font-weight:500;color:" + (v.ud.mfaFg ?? "") + "",
                    )}
                  >
                    {display(v.ud.mfaL)}
                  </span>
                </div>
              </div>
              {v.ud.notSelf ? (
                <div
                  style={css(
                    "display:flex;gap:7px;flex-wrap:wrap;justify-content:flex-end;padding-top:11px;border-top:1px solid #F1ECED",
                  )}
                >
                  <button
                    className="om-17278d0c8b"
                    onClick={v.ud.onRemove}
                    disabled={!v.ud.canRemove}
                    title={
                      v.ud.canRemove
                        ? ""
                        : translateUi(
                            "Este utilizador não tem acesso a este centro.",
                          )
                    }
                    style={css(
                      "background:#fff;color:#B50F35;border:1px solid #F4C6D1;border-radius:999px;padding:9px 14px;font-weight:500;cursor:pointer;display:inline-flex;align-items:center;gap:5px",
                    )}
                  >
                    <span
                      style={css(
                        "font-family:'Material Symbols Rounded';font-size:16px",
                      )}
                    >
                      {translateUi("person_remove")}
                    </span>
                    {translateUi("Remover deste centro")}
                  </button>
                  <button
                    className="om-68465076a1 om-121e9873ad"
                    onClick={v.ud.onSusp}
                    style={css(
                      "background:#fff;color:#1F1A1C;border:1px solid #E7E1E2;border-radius:999px;font-weight:500;padding:9px 14px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:5px;transition:all .2s cubic-bezier(.2,.8,.2,1)",
                    )}
                  >
                    <span
                      style={css(
                        "font-family:'Material Symbols Rounded';font-size:16px",
                      )}
                    >
                      {display(v.ud.suspIcon)}
                    </span>
                    {display(v.ud.suspL)}
                  </button>
                </div>
              ) : null}
              {v.ud.self ? (
                <div
                  style={css(
                    "font-size:11px;color:#6E6668;padding-top:11px;border-top:1px solid #F1ECED",
                  )}
                >
                  {translateUi(
                    "Este é o seu utilizador · não pode suspender nem remover o próprio acesso.",
                  )}
                </div>
              ) : null}
            </div>
          </div>
        </>
      ) : null}
      {v.taOpen ? (
        <>
          <div
            onClick={v.closeTa}
            style={css(
              "position:fixed;inset:0;z-index:78;background:rgba(31,26,28,.32);backdrop-filter:blur(5px);animation:fade .2s ease backwards",
            )}
          />
          <div
            className="sheet-layer"
            style={css(
              "position:fixed;inset:0;z-index:79;display:grid;place-items:center;padding:14px;pointer-events:none",
            )}
          >
            <div
              style={css(
                "pointer-events:auto;width:100%;max-width:490px;max-height:calc(100vh - 28px);overflow-y:auto;background:#fff;border-radius:26px;padding:21px;display:flex;flex-direction:column;gap:14px;box-shadow:0 35px 79px -26px rgba(31,26,28,.45);animation:pop .32s cubic-bezier(.2,.8,.2,1) backwards",
              )}
            >
              <div
                style={css(
                  "display:flex;justify-content:space-between;align-items:center;gap:11px",
                )}
              >
                <div>
                  <div
                    style={css(
                      "font-size:18px;font-weight:600;letter-spacing:-.01em",
                    )}
                  >
                    {translateUi("Turmas de") + " "}
                    {display(v.taName)}
                  </div>
                  <div style={css("font-size:11px;color:#7A7174")}>
                    {display(v.taN)}
                    {" " +
                      translateUi(
                        "· turmas de outro professor serão reatribuídas",
                      )}
                  </div>
                </div>
                <button
                  className="om-d8532bcb09"
                  onClick={v.closeTa}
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
              <div style={css("display:flex;flex-direction:column;gap:5px")}>
                {(v.taRows || []).map((t, $index) => {
                  return (
                    <button
                      key={$index}
                      onClick={t.onClick}
                      style={css(
                        "display:flex;align-items:center;gap:11px;padding:9px 11px;border:1.5px solid " +
                          (t.bd ?? "") +
                          ";background:" +
                          (t.bg ?? "") +
                          ";border-radius:12px;cursor:pointer;text-align:left;font:inherit;color:inherit;transition:all .15s ease",
                      )}
                    >
                      <span
                        style={css(
                          "font-family:'Material Symbols Rounded';font-size:19px;color:" +
                            (t.ckFg ?? "") +
                            "",
                        )}
                      >
                        {display(t.ck)}
                      </span>
                      <div style={css("flex:1;min-width:0")}>
                        <div style={css("font-weight:500")}>
                          {display(t.label)}
                        </div>
                        <div style={css("font-size:11px;color:#6E6668")}>
                          {display(t.sub)}
                        </div>
                      </div>
                      <span
                        style={css(
                          "font-size:11px;color:#6E6668;text-align:right",
                        )}
                      >
                        {display(t.cur)}
                      </span>
                      {t.warn ? (
                        <span
                          title={translateUi("Será reatribuída")}
                          style={css(
                            "font-family:'Material Symbols Rounded';font-size:16px;color:#8A4B00",
                          )}
                        >
                          {translateUi("swap_horiz")}
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
              <div style={css("display:flex;justify-content:flex-end;gap:7px")}>
                <button
                  className="om-68465076a1 om-121e9873ad"
                  onClick={v.closeTa}
                  style={css(
                    "background:#fff;color:#1F1A1C;border:1px solid #E7E1E2;border-radius:999px;font-weight:500;padding:11px 18px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:5px;transition:all .2s cubic-bezier(.2,.8,.2,1)",
                  )}
                >
                  {translateUi("Cancelar")}
                </button>
                <button
                  className="om-f2f98c58d1 om-121e9873ad"
                  onClick={v.saveTa}
                  style={css(
                    "background:#D9123F;color:#fff;border:0;border-radius:999px;font-weight:500;padding:11px 18px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:5px;box-shadow:0 7px 16px -7px rgba(217,18,63,.65);transition:all .2s cubic-bezier(.2,.8,.2,1)",
                  )}
                >
                  {translateUi("Guardar")}
                </button>
              </div>
            </div>
          </div>
        </>
      ) : null}
      {v.catalogOpen ? (
        <>
          <div
            onClick={v.closeCatalog}
            style={css(
              "position:fixed;inset:0;z-index:76;background:rgba(31,26,28,.32);backdrop-filter:blur(5px)",
            )}
          />
          <div
            className="sheet-layer"
            style={css(
              "position:fixed;inset:0;z-index:77;display:grid;place-items:center;padding:14px;pointer-events:none",
            )}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label={translateUi(
                v.catalogEditing
                  ? v.catalogIsCourse
                    ? "Editar curso"
                    : "Editar sala"
                  : v.catalogIsCourse
                    ? "Registar curso"
                    : "Registar sala",
              )}
              style={css(
                "pointer-events:auto;width:100%;max-width:455px;max-height:calc(100vh - 28px);overflow-y:auto;background:#fff;border-radius:26px;padding:21px;display:flex;flex-direction:column;gap:14px;box-shadow:0 35px 79px -26px rgba(31,26,28,.45)",
              )}
            >
              <div
                style={css(
                  "display:flex;justify-content:space-between;align-items:center;gap:11px",
                )}
              >
                <div>
                  <div style={css("font-size:18px;font-weight:600")}>
                    {translateUi(
                      v.catalogEditing
                        ? v.catalogIsCourse
                          ? "Editar curso"
                          : "Editar sala"
                        : v.catalogIsCourse
                          ? "Registar curso"
                          : "Registar sala",
                    )}
                  </div>
                  <div style={css("font-size:11px;color:#6E6668")}>
                    {display(v.catalogCentre)}
                  </div>
                </div>
                <button
                  onClick={v.closeCatalog}
                  aria-label={translateUi("Fechar")}
                  style={css(
                    "border:0;background:#F4F0F1;border-radius:50%;width:35px;height:35px;cursor:pointer;font-size:19px",
                  )}
                >
                  ×
                </button>
              </div>
              <label
                style={css(
                  "display:flex;flex-direction:column;gap:5px;font-size:11px",
                )}
              >
                {translateUi("Nome")}
                <input
                  autoFocus
                  required
                  maxLength={
                    v.catalogIsCourse ? LIMITS.courseName : LIMITS.roomName
                  }
                  value={v.catalogForm.name}
                  onChange={v.onCatalogField("name")}
                  style={css(
                    "height:40px;border:1px solid #E3DCDE;background:#F5F2F3;border-radius:12px;padding:0 12px;font:inherit",
                  )}
                />
              </label>
              {!v.catalogIsCourse ? (
                <label
                  style={css(
                    "display:flex;flex-direction:column;gap:5px;font-size:11px",
                  )}
                >
                  {translateUi("Capacidade")}
                  <input
                    required
                    type="number"
                    min={IR.roomCapacity.minimum}
                    max={IR.roomCapacity.maximum}
                    step={1}
                    value={v.catalogForm.capacity || ""}
                    onChange={v.onCatalogField("capacity")}
                    style={css(
                      "height:40px;border:1px solid #E3DCDE;background:#F5F2F3;border-radius:12px;padding:0 12px;font:inherit",
                    )}
                  />
                </label>
              ) : null}
              {v.catalogIsCourse ? (
                <div
                  style={css(
                    "display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:11px",
                  )}
                >
                  {[
                    {
                      field: "price",
                      label: "Mensalidade (MZN)",
                      min: IR.coursePrice.minimum,
                      max: IR.coursePrice.maximum,
                      step: 1,
                      required: true,
                    },
                    {
                      field: "months",
                      label: "Duração recomendada (meses)",
                      min: IR.courseMonths.minimum,
                      max: IR.courseMonths.maximum,
                      step: 1,
                      required: false,
                      placeholder: "Opcional",
                    },
                  ].map((field) => (
                    <label
                      key={field.field}
                      style={css(
                        "display:flex;flex-direction:column;gap:5px;font-size:11px",
                      )}
                    >
                      {translateUi(field.label)}
                      <input
                        required={field.required}
                        type="number"
                        inputMode="numeric"
                        min={field.min}
                        max={field.max}
                        step={field.step}
                        placeholder={
                          field.placeholder
                            ? translateUi(field.placeholder)
                            : undefined
                        }
                        data-testid={"course-" + field.field}
                        value={v.catalogForm[field.field] || ""}
                        onChange={v.onCatalogField(field.field)}
                        style={css(
                          "height:40px;border:1px solid #E3DCDE;background:#F5F2F3;border-radius:12px;padding:0 12px;font:inherit",
                        )}
                      />
                    </label>
                  ))}
                  <div
                    style={css(
                      "grid-column:1/-1;font-size:11px;color:#6E6668;text-wrap:pretty",
                    )}
                  >
                    {translateUi(
                      "Cada inscrição numa turma deste curso gera uma mensalidade por mês do período da turma. A duração recomendada é sugerida ao criar turmas; a duração efectiva é definida pelo período de cada turma.",
                    )}
                  </div>
                </div>
              ) : null}
              {v.catalogIsCourse ? (
                <>
                  {[
                    {
                      field: "levels",
                      label: "Níveis",
                      max: LIMITS.courseLevels,
                    },
                  ].map((field) => (
                    <label
                      key={field.field}
                      style={css(
                        "display:flex;flex-direction:column;gap:5px;font-size:11px",
                      )}
                    >
                      {translateUi(field.label)}
                      <input
                        maxLength={field.max}
                        value={v.catalogForm[field.field]}
                        onChange={v.onCatalogField(field.field)}
                        style={css(
                          "height:40px;border:1px solid #E3DCDE;background:#F5F2F3;border-radius:12px;padding:0 12px;font:inherit",
                        )}
                      />
                    </label>
                  ))}
                </>
              ) : null}
              <div style={css("display:flex;justify-content:flex-end;gap:7px")}>
                <button
                  onClick={v.closeCatalog}
                  style={css(
                    "background:#fff;border:1px solid #E7E1E2;border-radius:999px;padding:11px 18px;cursor:pointer;font:inherit",
                  )}
                >
                  {translateUi("Cancelar")}
                </button>
                <button
                  onClick={v.saveCatalog}
                  style={css(
                    "background:#D9123F;color:#fff;border:0;border-radius:999px;padding:11px 18px;cursor:pointer;font:inherit",
                  )}
                >
                  {translateUi(
                    v.catalogEditing ? "Guardar alterações" : "Registar",
                  )}
                </button>
              </div>
            </div>
          </div>
        </>
      ) : null}
      {v.pfOpen ? (
        <>
          <div
            onClick={v.closePf}
            style={css(
              "position:fixed;inset:0;z-index:80;background:rgba(31,26,28,.32);backdrop-filter:blur(5px);animation:fade .2s ease backwards",
            )}
          />
          <div
            className="sheet-layer"
            style={css(
              "position:fixed;inset:0;z-index:81;display:grid;place-items:center;padding:14px;pointer-events:none",
            )}
          >
            <div
              style={css(
                "pointer-events:auto;width:100%;max-width:630px;max-height:calc(100vh - 28px);overflow-y:auto;background:#fff;border-radius:26px;box-shadow:0 35px 79px -26px rgba(31,26,28,.45);animation:pop .32s cubic-bezier(.2,.8,.2,1) backwards;display:flex;flex-direction:column",
              )}
            >
              <div
                style={css(
                  "padding:21px 21px 18px;background:#FBF8F8;border-bottom:1px solid #F1ECED;display:flex;gap:14px;align-items:center;flex-wrap:wrap",
                )}
              >
                <div
                  style={css(
                    "width:56px;height:56px;border-radius:50%;background:" +
                      (v.pf.avBg ?? "") +
                      ";color:" +
                      (v.pf.avFg ?? "") +
                      ";display:grid;place-items:center;font-size:18px;font-weight:600;flex-shrink:0;position:relative;overflow:hidden",
                  )}
                >
                  {display(v.pf.ini)}
                  {v.pf.photo ? (
                    <img
                      key={v.pf.photo}
                      src={v.pf.photo}
                      alt=""
                      referrerPolicy="no-referrer"
                      onError={(event) =>
                        (event.currentTarget.style.display = "none")
                      }
                      style={css(
                        "position:absolute;inset:0;width:100%;height:100%;object-fit:cover",
                      )}
                    />
                  ) : null}
                </div>
                <div
                  style={css(
                    "flex:1;min-width:175px;display:flex;flex-direction:column;gap:5px",
                  )}
                >
                  <div
                    style={css(
                      "font-size:19px;font-weight:600;letter-spacing:-.015em",
                    )}
                  >
                    {display(v.pf.name)}
                  </div>
                  <div
                    style={css(
                      "display:flex;gap:5px;flex-wrap:wrap;align-items:center",
                    )}
                  >
                    <span
                      style={css(
                        "font-size:11px;font-weight:500;padding:3px 9px;border-radius:87px;background:" +
                          (v.pf.rBg ?? "") +
                          ";color:" +
                          (v.pf.rFg ?? "") +
                          "",
                      )}
                    >
                      {display(v.pf.role)}
                    </span>
                    <span
                      style={css(
                        "font-size:11px;font-weight:500;padding:3px 9px;border-radius:87px;background:" +
                          (v.pf.stBg ?? "") +
                          ";color:" +
                          (v.pf.stFg ?? "") +
                          "",
                      )}
                    >
                      {display(v.pf.stL)}
                    </span>
                    {v.pf.google ? (
                      <span
                        style={css(
                          "display:inline-flex;align-items:center;gap:5px;font-size:11px;font-weight:500;padding:3px 9px 3px 4px;border-radius:87px;background:#fff;border:1px solid #E3DCDE",
                        )}
                      >
                        <span
                          style={css(
                            "width:16px;height:16px;border-radius:50%;background:#fff;border:1px solid #E3DCDE;display:inline-grid;place-items:center;font-size:10px;font-weight:700;color:#4285F4;flex-shrink:0;font-family:Arial,sans-serif",
                          )}
                        >
                          {translateUi("G")}
                        </span>
                        {translateUi("Google")}
                      </span>
                    ) : null}
                  </div>
                </div>
                <button
                  className="om-d8532bcb09"
                  onClick={v.closePf}
                  style={css(
                    "border:0;background:#fff;border-radius:50%;width:35px;height:35px;cursor:pointer;display:grid;place-items:center;flex-shrink:0;transition:all .18s ease;align-self:flex-start",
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
                  "padding:18px 21px 21px;display:flex;flex-direction:column;gap:14px",
                )}
              >
                <div
                  style={css(
                    "border:1px solid #F1ECED;border-radius:18px;padding:14px;display:flex;flex-direction:column;gap:11px",
                  )}
                >
                  <div
                    style={css(
                      "display:flex;align-items:center;gap:7px;justify-content:space-between;flex-wrap:wrap",
                    )}
                  >
                    <div
                      style={css(
                        "display:flex;align-items:center;gap:7px;font-weight:600",
                      )}
                    >
                      <span
                        style={css(
                          "font-family:'Material Symbols Rounded';font-size:18px;color:#8A8083",
                        )}
                      >
                        {translateUi("person")}
                      </span>
                      {translateUi("Dados pessoais")}
                    </div>
                    {v.pf.own ? (
                      <>
                        {v.pf.notEditing ? (
                          <button
                            className="om-17278d0c8b"
                            onClick={v.pf.onEdit}
                            style={css(
                              "border:0;background:transparent;color:#B50F35;font-weight:500;cursor:pointer;font-size:11px;padding:5px 9px;border-radius:999px;display:inline-flex;align-items:center;gap:4px",
                            )}
                          >
                            <span
                              style={css(
                                "font-family:'Material Symbols Rounded';font-size:15px",
                              )}
                            >
                              {translateUi("edit")}
                            </span>
                            {translateUi("Editar")}
                          </button>
                        ) : null}
                      </>
                    ) : null}
                  </div>
                  <div
                    style={css(
                      "display:grid;grid-template-columns:repeat(auto-fit,minmax(175px,1fr));gap:11px",
                    )}
                  >
                    <div>
                      <div style={css("font-size:11px;color:#6E6668")}>
                        {translateUi("Email")}
                      </div>
                      <div style={css("font-weight:500;word-break:break-all")}>
                        {display(v.pf.email)}
                      </div>
                    </div>
                    {v.pf.notEditing ? (
                      <div>
                        <div style={css("font-size:11px;color:#6E6668")}>
                          {translateUi("Telefone")}
                        </div>
                        <div style={css("font-weight:500")}>
                          {display(v.pf.phone)}
                        </div>
                      </div>
                    ) : null}
                    {v.pf.editing ? (
                      <label
                        style={css(
                          "display:flex;flex-direction:column;gap:4px",
                        )}
                      >
                        <span style={css("font-size:11px;color:#6E6668")}>
                          {translateUi("Telefone")}
                        </span>
                        <input
                          type="tel"
                          maxLength={LIMITS.userPhone}
                          className="om-4353988269"
                          value={v.pf.ed.phone}
                          onChange={v.pf.onEdPhone}
                          style={css(
                            "height:35px;border:1px solid #E3DCDE;background:#fff;border-radius:11px;padding:0 11px;font:inherit",
                          )}
                        />
                      </label>
                    ) : null}
                    {(v.pf.rows || []).map((r, $index) => {
                      return (
                        <div key={$index}>
                          <div style={css("font-size:11px;color:#6E6668")}>
                            {display(r.k)}
                          </div>
                          <div style={css("font-weight:500")}>
                            {display(r.v)}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  {v.pf.editing ? (
                    <div
                      style={css(
                        "display:flex;gap:7px;justify-content:flex-end",
                      )}
                    >
                      <button
                        className="om-68465076a1 om-121e9873ad"
                        onClick={v.pf.cancelEd}
                        style={css(
                          "background:#fff;color:#1F1A1C;border:1px solid #E7E1E2;border-radius:999px;font-weight:500;padding:8px 12px;font-size:11px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:5px;transition:all .2s cubic-bezier(.2,.8,.2,1)",
                        )}
                      >
                        {translateUi("Cancelar")}
                      </button>
                      <button
                        className="om-bfc9b6d03c"
                        onClick={v.pf.saveEd}
                        style={css(
                          "background:#D9123F;color:#fff;border:0;border-radius:999px;font-weight:500;padding:8px 14px;font-size:11px;cursor:pointer;display:inline-flex;align-items:center;gap:5px;box-shadow:0 7px 16px -7px rgba(217,18,63,.65)",
                        )}
                      >
                        {translateUi("Guardar")}
                      </button>
                    </div>
                  ) : null}
                </div>
                <div
                  style={css(
                    "border:1px solid #F1ECED;border-radius:18px;padding:14px;display:flex;flex-direction:column;gap:11px",
                  )}
                >
                  <div
                    style={css(
                      "display:flex;align-items:center;gap:7px;justify-content:space-between;flex-wrap:wrap",
                    )}
                  >
                    <div
                      style={css(
                        "display:flex;align-items:center;gap:7px;font-weight:600",
                      )}
                    >
                      <span
                        style={css(
                          "font-family:'Material Symbols Rounded';font-size:18px;color:#8A8083",
                        )}
                      >
                        {translateUi("key")}
                      </span>
                      {translateUi("Início de sessão")}
                    </div>
                  </div>
                  <div
                    style={css(
                      "display:flex;align-items:center;gap:11px;padding:11px;border-radius:12px;background:#FBF8F8;flex-wrap:wrap",
                    )}
                  >
                    <span
                      style={css(
                        "width:35px;height:35px;border-radius:11px;background:#fff;border:1px solid #E3DCDE;display:grid;place-items:center;font-size:16px;font-weight:700;color:#4285F4;font-family:Arial,sans-serif;flex-shrink:0",
                      )}
                    >
                      {translateUi("G")}
                    </span>
                    <div style={css("flex:1;min-width:175px")}>
                      <div style={css("font-weight:600")}>
                        {display(v.pf.authL)}
                      </div>
                      <div
                        style={css(
                          "font-size:11px;color:#6E6668;text-wrap:pretty",
                        )}
                      >
                        {display(v.pf.authSub)}
                      </div>
                    </div>
                  </div>
                  <div
                    style={css(
                      "display:flex;justify-content:space-between;gap:11px;font-size:12px;flex-wrap:wrap",
                    )}
                  >
                    <span style={css("color:#6E6668")}>
                      {translateUi("Verificação em dois passos")}
                    </span>
                    <span
                      style={css(
                        "font-weight:500;color:" + (v.pf.mfaFg ?? "") + "",
                      )}
                    >
                      {display(v.pf.mfaL)}
                    </span>
                  </div>
                  {v.pf.other ? (
                    <div style={css("display:flex;gap:7px;flex-wrap:wrap")}>
                      <button
                        className="om-68465076a1 om-121e9873ad"
                        onClick={v.pf.onManage}
                        style={css(
                          "background:#fff;color:#1F1A1C;border:1px solid #E7E1E2;border-radius:999px;font-weight:500;padding:8px 12px;font-size:11px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:5px;transition:all .2s cubic-bezier(.2,.8,.2,1)",
                        )}
                      >
                        <span
                          style={css(
                            "font-family:'Material Symbols Rounded';font-size:16px",
                          )}
                        >
                          {translateUi("manage_accounts")}
                        </span>
                        {translateUi("Gerir acesso")}
                      </button>
                    </div>
                  ) : null}
                </div>
                <div
                  style={css(
                    "border:1px solid #F1ECED;border-radius:18px;padding:14px;display:flex;flex-direction:column;gap:11px",
                  )}
                >
                  <div
                    style={css(
                      "display:flex;align-items:center;gap:7px;justify-content:space-between;flex-wrap:wrap",
                    )}
                  >
                    <div
                      style={css(
                        "display:flex;align-items:center;gap:7px;font-weight:600",
                      )}
                    >
                      <span
                        style={css(
                          "font-family:'Material Symbols Rounded';font-size:18px;color:#8A8083",
                        )}
                      >
                        {translateUi("admin_panel_settings")}
                      </span>
                      {translateUi("Nível de acesso")}
                    </div>
                  </div>
                  <div
                    style={css("display:flex;flex-direction:column;gap:5px")}
                  >
                    {(v.pf.cens || []).map((c, $index) => {
                      return (
                        <div
                          key={$index}
                          style={css(
                            "display:flex;align-items:center;gap:9px;flex-wrap:wrap",
                          )}
                        >
                          <span
                            style={css(
                              "font-size:12px;font-weight:500;flex:1;min-width:140px",
                            )}
                          >
                            {display(c.name)}
                            {c.cur ? (
                              <span
                                style={css(
                                  "font-size:10px;color:#B50F35;margin-left:5px",
                                )}
                              >
                                {translateUi("· centro actual")}
                              </span>
                            ) : null}
                          </span>
                          <span
                            style={css(
                              "font-size:11px;font-weight:500;padding:3px 9px;border-radius:87px;background:" +
                                (c.bg ?? "") +
                                ";color:" +
                                (c.fg ?? "") +
                                "",
                            )}
                          >
                            {display(c.role)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                  <div style={css("font-size:11px;color:#6E6668")}>
                    {translateUi("Permissões do papel") + " "}
                    <b style={css("color:#1F1A1C")}>{display(v.pf.role)}</b>
                    {" " + translateUi("em") + " "}
                    {display(v.pf.centre)}
                    {" " + translateUi("·") + " "}
                    {display(v.pf.roleDesc)}
                  </div>
                  <div
                    style={css(
                      "display:grid;grid-template-columns:repeat(auto-fill,minmax(193px,1fr));gap:5px",
                    )}
                  >
                    {(v.pf.perms || []).map((p, $index) => {
                      return (
                        <div
                          key={$index}
                          style={css(
                            "display:flex;align-items:center;gap:7px;padding:7px 9px;border-radius:11px;background:#FBF8F8;opacity:" +
                              (p.op ?? "") +
                              "",
                          )}
                        >
                          <span
                            style={css(
                              "font-family:'Material Symbols Rounded';font-size:16px;color:" +
                                (p.fg ?? "") +
                                "",
                            )}
                          >
                            {display(p.icon)}
                          </span>
                          <span
                            style={css("flex:1;font-size:11px;min-width:0")}
                          >
                            {display(p.label)}
                          </span>
                          <span
                            style={css(
                              "font-size:10px;font-weight:600;padding:2px 7px;border-radius:87px;background:" +
                                (p.bg ?? "") +
                                ";color:" +
                                (p.fg ?? "") +
                                ";white-space:nowrap",
                            )}
                          >
                            {display(p.t)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
                {v.pf.hasT ? (
                  <div
                    style={css(
                      "border:1px solid #F1ECED;border-radius:18px;padding:14px;display:flex;flex-direction:column;gap:11px",
                    )}
                  >
                    <div
                      style={css(
                        "display:flex;align-items:center;gap:7px;justify-content:space-between;flex-wrap:wrap",
                      )}
                    >
                      <div
                        style={css(
                          "display:flex;align-items:center;gap:7px;font-weight:600",
                        )}
                      >
                        <span
                          style={css(
                            "font-family:'Material Symbols Rounded';font-size:18px;color:#8A8083",
                          )}
                        >
                          {translateUi("co_present")}
                        </span>
                        {translateUi("Turmas com acesso ·") + " "}
                        {display(v.pf.tN)}
                      </div>
                    </div>
                    {(v.pf.turmas || []).map((t, $index) => {
                      return (
                        <div
                          key={$index}
                          style={css(
                            "display:flex;align-items:center;gap:11px;padding:9px 11px;border-radius:12px;background:#FBF8F8;flex-wrap:wrap",
                          )}
                        >
                          <div style={css("flex:1;min-width:158px")}>
                            <div style={css("font-weight:500")}>
                              {display(t.name)}
                            </div>
                            <div style={css("font-size:11px;color:#6E6668")}>
                              {display(t.course)}
                              {" " + translateUi("·") + " "}
                              {display(t.sub)}
                            </div>
                          </div>
                          <span
                            style={css(
                              "font-size:11px;color:#4A4245;font-weight:500",
                            )}
                          >
                            {display(t.n)}
                          </span>
                        </div>
                      );
                    })}
                    {v.pf.noT ? (
                      <div style={css("font-size:11px;color:#8A8083")}>
                        {translateUi(
                          "Sem turmas atribuídas · não verá estudantes nem presenças até lhe ser atribuída uma turma.",
                        )}
                      </div>
                    ) : null}
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        </>
      ) : null}
      {v.turmaOpen ? (
        <>
          <div
            onClick={v.closeTurma}
            style={css(
              "position:fixed;inset:0;z-index:76;background:rgba(31,26,28,.32);backdrop-filter:blur(5px);animation:fade .2s ease backwards",
            )}
          />
          <div
            className="sheet-layer"
            style={css(
              "position:fixed;inset:0;z-index:77;display:grid;place-items:center;padding:14px;pointer-events:none",
            )}
          >
            <div
              style={css(
                "pointer-events:auto;width:100%;max-width:525px;max-height:calc(100vh - 28px);overflow-y:auto;background:#fff;border-radius:26px;padding:21px;display:flex;flex-direction:column;gap:14px;box-shadow:0 35px 79px -26px rgba(31,26,28,.45);animation:pop .32s cubic-bezier(.2,.8,.2,1) backwards",
              )}
            >
              <div
                style={css(
                  "display:flex;justify-content:space-between;align-items:center;gap:11px",
                )}
              >
                <div>
                  <div
                    style={css(
                      "font-size:18px;font-weight:600;letter-spacing:-.01em",
                    )}
                  >
                    {translateUi(v.turmaTitle)}
                  </div>
                  <div style={css("font-size:11px;color:#7A7174")}>
                    {translateUi(
                      "Defina horário, sala e professor responsável",
                    )}
                  </div>
                </div>
                <button
                  className="om-d8532bcb09"
                  onClick={v.closeTurma}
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
                  "display:grid;grid-template-columns:repeat(auto-fill,minmax(193px,1fr));gap:12px",
                )}
              >
                <label
                  style={css("display:flex;flex-direction:column;gap:5px")}
                >
                  <span style={css("font-size:11px;color:#4A4245")}>
                    {translateUi("Curso")}
                  </span>
                  <select
                    className="om-af5a0dda1a om-bc94bb4ee8"
                    value={v.turmaForm.course || ""}
                    onChange={v.onTurmaField("course")}
                    disabled={v.turmaCourseLocked}
                    title={
                      v.turmaCourseLocked
                        ? translateUi(
                            "O curso não pode ser alterado numa turma com estudantes inscritos",
                          )
                        : undefined
                    }
                    style={css(
                      "height:40px;border:1px solid transparent;background:#F5F2F3;border-radius:12px;padding:0 12px;width:100%;transition:all .18s ease",
                    )}
                  >
                    {(v.courseOpts || []).length ? (
                      v.courseOpts.map((course) => (
                        <option key={course.id} value={course.id}>
                          {display(course.name)}
                        </option>
                      ))
                    ) : (
                      <option value="" disabled>
                        {translateUi("Nenhum curso registado neste centro")}
                      </option>
                    )}
                  </select>
                </label>
                <label
                  style={css("display:flex;flex-direction:column;gap:5px")}
                >
                  <span style={css("font-size:11px;color:#4A4245")}>
                    {translateUi("Nível / nome")}
                  </span>
                  <input
                    maxLength={LIMITS.className}
                    required
                    className="om-af5a0dda1a om-bc94bb4ee8"
                    placeholder={translateUi("Ex.: 3º Nível")}
                    value={v.turmaForm.name || ""}
                    onChange={v.onTurmaField("name")}
                    style={css(
                      "height:40px;border:1px solid transparent;background:#F5F2F3;border-radius:12px;padding:0 12px;width:100%;transition:all .18s ease",
                    )}
                  />
                </label>
                <label
                  style={css("display:flex;flex-direction:column;gap:5px")}
                >
                  <span style={css("font-size:11px;color:#4A4245")}>
                    {translateUi("Professor")}
                  </span>
                  <select
                    className="om-af5a0dda1a om-bc94bb4ee8"
                    value={v.turmaForm.profId || ""}
                    onChange={v.onTurmaField("profId")}
                    style={css(
                      "height:40px;border:1px solid transparent;background:#F5F2F3;border-radius:12px;padding:0 12px;width:100%;transition:all .18s ease",
                    )}
                  >
                    {(v.profOpts || []).length ? (
                      v.profOpts.map((prof) => (
                        <option key={prof.id} value={prof.id}>
                          {display(prof.name)} · {display(prof.email)}
                          {prof.pending
                            ? " · " + translateUi("convite pendente")
                            : ""}
                        </option>
                      ))
                    ) : (
                      <option value="" disabled>
                        {translateUi("Nenhum professor disponível")}
                      </option>
                    )}
                  </select>
                </label>
                <label
                  style={css("display:flex;flex-direction:column;gap:5px")}
                >
                  <span style={css("font-size:11px;color:#4A4245")}>
                    {translateUi("Sala")}
                  </span>
                  <select
                    className="om-af5a0dda1a om-bc94bb4ee8"
                    value={v.turmaForm.room || ""}
                    onChange={v.onTurmaField("room")}
                    style={css(
                      "height:40px;border:1px solid transparent;background:#F5F2F3;border-radius:12px;padding:0 12px;width:100%;transition:all .18s ease",
                    )}
                  >
                    {(v.roomOpts || []).length ? (
                      v.roomOpts.map((room) => (
                        <option key={room.id} value={room.name}>
                          {display(room.name)} ·{" "}
                          {room.capacity
                            ? `${room.capacity} ${translateUi("lugares")}`
                            : translateUi("Capacidade por definir")}
                        </option>
                      ))
                    ) : (
                      <option value="" disabled>
                        {translateUi("Nenhuma sala registada neste centro")}
                      </option>
                    )}
                  </select>
                </label>
                <label
                  style={css("display:flex;flex-direction:column;gap:5px")}
                >
                  <span style={css("font-size:11px;color:#4A4245")}>
                    {translateUi("Início da aula")}
                  </span>
                  <input
                    className="om-af5a0dda1a om-bc94bb4ee8"
                    type="time"
                    value={v.turmaForm.startTime || ""}
                    onChange={v.onTurmaField("startTime")}
                    style={css(
                      "height:40px;border:1px solid transparent;background:#F5F2F3;border-radius:12px;padding:0 12px;width:100%;transition:all .18s ease",
                    )}
                  />
                </label>
                <label
                  style={css("display:flex;flex-direction:column;gap:5px")}
                >
                  <span style={css("font-size:11px;color:#4A4245")}>
                    {translateUi("Fim da aula")}
                  </span>
                  <input
                    className="om-af5a0dda1a om-bc94bb4ee8"
                    type="time"
                    value={v.turmaForm.endTime || ""}
                    onChange={v.onTurmaField("endTime")}
                    style={css(
                      "height:40px;border:1px solid transparent;background:#F5F2F3;border-radius:12px;padding:0 12px;width:100%;transition:all .18s ease",
                    )}
                  />
                </label>
              </div>
              <div style={css("display:flex;flex-direction:column;gap:7px")}>
                <span style={css("font-size:11px;color:#4A4245")}>
                  {translateUi("Dias da semana")}
                </span>
                <div style={css("display:flex;gap:5px;flex-wrap:wrap")}>
                  {(v.dayChips || []).map((d, $index) => {
                    return (
                      <button
                        key={$index}
                        className="om-0882f375f4 om-9317d7444d"
                        onClick={d.onClick}
                        style={css(
                          "border:1px solid " +
                            (d.bd ?? "") +
                            ";background:" +
                            (d.bg ?? "") +
                            ";color:" +
                            (d.fg ?? "") +
                            ";border-radius:999px;height:35px;min-width:47px;padding:0 12px;cursor:pointer;font-weight:500;transition:all .18s ease",
                        )}
                      >
                        {display(d.label)}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div
                style={css(
                  "display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:12px",
                )}
              >
                <label
                  style={css("display:flex;flex-direction:column;gap:5px")}
                >
                  <span style={css("font-size:11px;color:#4A4245")}>
                    {translateUi("Data de início")}
                  </span>
                  <input
                    className="om-af5a0dda1a om-bc94bb4ee8"
                    type="date"
                    value={v.turmaForm.sd || ""}
                    onChange={v.onTurmaField("sd")}
                    style={css(
                      "height:40px;border:1px solid transparent;background:#F5F2F3;border-radius:12px;padding:0 12px;width:100%;transition:all .18s ease",
                    )}
                  />
                </label>
                <label
                  style={css("display:flex;flex-direction:column;gap:5px")}
                >
                  <span style={css("font-size:11px;color:#4A4245")}>
                    {translateUi("Data de fim")}
                  </span>
                  <input
                    className="om-af5a0dda1a om-bc94bb4ee8"
                    type="date"
                    value={v.turmaForm.ed || ""}
                    onChange={v.onTurmaField("ed")}
                    style={css(
                      "height:40px;border:1px solid transparent;background:#F5F2F3;border-radius:12px;padding:0 12px;width:100%;transition:all .18s ease",
                    )}
                  />
                </label>
                {v.turmaRecMonths ? (
                  <div
                    data-testid="turma-recommended-duration"
                    style={css(
                      "grid-column:1/-1;display:flex;align-items:center;gap:6px;font-size:11px;color:#6E6668;text-wrap:pretty",
                    )}
                  >
                    <span
                      aria-hidden="true"
                      style={css(
                        "font-family:'Material Symbols Rounded';font-size:15px;line-height:1;color:#B50F35",
                      )}
                    >
                      schedule
                    </span>
                    <span>
                      {display(v.turmaRecMonths)}
                      {" · "}
                      {translateUi(
                        "a data de fim é sugerida a partir da data de início e pode ser alterada.",
                      )}
                    </span>
                  </div>
                ) : null}
              </div>
              <div style={css("display:flex;justify-content:flex-end;gap:7px")}>
                <button
                  className="om-445d9d1e8b om-121e9873ad"
                  onClick={v.closeTurma}
                  style={css(
                    "background:#fff;color:#1F1A1C;border:1px solid #E7E1E2;border-radius:999px;padding:11px 18px;font-weight:500;cursor:pointer;transition:all .2s cubic-bezier(.2,.8,.2,1)",
                  )}
                >
                  {translateUi("Cancelar")}
                </button>
                <button
                  className="om-2b6c6464b2 om-121e9873ad"
                  onClick={v.saveTurma}
                  style={css(
                    "background:#D9123F;color:#fff;border:0;border-radius:999px;padding:11px 18px;font-weight:500;cursor:pointer;box-shadow:0 7px 16px -7px rgba(217,18,63,.65);transition:all .2s cubic-bezier(.2,.8,.2,1)",
                  )}
                >
                  {translateUi(v.turmaSaveL)}
                </button>
              </div>
            </div>
          </div>
        </>
      ) : null}
      {v.tCancelOpen ? (
        <>
          <div
            onClick={v.closeTCancel}
            style={css(
              "position:fixed;inset:0;z-index:76;background:rgba(31,26,28,.32);backdrop-filter:blur(5px);animation:fade .2s ease backwards",
            )}
          />
          <div
            className="sheet-layer"
            style={css(
              "position:fixed;inset:0;z-index:77;display:grid;place-items:center;padding:14px;pointer-events:none",
            )}
          >
            <div
              style={css(
                "pointer-events:auto;width:100%;max-width:368px;background:#fff;border-radius:26px;padding:21px;display:flex;flex-direction:column;gap:14px;box-shadow:0 35px 79px -26px rgba(31,26,28,.45);animation:pop .32s cubic-bezier(.2,.8,.2,1) backwards",
              )}
            >
              <div
                style={css(
                  "width:42px;height:42px;border-radius:14px;background:#FDECEF;display:grid;place-items:center",
                )}
              >
                <span
                  style={css(
                    "font-family:'Material Symbols Rounded';font-size:21px;color:#D9123F",
                  )}
                >
                  {translateUi("event_busy")}
                </span>
              </div>
              <div style={css("display:flex;flex-direction:column;gap:5px")}>
                <div
                  style={css(
                    "font-size:18px;font-weight:600;letter-spacing:-.01em",
                  )}
                >
                  {translateUi("Anular turma?")}
                </div>
                <div style={css("font-weight:500")}>{display(v.tcName)}</div>
                <div
                  style={css("font-size:12px;color:#6E6668;text-wrap:pretty")}
                >
                  {v.tcDeletes
                    ? translateUi(
                        "A turma nunca teve alunos inscritos. Será eliminada permanentemente e o horário ficará livre. Esta acção não pode ser revertida.",
                      )
                    : translateUi(
                        "A turma não tem alunos inscritos. Será retirada do horário e deixará de aceitar inscrições. Esta acção não pode ser revertida.",
                      )}
                </div>
              </div>
              <div style={css("display:flex;justify-content:flex-end;gap:7px")}>
                <button
                  className="om-68465076a1 om-121e9873ad"
                  onClick={v.closeTCancel}
                  style={css(
                    "background:#fff;color:#1F1A1C;border:1px solid #E7E1E2;border-radius:999px;padding:11px 18px;font-weight:500;cursor:pointer;transition:all .2s cubic-bezier(.2,.8,.2,1)",
                  )}
                >
                  {translateUi("Voltar")}
                </button>
                <button
                  className="om-f2f98c58d1 om-121e9873ad"
                  onClick={v.confirmTCancel}
                  style={css(
                    "background:#D9123F;color:#fff;border:0;border-radius:999px;padding:11px 18px;font-weight:500;cursor:pointer;box-shadow:0 7px 16px -7px rgba(217,18,63,.65);transition:all .2s cubic-bezier(.2,.8,.2,1)",
                  )}
                >
                  {translateUi("Anular turma")}
                </button>
              </div>
            </div>
          </div>
        </>
      ) : null}
      {v.rmOpen ? <RemoveUserDialog rm={v.rm} /> : null}
    </>
  );
}
