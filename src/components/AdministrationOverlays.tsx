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
                <span style={css("font-size:11px;color:#6E6668")}>
                  {translateUi("Última actividade:") + " "}
                  {display(v.ud.last)}
                </span>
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
                      label: "Propina mensal (MZN)",
                      min: IR.coursePrice.minimum,
                      max: IR.coursePrice.maximum,
                      step: 1,
                    },
                    {
                      field: "months",
                      label: "Duração (meses)",
                      min: IR.courseMonths.minimum,
                      max: IR.courseMonths.maximum,
                      step: 1,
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
                        required
                        type="number"
                        inputMode="numeric"
                        min={field.min}
                        max={field.max}
                        step={field.step}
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
                      "A propina é mensal: cada inscrição numa turma deste curso gera uma propina por mês do período da turma.",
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
                    {translateUi("Nova turma")}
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
                  {translateUi("Criar turma")}
                </button>
              </div>
            </div>
          </div>
        </>
      ) : null}
      {v.tEditOpen ? (
        <>
          <div
            onClick={v.closeTEdit}
            style={css(
              "position:fixed;inset:0;z-index:76;background:rgba(31,26,28,.32);backdrop-filter:blur(5px);animation:fade .2s ease backwards",
            )}
          />
          <div
            style={css(
              "position:fixed;inset:0;z-index:77;display:grid;place-items:center;padding:14px;pointer-events:none",
            )}
          >
            <div
              style={css(
                "pointer-events:auto;width:100%;max-width:543px;max-height:calc(100vh - 28px);overflow-y:auto;background:#fff;border-radius:26px;padding:21px;display:flex;flex-direction:column;gap:14px;box-shadow:0 35px 79px -26px rgba(31,26,28,.45);animation:pop .32s cubic-bezier(.2,.8,.2,1) backwards",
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
                    {translateUi("Configurar testes")}
                  </div>
                  <div style={css("font-size:11px;color:#7A7174")}>
                    {display(v.tEditCourse)}
                    {" " +
                      translateUi("· aplica-se a todas as turmas do curso")}
                  </div>
                </div>
                <button
                  className="om-d8532bcb09"
                  onClick={v.closeTEdit}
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
              <div style={css("display:flex;flex-direction:column;gap:9px")}>
                <div
                  style={css(
                    "display:grid;grid-template-columns:minmax(0,1fr) 112px 84px 35px;gap:9px;font-size:11px;color:#6E6668;padding:0 2px",
                  )}
                >
                  <div>{translateUi("Tipo")}</div>
                  <div>{translateUi("Quantidade")}</div>
                  <div>{translateUi("Peso total")}</div>
                  <div />
                </div>
                {(v.teRows || []).map((r, $index) => {
                  const v171 = {
                    ...v,
                    r,
                    $index,
                  };
                  return (
                    <div
                      key={$index}
                      style={css(
                        "display:grid;grid-template-columns:minmax(0,1fr) 112px 84px 35px;gap:9px;align-items:center",
                      )}
                    >
                      <div style={css("position:relative")}>
                        <select
                          className="om-af5a0dda1a om-bc94bb4ee8"
                          value={v171.r.type}
                          onChange={v171.r.onType}
                          style={css(
                            "appearance:none;-webkit-appearance:none;height:40px;width:100%;padding:0 30px 0 12px;font:inherit;cursor:pointer;border:1px solid transparent;background:#F5F2F3;border-radius:12px;transition:all .18s ease",
                          )}
                        >
                          {(v171.r.types || []).map((o, $index) => {
                            const v172 = {
                              ...v171,
                              o,
                              $index,
                            };
                            return (
                              <option key={$index} value={v172.o.o}>
                                {display(v172.o.o)}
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
                      <div
                        style={css(
                          "display:flex;align-items:center;justify-content:space-between;height:40px;background:#F5F2F3;border-radius:12px;padding:0 4px",
                        )}
                      >
                        <button
                          className="om-f40940a391"
                          onClick={v171.r.dec}
                          title={translateUi("Menos")}
                          style={css(
                            "border:0;background:transparent;width:33px;height:33px;border-radius:9px;cursor:pointer;display:grid;place-items:center;opacity:" +
                              (v171.r.decOp ?? "") +
                              ";transition:all .15s ease",
                          )}
                        >
                          <span
                            style={css(
                              "font-family:'Material Symbols Rounded';font-size:16px",
                            )}
                          >
                            {translateUi("remove")}
                          </span>
                        </button>
                        <span style={css("font-weight:600")}>
                          {display(v171.r.qty)}
                        </span>
                        <button
                          className="om-f40940a391"
                          onClick={v171.r.inc}
                          title={translateUi("Mais")}
                          style={css(
                            "border:0;background:transparent;width:33px;height:33px;border-radius:9px;cursor:pointer;display:grid;place-items:center;transition:all .15s ease",
                          )}
                        >
                          <span
                            style={css(
                              "font-family:'Material Symbols Rounded';font-size:16px",
                            )}
                          >
                            {translateUi("add")}
                          </span>
                        </button>
                      </div>
                      <div style={css("position:relative")}>
                        <input
                          maxLength={3}
                          className="om-af5a0dda1a om-bc94bb4ee8"
                          value={v171.r.peso}
                          onChange={v171.r.onPeso}
                          inputMode="numeric"
                          placeholder={translateUi("0")}
                          style={css(
                            "height:40px;width:100%;padding:0 26px 0 12px;font:inherit;border:1px solid transparent;background:#F5F2F3;border-radius:12px;transition:all .18s ease",
                          )}
                        />
                        <span
                          style={css(
                            "position:absolute;right:11px;top:50%;transform:translateY(-50%);color:#6E6668;pointer-events:none",
                          )}
                        >
                          {translateUi("%")}
                        </span>
                      </div>
                      <button
                        className="om-ec4fb52db1"
                        onClick={v171.r.remove}
                        title={translateUi("Remover")}
                        style={css(
                          "border:0;background:transparent;width:35px;height:35px;border-radius:50%;cursor:pointer;display:grid;place-items:center;color:#6E6668;transition:all .15s ease",
                        )}
                      >
                        <span
                          style={css(
                            "font-family:'Material Symbols Rounded';font-size:18px",
                          )}
                        >
                          {translateUi("delete")}
                        </span>
                      </button>
                    </div>
                  );
                })}
                <div>
                  <button
                    className="om-8a36ac78ce"
                    onClick={v.addTRow}
                    style={css(
                      "border:1px dashed #D6CCCF;background:#fff;color:#4A4245;border-radius:999px;height:35px;padding:0 14px;cursor:pointer;font-weight:500;display:inline-flex;align-items:center;gap:5px;transition:all .18s ease",
                    )}
                  >
                    <span
                      style={css(
                        "font-family:'Material Symbols Rounded';font-size:16px",
                      )}
                    >
                      {translateUi("add")}
                    </span>
                    {translateUi("Adicionar tipo de teste")}
                  </button>
                </div>
              </div>
              <div
                style={css(
                  "display:flex;align-items:center;gap:9px;padding:11px 12px;background:#FBF8F8;border-radius:12px;font-size:11px;flex-wrap:wrap",
                )}
              >
                <span style={css("color:#6E6668;flex:1")}>
                  {display(v.teCount)}
                </span>
                {v.teOk ? (
                  <span
                    style={css(
                      "display:inline-flex;align-items:center;gap:4px;color:#1E6B43;font-weight:600",
                    )}
                  >
                    <span
                      style={css(
                        "font-family:'Material Symbols Rounded';font-size:16px",
                      )}
                    >
                      {translateUi("check_circle")}
                    </span>
                    {translateUi("Total") + " "}
                    {display(v.teTotal)}
                  </span>
                ) : null}
                {v.teBad ? (
                  <span
                    style={css(
                      "display:inline-flex;align-items:center;gap:4px;color:#B50F35;font-weight:600",
                    )}
                  >
                    <span
                      style={css(
                        "font-family:'Material Symbols Rounded';font-size:16px",
                      )}
                    >
                      {translateUi("error")}
                    </span>
                    {translateUi("Total") + " "}
                    {display(v.teTotal)}
                    {" " + translateUi("·") + " "}
                    {display(v.teMsg)}
                  </span>
                ) : null}
              </div>
              <div style={css("display:flex;justify-content:flex-end;gap:7px")}>
                <button
                  className="om-68465076a1 om-121e9873ad"
                  onClick={v.closeTEdit}
                  style={css(
                    "background:#fff;color:#1F1A1C;border:1px solid #E7E1E2;border-radius:999px;padding:11px 18px;font-weight:500;cursor:pointer;transition:all .2s cubic-bezier(.2,.8,.2,1)",
                  )}
                >
                  {translateUi("Cancelar")}
                </button>
                <button
                  className="om-f2f98c58d1 om-121e9873ad"
                  onClick={v.saveTEdit}
                  style={css(
                    "background:#D9123F;color:#fff;border:0;border-radius:999px;padding:11px 18px;font-weight:500;cursor:pointer;box-shadow:0 7px 16px -7px rgba(217,18,63,.65);transition:all .2s cubic-bezier(.2,.8,.2,1)",
                  )}
                >
                  {translateUi("Guardar plano")}
                </button>
              </div>
            </div>
          </div>
        </>
      ) : null}
      {v.tdOpen ? (
        <>
          <div
            onClick={v.closeTd}
            style={css(
              "position:fixed;inset:0;z-index:76;background:rgba(31,26,28,.32);backdrop-filter:blur(5px);animation:fade .2s ease backwards",
            )}
          />
          <div
            style={css(
              "position:fixed;inset:0;z-index:77;display:grid;place-items:center;padding:14px;pointer-events:none",
            )}
          >
            <div
              style={css(
                "pointer-events:auto;width:100%;max-width:490px;max-height:calc(100vh - 28px);overflow-y:auto;background:#fff;border-radius:26px;padding:21px;display:flex;flex-direction:column;gap:18px;box-shadow:0 35px 79px -26px rgba(31,26,28,.45);animation:pop .32s cubic-bezier(.2,.8,.2,1) backwards",
              )}
            >
              <div style={css("display:flex;gap:12px;align-items:flex-start")}>
                <div
                  style={css(
                    "width:42px;height:42px;border-radius:12px;background:#FDECEF;display:grid;place-items:center;flex-shrink:0",
                  )}
                >
                  <span
                    style={css(
                      "font-family:'Material Symbols Rounded';font-size:21px;color:#D9123F",
                    )}
                  >
                    {display(v.td.icon)}
                  </span>
                </div>
                <div
                  style={css(
                    "flex:1;min-width:0;display:flex;flex-direction:column;gap:5px",
                  )}
                >
                  <div
                    style={css(
                      "font-size:18px;font-weight:600;letter-spacing:-.01em",
                    )}
                  >
                    {display(v.td.name)}
                  </div>
                  <div>
                    <span
                      style={css(
                        "display:inline-flex;padding:3px 9px;border-radius:999px;font-size:11px;font-weight:600;background:" +
                          (v.td.stBg ?? "") +
                          ";color:" +
                          (v.td.stFg ?? "") +
                          "",
                      )}
                    >
                      {display(v.td.stL)}
                    </span>
                  </div>
                </div>
                <button
                  className="om-d8532bcb09"
                  onClick={v.closeTd}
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
                  "display:grid;grid-template-columns:repeat(auto-fill,minmax(131px,1fr));gap:9px",
                )}
              >
                {(v.td.info || []).map((i, $index) => {
                  return (
                    <div
                      key={$index}
                      style={css(
                        "background:#FBF8F8;border-radius:12px;padding:9px 12px;display:flex;flex-direction:column;gap:2px",
                      )}
                    >
                      <div style={css("font-size:11px;color:#6E6668")}>
                        {display(i.k)}
                      </div>
                      <div style={css("font-weight:500")}>{display(i.v)}</div>
                    </div>
                  );
                })}
              </div>
              <div style={css("display:flex;flex-direction:column;gap:7px")}>
                <div
                  style={css(
                    "display:flex;justify-content:space-between;font-size:11px",
                  )}
                >
                  <span style={css("color:#6E6668")}>
                    {translateUi("Ocupação")}
                  </span>
                  <span style={css("font-weight:600")}>
                    {display(v.td.occ)}
                    {" " + translateUi("vagas preenchidas")}
                  </span>
                </div>
                <div
                  style={css(
                    "height:7px;border-radius:8px;background:#F4F0F1;overflow:hidden",
                  )}
                >
                  <div
                    style={css(
                      "height:100%;width:" +
                        (v.td.pct ?? "") +
                        ";background:" +
                        (v.td.barBg ?? "") +
                        "",
                    )}
                  />
                </div>
              </div>
              <div
                style={css(
                  "display:flex;align-items:center;gap:11px;padding:12px;border:1px solid #F1ECED;border-radius:16px;flex-wrap:wrap",
                )}
              >
                {v.tdCanStu ? (
                  <>
                    <div style={css("display:flex")}>
                      {(v.td.preview || []).map((a, $index) => {
                        return (
                          <div
                            key={$index}
                            style={css(
                              "width:30px;height:30px;border-radius:50%;background:" +
                                (a.avBg ?? "") +
                                ";color:" +
                                (a.avFg ?? "") +
                                ";display:grid;place-items:center;font-size:10px;font-weight:600;border:2px solid #fff;margin-right:-7px;overflow:hidden",
                            )}
                          >
                            <StudentPhoto student={a} />
                          </div>
                        );
                      })}
                      {v.tdHasMore ? (
                        <div
                          style={css(
                            "width:30px;height:30px;border-radius:50%;background:#F1ECED;color:#4A4245;display:grid;place-items:center;font-size:10px;font-weight:600;border:2px solid #fff",
                          )}
                        >
                          {display(v.td.more)}
                        </div>
                      ) : null}
                    </div>
                    <div
                      style={css(
                        "flex:1;min-width:105px;font-size:12px;padding-left:7px",
                      )}
                    >
                      <span style={css("font-weight:600")}>
                        {display(v.td.stuN)}
                      </span>
                      {" " + translateUi("estudantes inscritos")}
                    </div>
                    <button
                      className="om-f2f98c58d1 om-121e9873ad"
                      onClick={v.tdGoStu}
                      style={css(
                        "background:#D9123F;color:#fff;border:0;border-radius:999px;padding:10px 16px;font-weight:500;cursor:pointer;display:inline-flex;align-items:center;gap:5px;box-shadow:0 7px 16px -7px rgba(217,18,63,.65);transition:all .2s cubic-bezier(.2,.8,.2,1)",
                      )}
                    >
                      {translateUi("Ver estudantes")}
                      <span
                        style={css(
                          "font-family:'Material Symbols Rounded';font-size:16px",
                        )}
                      >
                        {translateUi("arrow_forward")}
                      </span>
                    </button>
                  </>
                ) : null}
                {v.tdNoStu ? (
                  <>
                    <span
                      style={css(
                        "font-family:'Material Symbols Rounded';font-size:19px;color:#B5ABAE",
                      )}
                    >
                      {translateUi("groups")}
                    </span>
                    <div style={css("flex:1;font-size:12px;color:#6E6668")}>
                      {display(v.tdNoStuMsg)}
                    </div>
                  </>
                ) : null}
              </div>
              <div style={css("display:flex;gap:7px;flex-wrap:wrap")}>
                {v.tdCanCourse ? (
                  <button
                    className="om-68465076a1 om-121e9873ad"
                    onClick={v.tdGoCourse}
                    style={css(
                      "background:#fff;color:#1F1A1C;border:1px solid #E7E1E2;border-radius:999px;padding:10px 16px;font-weight:500;cursor:pointer;display:inline-flex;align-items:center;gap:5px;transition:all .2s cubic-bezier(.2,.8,.2,1)",
                    )}
                  >
                    <span
                      style={css(
                        "font-family:'Material Symbols Rounded';font-size:16px",
                      )}
                    >
                      {translateUi("school")}
                    </span>
                    {translateUi("Ver curso")}
                  </button>
                ) : null}
                <div style={css("flex:1")} />
                {v.td.canCancel ? (
                  <button
                    className="om-17278d0c8b"
                    onClick={v.tdCancel}
                    style={css(
                      "background:#fff;color:#B50F35;border:1px solid #F4C6D1;border-radius:999px;padding:10px 16px;font-weight:500;cursor:pointer;display:inline-flex;align-items:center;gap:5px;transition:all .2s ease",
                    )}
                  >
                    <span
                      style={css(
                        "font-family:'Material Symbols Rounded';font-size:16px",
                      )}
                    >
                      {translateUi("event_busy")}
                    </span>
                    {translateUi("Anular turma")}
                  </button>
                ) : null}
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
                  {translateUi(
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
