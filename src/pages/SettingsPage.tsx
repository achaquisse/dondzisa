import { useTranslation } from "react-i18next";
import { css } from "../style.ts";
import { display } from "../components/render.ts";
import { LIMITS } from "../data/inputRules.ts";
import { ReceiptDeliverySettings } from "../components/ReceiptDeliverySettings.tsx";
import { ReceiptIssuerSettings } from "../components/ReceiptIssuerSettings.tsx";
import { CertificateSettings } from "../components/CertificateSettings.tsx";
import {
  NumberField,
  TuitionSettings,
} from "../components/TuitionSettings.tsx";
import { tabRow } from "../components/tabRow.ts";
export function SettingsPage({ v }) {
  const { t: translateUi } = useTranslation();
  return v.isSettings ? (
    <div
      style={css(
        "display:flex;flex-direction:column;gap:18px;animation:fadeUp .45s cubic-bezier(.2,.8,.2,1) backwards",
      )}
    >
      <div
        className="m-bar"
        style={css("display:flex;align-items:center;gap:9px;flex-wrap:wrap")}
      >
        <div
          ref={tabRow}
          className="m-seg"
          style={css(
            "display:inline-flex;gap:4px;padding:4px;background:#ECE7E8;border-radius:999px;flex-wrap:wrap",
          )}
        >
          {(v.setTabs || []).map((t, $index) => {
            return (
              <button
                key={$index}
                onClick={t.onClick}
                aria-pressed={t.on}
                style={css(
                  "border:0;background:" +
                    (t.bg ?? "") +
                    ";color:" +
                    (t.fg ?? "") +
                    ";box-shadow:" +
                    (t.sh ?? "") +
                    ";border-radius:999px;height:33px;padding:0 12px;cursor:pointer;font-weight:500;font-size:12px;display:inline-flex;align-items:center;gap:5px;transition:all .18s ease",
                )}
              >
                <span
                  style={css(
                    "font-family:'Material Symbols Rounded';font-size:16px",
                  )}
                >
                  {display(t.icon)}
                </span>
                {display(t.label)}
              </button>
            );
          })}
        </div>
      </div>
      {v.setUsers ? (
        <>
          <div
            style={css(
              "background:#fff;border:1px solid rgba(31,26,28,.04);border-radius:21px;box-shadow:0 1px 2px rgba(31,26,28,.04),0 11px 28px -12px rgba(31,26,28,.14);overflow:hidden",
            )}
          >
            <div
              style={css(
                "display:flex;align-items:center;justify-content:space-between;padding:14px 18px;border-bottom:1px solid #ECE7E8;gap:11px;flex-wrap:wrap",
              )}
            >
              <div>
                <div style={css("font-weight:600;font-size:14px")}>
                  {translateUi("Utilizadores ·") + " "}
                  {display(v.curCity)}
                </div>
                <div style={css("font-size:11px;color:#6E6668")}>
                  {translateUi(
                    "Cada utilizador tem um papel por centro. Convide por email.",
                  )}
                </div>
              </div>
              {v.canInvite ? (
                <div style={css("display:flex;gap:7px;flex-wrap:wrap")}>
                  <button
                    className="om-f2f98c58d1 om-121e9873ad"
                    onClick={v.invite}
                    style={css(
                      "background:#D9123F;color:#fff;border:0;border-radius:999px;font-weight:500;padding:8px 12px;font-size:12px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:5px;box-shadow:0 7px 16px -7px rgba(217,18,63,.65);transition:all .2s cubic-bezier(.2,.8,.2,1)",
                    )}
                  >
                    <span
                      style={css(
                        "font-family:'Material Symbols Rounded';font-size:16px",
                      )}
                    >
                      {translateUi("forward_to_inbox")}
                    </span>
                    {translateUi("Convidar")}
                  </button>
                </div>
              ) : null}
            </div>
            <div
              className="m-filters"
              style={css(
                "display:flex;align-items:center;gap:7px;padding:11px 14px;border-bottom:1px solid #ECE7E8;flex-wrap:wrap",
              )}
            >
              {(v.sUsTabs || []).map((t, $index) => {
                return (
                  <button
                    key={$index}
                    onClick={t.onClick}
                    aria-pressed={t.on}
                    style={css(
                      "border:0;background:" +
                        (t.bg ?? "") +
                        ";color:" +
                        (t.fg ?? "") +
                        ";border-radius:999px;padding:7px 11px;cursor:pointer;font-weight:500;font-size:12px",
                    )}
                  >
                    {display(t.label)}{" "}
                    <span style={css("opacity:.65")}>{display(t.n)}</span>
                  </button>
                );
              })}
              <div style={css("flex:1")} />
              <div
                className="m-search"
                style={css("position:relative;flex:0 1 210px")}
              >
                <span
                  style={css(
                    "position:absolute;left:11px;top:50%;transform:translateY(-50%);font-family:'Material Symbols Rounded';font-size:17px;color:#8A8083;pointer-events:none",
                  )}
                >
                  {translateUi("search")}
                </span>
                <input
                  maxLength={LIMITS.search}
                  className="om-2534aabc88"
                  value={v.sUqV}
                  onChange={v.onSUq}
                  placeholder={translateUi("Nome ou email…")}
                  style={css(
                    "height:35px;width:100%;border:1px solid transparent;background:#F5F2F3;border-radius:999px;padding:0 12px 0 33px;font:inherit;font-size:11px",
                  )}
                />
              </div>
              <div style={css("position:relative")}>
                <select
                  value={v.sUrV}
                  onChange={v.onSUr}
                  style={css(
                    "appearance:none;-webkit-appearance:none;height:35px;border:1px solid #E3DCDE;background:#fff;border-radius:999px;padding:0 30px 0 12px;cursor:pointer;font:inherit;font-size:11px;max-width:210px",
                  )}
                >
                  <option value="all">{translateUi("Todos os papéis")}</option>
                  {(v.roleOpts || []).map((o, $index) => {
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
              <div style={css("position:relative")}>
                <select
                  value={v.sUcV}
                  onChange={v.onSUc}
                  style={css(
                    "appearance:none;-webkit-appearance:none;height:35px;border:1px solid #E3DCDE;background:#fff;border-radius:999px;padding:0 30px 0 12px;cursor:pointer;font:inherit;font-size:11px;max-width:210px",
                  )}
                >
                  <option value="cur">{translateUi("Este centro")}</option>
                  <option value="all">{translateUi("Todos os centros")}</option>
                </select>
                <span
                  style={css(
                    "position:absolute;right:9px;top:50%;transform:translateY(-50%);pointer-events:none;font-family:'Material Symbols Rounded';font-size:16px;color:#6E6668",
                  )}
                >
                  {translateUi("expand_more")}
                </span>
              </div>
            </div>
            <div style={css("overflow-x:auto")}>
              <div className="m-table" style={css("min-width:753px")}>
                {(v.users || []).map((u, $index) => {
                  const v93 = {
                    ...v,
                    u,
                    $index,
                  };
                  return (
                    <div
                      key={$index}
                      className="om-81b864554d m-row m-row-user"
                      role="button"
                      onClick={v93.u.onEdit}
                      style={css(
                        "display:grid;grid-template-columns:minmax(0,2.1fr) 1.1fr minmax(0,2.2fr) 1fr 1fr 67px;gap:11px;align-items:center;padding:11px 18px;border-bottom:1px solid #F4F0F1;cursor:pointer;opacity:" +
                          (v93.u.op ?? "") +
                          ";transition:background .15s ease",
                      )}
                    >
                      <div
                        style={css(
                          "display:flex;align-items:center;gap:11px;min-width:0",
                        )}
                      >
                        <div
                          style={css(
                            "width:32px;height:32px;border-radius:50%;background:" +
                              (v93.u.avBg ?? "") +
                              ";color:" +
                              (v93.u.avFg ?? "") +
                              ";display:grid;place-items:center;font-size:11px;font-weight:600;flex-shrink:0",
                          )}
                        >
                          {v93.u.photo ? (
                            <img
                              src={v93.u.photo}
                              alt=""
                              referrerPolicy="no-referrer"
                              style={css(
                                "width:100%;height:100%;border-radius:50%;object-fit:cover",
                              )}
                            />
                          ) : (
                            display(v93.u.ini)
                          )}
                        </div>
                        <div style={css("min-width:0")}>
                          <div
                            style={css(
                              "font-weight:500;display:flex;align-items:center;gap:5px",
                            )}
                          >
                            {display(v93.u.name)}
                            {v93.u.google ? (
                              <span
                                title={translateUi("Sessão com Google")}
                                style={css("display:inline-flex")}
                              >
                                <span
                                  style={css(
                                    "width:16px;height:16px;border-radius:50%;background:#fff;border:1px solid #E3DCDE;display:inline-grid;place-items:center;font-size:10px;font-weight:700;color:#4285F4;flex-shrink:0;font-family:Arial,sans-serif",
                                  )}
                                >
                                  {translateUi("G")}
                                </span>
                              </span>
                            ) : null}
                          </div>
                          <div
                            style={css(
                              "font-size:11px;color:#6E6668;white-space:nowrap;overflow:hidden;text-overflow:ellipsis",
                            )}
                          >
                            {display(v93.u.email)}
                          </div>
                        </div>
                      </div>
                      <div style={css("display:flex;flex-wrap:wrap;gap:4px")}>
                        {v93.u.roles.map((role) => (
                          <span
                            key={role.name}
                            style={css(
                              "font-size:11px;font-weight:500;padding:3px 8px;border-radius:87px;background:" +
                                role.bg +
                                ";color:" +
                                role.fg +
                                ";white-space:nowrap",
                            )}
                          >
                            {display(role.name)}
                          </span>
                        ))}
                      </div>
                      <div
                        style={css(
                          "display:flex;gap:5px;flex-wrap:wrap;min-width:0",
                        )}
                      >
                        {(v93.u.access || []).map((a, $index) => {
                          const v94 = {
                            ...v93,
                            a,
                            $index,
                          };
                          return (
                            <span
                              key={$index}
                              style={css(
                                "font-size:11px;padding:3px 7px;border-radius:5px;background:#F4F0F1;color:#3D3638",
                              )}
                            >
                              {display(v94.a)}
                            </span>
                          );
                        })}
                      </div>
                      <div style={css("font-size:11px;color:#6E6668")}>
                        {v93.u.last ? (
                          <div>
                            {translateUi("Último login:") + " "}
                            {display(v93.u.last)}
                          </div>
                        ) : null}
                        <div>{display(v93.u.cen)}</div>
                      </div>
                      <div>
                        <span
                          style={css(
                            "font-size:11px;font-weight:500;padding:3px 8px;border-radius:87px;background:" +
                              (v93.u.stBg ?? "") +
                              ";color:" +
                              (v93.u.stFg ?? "") +
                              ";white-space:nowrap",
                          )}
                        >
                          {display(v93.u.stL)}
                        </span>
                      </div>
                      <div className="user-row-actions">
                        {v93.u.canRemove ? (
                          <button
                            className="user-row-remove"
                            onClick={v93.u.onRemove}
                            title={translateUi("Remover do centro")}
                            aria-label={translateUi(
                              "Remover {{name}} do centro",
                              { name: v93.u.name },
                            )}
                          >
                            <span aria-hidden="true">person_remove</span>
                          </button>
                        ) : null}
                        <span aria-hidden="true" className="user-row-chevron">
                          chevron_right
                        </span>
                      </div>
                    </div>
                  );
                })}
                {v.usersEmpty ? (
                  <div
                    style={css("padding:28px;text-align:center;color:#6E6668")}
                  >
                    {translateUi("Nenhum utilizador encontrado.")}
                  </div>
                ) : null}
              </div>
            </div>
          </div>
          {v.hasInv ? (
            <div
              style={css(
                "background:#fff;border:1px solid rgba(31,26,28,.04);border-radius:21px;box-shadow:0 1px 2px rgba(31,26,28,.04),0 11px 28px -12px rgba(31,26,28,.14);overflow:hidden",
              )}
            >
              <div
                style={css(
                  "display:flex;align-items:center;justify-content:space-between;padding:14px 18px;border-bottom:1px solid #ECE7E8;gap:11px;flex-wrap:wrap",
                )}
              >
                <div>
                  <div style={css("font-weight:600;font-size:14px")}>
                    {display(v.invN)}
                  </div>
                  <div style={css("font-size:11px;color:#6E6668")}>
                    {translateUi("Ainda não aceites")}
                  </div>
                </div>
              </div>
              {(v.invList || []).map((item, $index) => {
                return (
                  <div
                    key={$index}
                    style={css(
                      "display:flex;align-items:center;gap:11px;padding:11px 18px;border-bottom:1px solid #F4F0F1;flex-wrap:wrap",
                    )}
                  >
                    <div
                      style={css(
                        "width:32px;height:32px;border-radius:50%;background:#F4F0F1;color:#6E6668;display:grid;place-items:center;flex-shrink:0",
                      )}
                    >
                      <span
                        style={css(
                          "font-family:'Material Symbols Rounded';font-size:17px",
                        )}
                      >
                        {translateUi("mail")}
                      </span>
                    </div>
                    <div style={css("flex:1;min-width:175px")}>
                      <div style={css("font-weight:500")}>
                        {display(item.email)}
                      </div>
                      <div style={css("font-size:11px;color:#6E6668")}>
                        {display(item.name)}
                        {" " + translateUi("·") + " "}
                        {display(item.centre)}
                        {item.sent ? " " + translateUi("·") + " " : null}
                        {display(item.sent)}
                      </div>
                      {item.turmas.length ? (
                        <div
                          style={css(
                            "display:flex;gap:5px;flex-wrap:wrap;margin-top:5px",
                          )}
                        >
                          {item.turmas.map((turma) => (
                            <span
                              key={turma}
                              style={css(
                                "font-size:11px;padding:3px 7px;border-radius:5px;background:#F4F0F1;color:#3D3638",
                              )}
                            >
                              {display(turma)}
                            </span>
                          ))}
                        </div>
                      ) : null}
                    </div>
                    <span
                      style={css(
                        "font-size:11px;font-weight:500;padding:3px 8px;border-radius:87px;background:" +
                          (item.rBg ?? "") +
                          ";color:" +
                          (item.rFg ?? "") +
                          ";white-space:nowrap",
                      )}
                    >
                      {display(item.role)}
                    </span>
                    <div style={css("display:flex;gap:2px")}>
                      {item.onTurmas ? (
                        <button
                          className="om-e899c3875b"
                          onClick={item.onTurmas}
                          title={translateUi("Gerir turmas")}
                          aria-label={translateUi("Gerir turmas de {{name}}", {
                            name: item.email,
                          })}
                          style={css(
                            "border:0;background:transparent;width:30px;height:30px;border-radius:50%;cursor:pointer;display:grid;place-items:center;color:#6E6668;flex-shrink:0;transition:all .15s ease",
                          )}
                        >
                          <span
                            aria-hidden="true"
                            style={css(
                              "font-family:'Material Symbols Rounded';font-size:17px",
                            )}
                          >
                            co_present
                          </span>
                        </button>
                      ) : null}
                      <button
                        className="om-e899c3875b"
                        onClick={item.onCopy}
                        title={translateUi("Copiar link")}
                        style={css(
                          "border:0;background:transparent;width:30px;height:30px;border-radius:50%;cursor:pointer;display:grid;place-items:center;color:#6E6668;flex-shrink:0;transition:all .15s ease",
                        )}
                      >
                        <span
                          style={css(
                            "font-family:'Material Symbols Rounded';font-size:17px",
                          )}
                        >
                          {translateUi("link")}
                        </span>
                      </button>
                      {item.canManage ? (
                        <>
                          <button
                            className="om-e899c3875b"
                            onClick={item.onResend}
                            disabled={item.busy}
                            title={translateUi(item.sendL)}
                            aria-label={translateUi(item.sendL)}
                            style={css(
                              "border:0;background:transparent;width:30px;height:30px;border-radius:50%;cursor:pointer;display:grid;place-items:center;color:#6E6668;flex-shrink:0;transition:all .15s ease;opacity:" +
                                (item.busy ? ".4" : "1"),
                            )}
                          >
                            <span
                              style={css(
                                "font-family:'Material Symbols Rounded';font-size:17px",
                              )}
                            >
                              {translateUi("send")}
                            </span>
                          </button>
                          <button
                            className="om-ec4fb52db1"
                            onClick={item.onRevoke}
                            title={translateUi("Revogar convite")}
                            aria-label={translateUi("Revogar convite")}
                            style={css(
                              "border:0;background:transparent;width:30px;height:30px;border-radius:50%;cursor:pointer;display:grid;place-items:center;color:#6E6668;flex-shrink:0;transition:all .15s ease",
                            )}
                          >
                            <span
                              style={css(
                                "font-family:'Material Symbols Rounded';font-size:17px",
                              )}
                            >
                              {translateUi("cancel")}
                            </span>
                          </button>
                        </>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : null}
        </>
      ) : null}
      {v.setRoles ? (
        <>
          <div
            style={css(
              "display:grid;grid-template-columns:repeat(auto-fill,minmax(201px,1fr));gap:12px",
            )}
          >
            {(v.roleCards || []).map((r, $index) => {
              return (
                <div
                  key={$index}
                  style={css(
                    "background:#fff;border:1px solid rgba(31,26,28,.04);border-radius:21px;box-shadow:0 1px 2px rgba(31,26,28,.04),0 11px 28px -12px rgba(31,26,28,.14);padding:16px;display:flex;flex-direction:column;gap:7px",
                  )}
                >
                  <div
                    style={css(
                      "display:flex;align-items:center;gap:7px;justify-content:space-between",
                    )}
                  >
                    <span
                      style={css(
                        "font-size:11px;font-weight:500;padding:3px 8px;border-radius:87px;background:" +
                          (r.bg ?? "") +
                          ";color:" +
                          (r.fg ?? "") +
                          ";white-space:nowrap",
                      )}
                    >
                      {display(r.name)}
                    </span>
                    {r.system ? (
                      <span
                        title={translateUi("Papel do sistema")}
                        style={css(
                          "font-size:10px;color:#8A8083;display:inline-flex;align-items:center;gap:3px",
                        )}
                      >
                        <span
                          style={css(
                            "font-family:'Material Symbols Rounded';font-size:12px",
                          )}
                        >
                          {translateUi("lock")}
                        </span>
                        {translateUi("Sistema")}
                      </span>
                    ) : null}
                  </div>
                  <div
                    style={css(
                      "font-size:11px;color:#4A4245;flex:1;text-wrap:pretty",
                    )}
                  >
                    {display(r.desc)}
                  </div>
                  <div
                    style={css(
                      "display:flex;align-items:center;justify-content:space-between;gap:5px;padding-top:7px;border-top:1px solid #F4F0F1",
                    )}
                  >
                    <span style={css("font-size:11px;color:#6E6668")}>
                      {display(r.n)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
          <div
            style={css(
              "background:#fff;border:1px solid rgba(31,26,28,.04);border-radius:21px;box-shadow:0 1px 2px rgba(31,26,28,.04),0 11px 28px -12px rgba(31,26,28,.14);overflow:hidden",
            )}
          >
            <div
              style={css(
                "display:flex;align-items:center;justify-content:space-between;padding:14px 18px;border-bottom:1px solid #ECE7E8;gap:11px;flex-wrap:wrap",
              )}
            >
              <div>
                <div style={css("font-weight:600;font-size:14px")}>
                  {translateUi("Permissões por módulo")}
                </div>
                <div style={css("font-size:11px;color:#6E6668")}>
                  {translateUi(
                    "Os papéis e permissões são fixos e funcionam como âmbitos da API. “Turmas atribuídas” — vê apenas estudantes, presenças e avaliações das turmas que lhe foram atribuídas.",
                  )}
                </div>
              </div>
            </div>
            <div style={css("overflow-x:auto")}>
              <div className="m-table" style={css("min-width:665px")}>
                <div
                  className="m-head-plain"
                  style={css(
                    "display:grid;grid-template-columns:" +
                      (v.roleCols ?? "") +
                      ";gap:11px;padding:11px 18px;font-size:11px;font-weight:600;color:#6E6668;letter-spacing:.04em;text-transform:uppercase;background:#FBFAFA;border-bottom:1px solid #ECE7E8",
                  )}
                >
                  <div>{translateUi("Módulo")}</div>
                  {(v.roleCards || []).map((r, $index) => {
                    return <div key={$index}>{display(r.name)}</div>;
                  })}
                </div>
                {(v.permRows || []).map((p, $index) => {
                  const v98 = {
                    ...v,
                    p,
                    $index,
                  };
                  return (
                    <div
                      key={$index}
                      className="m-row m-row-permission"
                      style={css(
                        "display:grid;grid-template-columns:" +
                          (v98.roleCols ?? "") +
                          ";gap:11px;padding:7px 18px;border-bottom:1px solid #F4F0F1;align-items:center",
                      )}
                    >
                      <div style={css("font-weight:500")}>
                        {display(v98.p.label)}
                      </div>
                      {(v98.p.cells || []).map((c, $index) => {
                        const v99 = {
                          ...v98,
                          c,
                          $index,
                        };
                        return (
                          <div
                            key={$index}
                            data-m-label={display(v.roleCards[$index]?.name)}
                          >
                            {v99.c.locked ? (
                              <span
                                style={css(
                                  "display:inline-flex;align-items:center;gap:4px;font-size:11px;font-weight:500;padding:4px 9px;border-radius:87px;background:" +
                                    (v99.c.bg ?? "") +
                                    ";color:" +
                                    (v99.c.fg ?? "") +
                                    "",
                                )}
                              >
                                <span
                                  style={css(
                                    "font-family:'Material Symbols Rounded';font-size:11px",
                                  )}
                                >
                                  {translateUi("lock")}
                                </span>
                                {display(v99.c.t)}
                              </span>
                            ) : null}
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </>
      ) : null}
      {v.setProfs ? (
        <>
          {v.hasFreeT ? (
            <div
              style={css(
                "background:#fff;border:1px solid rgba(31,26,28,.04);border-radius:21px;box-shadow:0 1px 2px rgba(31,26,28,.04),0 11px 28px -12px rgba(31,26,28,.14);overflow:hidden;border:1px solid #F7D9A8",
              )}
            >
              <div
                style={css(
                  "display:flex;align-items:center;gap:9px;padding:12px 18px;background:#FFF8EC;border-bottom:1px solid #F7E3C2",
                )}
              >
                <span
                  style={css(
                    "font-family:'Material Symbols Rounded';font-size:18px;color:#8A4B00",
                  )}
                >
                  {translateUi("warning")}
                </span>
                <div style={css("font-weight:600;color:#7A4A00")}>
                  {translateUi("Turmas sem professor")}
                </div>
              </div>
              {(v.freeT || []).map((t, $index) => {
                const v101 = {
                  ...v,
                  t,
                  $index,
                };
                return (
                  <div
                    key={$index}
                    style={css(
                      "display:flex;align-items:center;gap:11px;padding:9px 18px;border-bottom:1px solid #F4F0F1;flex-wrap:wrap",
                    )}
                  >
                    <div style={css("flex:1;min-width:158px")}>
                      <div style={css("font-weight:500")}>
                        {display(v101.t.label)}
                      </div>
                      <div style={css("font-size:11px;color:#6E6668")}>
                        {display(v101.t.sub)}
                      </div>
                    </div>
                    <div style={css("position:relative")}>
                      <select
                        value=""
                        onChange={v101.t.onPick}
                        style={css(
                          "appearance:none;-webkit-appearance:none;height:35px;border:1px solid #E3DCDE;background:#fff;border-radius:999px;padding:0 30px 0 12px;cursor:pointer;font:inherit;font-size:11px;max-width:210px",
                        )}
                      >
                        <option value="">
                          {translateUi("Atribuir professor…")}
                        </option>
                        {(v101.t.profs || []).map((n, $index) => {
                          const v102 = {
                            ...v101,
                            n,
                            $index,
                          };
                          return (
                            <option key={v102.n.id} value={v102.n.id}>
                              {display(v102.n.name)} · {display(v102.n.email)}
                              {v102.n.pending
                                ? " · " + translateUi("convite pendente")
                                : ""}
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
                  </div>
                );
              })}
            </div>
          ) : null}
          <div
            style={css(
              "display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,298px),1fr));gap:12px",
            )}
          >
            {(v.profRows || []).map((p, $index) => {
              const v103 = {
                ...v,
                p,
                $index,
              };
              return (
                <div
                  key={$index}
                  style={css(
                    "background:#fff;border:1px solid rgba(31,26,28,.04);border-radius:21px;box-shadow:0 1px 2px rgba(31,26,28,.04),0 11px 28px -12px rgba(31,26,28,.14);padding:16px;display:flex;flex-direction:column;gap:11px",
                  )}
                >
                  <div style={css("display:flex;align-items:center;gap:11px")}>
                    <div
                      style={css(
                        "width:35px;height:35px;border-radius:50%;background:" +
                          (v103.p.avBg ?? "") +
                          ";color:" +
                          (v103.p.avFg ?? "") +
                          ";display:grid;place-items:center;font-size:11px;font-weight:600;flex-shrink:0",
                      )}
                    >
                      {display(v103.p.ini)}
                    </div>
                    <div style={css("flex:1;min-width:0")}>
                      <div style={css("font-weight:600")}>
                        {display(v103.p.name)}
                      </div>
                      <div
                        style={css(
                          "font-size:11px;color:#6E6668;white-space:nowrap;overflow:hidden;text-overflow:ellipsis",
                        )}
                      >
                        {display(v103.p.email)}
                      </div>
                      {v103.p.tag ? (
                        <span
                          style={css(
                            "display:inline-block;margin-top:5px;font-size:11px;font-weight:500;padding:3px 8px;border-radius:87px;white-space:nowrap;" +
                              (v103.p.pending
                                ? "background:#FFF0D9;color:#8A4B00"
                                : "background:#FDECEF;color:#B50F35"),
                          )}
                        >
                          {translateUi(v103.p.tag)}
                        </span>
                      ) : null}
                    </div>
                    <div
                      style={css(
                        "text-align:right;font-size:11px;color:#6E6668",
                      )}
                    >
                      <div
                        style={css(
                          "font-weight:600;color:#1F1A1C;font-size:12px",
                        )}
                      >
                        {display(v103.p.nT)}
                      </div>
                      {display(v103.p.nS)}
                    </div>
                  </div>
                  <div
                    style={css("display:flex;flex-direction:column;gap:5px")}
                  >
                    {(v103.p.turmas || []).map((t, $index) => {
                      const v104 = {
                        ...v103,
                        t,
                        $index,
                      };
                      return (
                        <div
                          key={$index}
                          style={css(
                            "display:flex;align-items:center;gap:7px;padding:5px 5px 5px 11px;border-radius:11px;background:#FBF8F8",
                          )}
                        >
                          <div style={css("flex:1;min-width:0")}>
                            <div style={css("font-size:11px;font-weight:500")}>
                              {display(v104.t.label)}
                            </div>
                            <div style={css("font-size:11px;color:#6E6668")}>
                              {display(v104.t.sub)}
                            </div>
                          </div>
                          <button
                            className="om-ec4fb52db1"
                            onClick={v104.t.onRemove}
                            title={translateUi("Remover turma")}
                            style={css(
                              "border:0;background:transparent;width:30px;height:30px;border-radius:50%;cursor:pointer;display:grid;place-items:center;color:#6E6668;flex-shrink:0;transition:all .15s ease",
                            )}
                          >
                            <span
                              style={css(
                                "font-family:'Material Symbols Rounded';font-size:16px",
                              )}
                            >
                              {translateUi("close")}
                            </span>
                          </button>
                        </div>
                      );
                    })}
                    {v103.p.none ? (
                      <div
                        style={css(
                          "font-size:11px;color:#8A8083;padding:5px 0",
                        )}
                      >
                        {translateUi("Sem turmas atribuídas.")}
                      </div>
                    ) : null}
                  </div>
                  <button
                    className="om-68465076a1 om-121e9873ad"
                    onClick={v103.p.onAssign}
                    style={css(
                      "background:#fff;color:#1F1A1C;border:1px solid #E7E1E2;border-radius:999px;font-weight:500;padding:8px 12px;font-size:11px;align-self:flex-start;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:5px;transition:all .2s cubic-bezier(.2,.8,.2,1)",
                    )}
                  >
                    <span
                      style={css(
                        "font-family:'Material Symbols Rounded';font-size:16px",
                      )}
                    >
                      {translateUi("edit_calendar")}
                    </span>
                    {translateUi("Gerir turmas")}
                  </button>
                </div>
              );
            })}
          </div>
        </>
      ) : null}
      {v.setCatalog ? (
        <div
          style={css(
            "display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,263px),1fr));gap:12px",
          )}
        >
          {[
            {
              title: "Cursos",
              items: v.catalogCourses,
              add: v.addCourse,
              edit: v.editCatalogCourse,
              action: "Registar curso",
              empty: "Nenhum curso registado neste centro.",
            },
            {
              title: "Salas",
              items: v.catalogRooms,
              add: v.addRoom,
              edit: v.editCatalogRoom,
              action: "Registar sala",
              empty: "Nenhuma sala registada neste centro.",
            },
          ].map((section) => (
            <div
              key={section.title}
              style={css(
                "background:#fff;border:1px solid #ECE7E8;border-radius:21px;padding:18px;display:flex;flex-direction:column;gap:12px",
              )}
            >
              <div
                style={css(
                  "display:flex;justify-content:space-between;align-items:center;gap:9px;flex-wrap:wrap",
                )}
              >
                <div>
                  <div style={css("font-size:14px;font-weight:600")}>
                    {translateUi(section.title)}
                  </div>
                  <div style={css("font-size:11px;color:#6E6668")}>
                    {display(v.catalogCentre)}
                  </div>
                </div>
                <button
                  onClick={section.add}
                  style={css(
                    "border:0;background:#D9123F;color:#fff;border-radius:999px;padding:8px 12px;cursor:pointer;font:inherit;font-size:11px;font-weight:500",
                  )}
                >
                  {translateUi(section.action)}
                </button>
              </div>
              {section.items.length ? (
                section.items.map((item) => (
                  <div
                    key={item.id}
                    style={css(
                      "border-top:1px solid #F4F0F1;padding-top:9px;display:flex;justify-content:space-between;gap:7px;flex-wrap:wrap;font-size:12px",
                    )}
                  >
                    <span>{display(item.name)}</span>
                    {"detail" in item && item.detail ? (
                      <span style={css("color:#6E6668")}>
                        {display(item.detail)}
                      </span>
                    ) : null}
                    {"tests" in item ? (
                      <span
                        data-testid="course-plan"
                        style={css(
                          "flex-basis:100%;color:#6E6668;font-size:11px",
                        )}
                      >
                        {display(item.tests)}
                      </span>
                    ) : null}
                    {"capacity" in item ? (
                      <span style={css("color:#6E6668")}>
                        {translateUi("Capacidade")}:{" "}
                        {display(item.capacity ?? "—")}
                      </span>
                    ) : null}
                    <div style={css("display:flex;gap:7px;margin-left:auto")}>
                      <button
                        onClick={() => section.edit(item.id)}
                        style={css(
                          "border:0;background:transparent;color:#D9123F;cursor:pointer;font:inherit",
                        )}
                      >
                        {translateUi("Editar")}
                      </button>
                      {"configureTests" in item ? (
                        <button
                          onClick={item.configureTests}
                          style={css(
                            "border:0;background:transparent;color:#D9123F;cursor:pointer;font:inherit",
                          )}
                        >
                          {translateUi("Avaliações")}
                        </button>
                      ) : null}
                      {"canDelete" in item ? (
                        <button
                          onClick={() => v.deleteCatalogCourse(item.id)}
                          disabled={!item.canDelete}
                          title={
                            item.canDelete
                              ? ""
                              : translateUi(
                                  "Não é possível eliminar um curso com turmas",
                                )
                          }
                          style={css(
                            "border:0;background:transparent;color:#D9123F;cursor:pointer;font:inherit;opacity:" +
                              (item.canDelete ? "1" : ".4"),
                          )}
                        >
                          {translateUi("Eliminar")}
                        </button>
                      ) : null}
                    </div>
                  </div>
                ))
              ) : (
                <div style={css("font-size:11px;color:#6E6668")}>
                  {translateUi(section.empty)}
                </div>
              )}
            </div>
          ))}
        </div>
      ) : null}
      {v.setEnrolment ? (
        <>
          <div
            style={css(
              "background:#fff;border:1px solid #ECE7E8;border-radius:21px;padding:18px;display:flex;flex-direction:column;gap:5px;max-width:665px",
            )}
          >
            <div style={css("font-size:14px;font-weight:600")}>
              {translateUi("Matrícula")}
            </div>
            <div style={css("font-size:11px;color:#6E6668")}>
              {display(v.enrolCentre)}
            </div>
            <div
              style={css(
                "display:flex;align-items:center;gap:14px;padding:14px 0 4px;margin-top:7px;border-top:1px solid #F1ECED",
              )}
            >
              <span
                aria-hidden="true"
                style={css(
                  "width:39px;height:39px;border-radius:12px;display:grid;place-items:center;background:#FDECEF;color:#B50F35;font-family:'Material Symbols Rounded';font-size:19px;flex-shrink:0",
                )}
              >
                id_card
              </span>
              <div style={css("flex:1;min-width:0")}>
                <div
                  id="enrol-capture-label"
                  style={css("font-size:12px;font-weight:600")}
                >
                  {translateUi("Captura de documento e fotografia")}
                </div>
                <div
                  style={css(
                    "font-size:11px;color:#6E6668;margin-top:2px;text-wrap:pretty",
                  )}
                >
                  {v.enrolCapture
                    ? translateUi(
                        "A matrícula começa por fotografar o documento de identificação (lido automaticamente) e o estudante.",
                      )
                    : translateUi(
                        "Desactivada · a matrícula começa directamente pelos dados pessoais.",
                      )}
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={v.enrolCapture}
                aria-labelledby="enrol-capture-label"
                data-testid="enrol-capture-toggle"
                disabled={!v.enrolCanEdit}
                title={
                  v.enrolCanEdit
                    ? undefined
                    : translateUi("Apenas o Gestor principal pode alterar")
                }
                onClick={v.toggleEnrolCapture}
                style={css(
                  "position:relative;width:42px;height:25px;border-radius:999px;border:0;flex-shrink:0;transition:background .2s ease;background:" +
                    (v.enrolCapture ? "#D9123F" : "#D6CCCF") +
                    ";cursor:" +
                    (v.enrolCanEdit ? "pointer" : "not-allowed") +
                    ";opacity:" +
                    (v.enrolCanEdit ? "1" : ".55"),
                )}
              >
                <span
                  style={css(
                    "position:absolute;top:3px;left:" +
                      (v.enrolCapture ? "20px" : "3px") +
                      ";width:19px;height:19px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(31,26,28,.3);transition:left .2s cubic-bezier(.2,.8,.2,1)",
                  )}
                />
              </button>
            </div>
            <div
              style={css(
                "display:flex;gap:11px;flex-wrap:wrap;padding:14px 0 6px;margin-top:7px;border-top:1px solid #F1ECED",
              )}
            >
              <NumberField
                label="Taxa de matrícula anual (MT)"
                hint="Cobrada por cada ano em que o estudante é matriculado."
                value={v.enrolFee}
                min={0}
                max={100000}
                step={0.01}
                disabled={!v.enrolCanEdit}
                onSave={v.saveEnrolFee}
                testId="enrol-fee"
              />
            </div>
          </div>
          {v.ts ? <TuitionSettings ts={v.ts} /> : null}
          {v.ri ? <ReceiptIssuerSettings ri={v.ri} /> : null}
          {v.rds ? <ReceiptDeliverySettings rds={v.rds} /> : null}
        </>
      ) : null}
      {v.setCertificates && v.certs ? (
        <CertificateSettings cs={v.certs} />
      ) : null}
    </div>
  ) : null;
}
