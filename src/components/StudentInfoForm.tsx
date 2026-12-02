import { useTranslation } from "react-i18next";
import { css } from "../style.ts";
import { display } from "./render.ts";
import { ContactIcon } from "./ContactIcon.tsx";

const LABEL = "font-size:11px;color:#4A4245";
const INPUT =
  "height:40px;border:1px solid transparent;border-radius:12px;padding:0 11px;width:100%;font:inherit;transition:all .18s ease;background:";
const SELECT =
  ";appearance:none;-webkit-appearance:none;padding-right:33px;cursor:pointer";

function Field({ f, grow = "1 1 175px", bg = "#F5F2F3", required = false }) {
  return (
    <label
      style={css(
        "display:flex;flex-direction:column;gap:5px;min-width:0;flex:" + grow,
      )}
    >
      <span style={css(LABEL)}>
        {display(f.label)}
        {required ? " *" : ""}
      </span>
      <span style={css("position:relative;display:block")}>
        {f.icon ? <ContactIcon kind={f.icon} /> : null}
        <input
          data-testid={"edit-" + f.key}
          type={f.type}
          maxLength={f.max}
          className="om-af5a0dda1a om-085f976b12"
          value={f.value}
          onChange={f.onChange}
          placeholder={f.ph}
          style={css(INPUT + bg + (f.icon ? ";padding:0 35px" : ""))}
        />
      </span>
    </label>
  );
}

function Chevron() {
  const { t: translateUi } = useTranslation();
  return (
    <span
      style={css(
        "position:absolute;right:11px;top:50%;transform:translateY(-50%);pointer-events:none;font-family:'Material Symbols Rounded';font-size:18px;color:#6E6668",
      )}
    >
      {translateUi("expand_more")}
    </span>
  );
}

function Section({ icon, title, children }) {
  const { t: translateUi } = useTranslation();
  return (
    <div style={css("display:flex;flex-direction:column;gap:11px")}>
      <div
        style={css(
          "display:flex;align-items:center;gap:7px;font-size:13px;font-weight:600",
        )}
      >
        <span
          aria-hidden="true"
          style={css(
            "font-family:'Material Symbols Rounded';font-size:18px;color:#D9123F",
          )}
        >
          {icon}
        </span>
        {translateUi(title)}
      </div>
      {children}
    </div>
  );
}

/** Fields of the "Editar dados pessoais" dialog, grouped like the enrolment. */
export function StudentInfoForm({ v }) {
  const { t: translateUi } = useTranslation();
  const fp = v.eiPersonal || {};
  if (!fp.first) return null;
  const natGroups = v.natGroups || [];
  const place = fp.birthplace.value;
  const placeListed =
    !place ||
    place === "Estrangeiro" ||
    natGroups.some((group) => group.cities.some((city) => city.v === place));
  return (
    <div style={css("display:flex;flex-direction:column;gap:18px")}>
      <Section icon="badge" title="Dados pessoais">
        <div style={css("display:flex;gap:12px;flex-wrap:wrap")}>
          <Field f={fp.first} grow="3 1 210px" required />
          <Field f={fp.last} grow="2 1 150px" required />
        </div>
        <div style={css("display:flex;gap:12px;flex-wrap:wrap")}>
          <label
            style={css(
              "display:flex;flex-direction:column;gap:5px;min-width:0;flex:1 1 140px",
            )}
          >
            <span style={css(LABEL)}>{display(fp.gender.label)}</span>
            <span style={css("position:relative;display:block")}>
              <select
                data-testid="edit-gender"
                className="om-af5a0dda1a om-085f976b12"
                value={fp.gender.value}
                onChange={fp.gender.onChange}
                style={css(INPUT + "#F5F2F3" + SELECT)}
              >
                <option value="">{translateUi("Seleccione…")}</option>
                <option value="Feminino">{translateUi("Feminino")}</option>
                <option value="Masculino">{translateUi("Masculino")}</option>
              </select>
              <Chevron />
            </span>
          </label>
          <label
            style={css(
              "display:flex;flex-direction:column;gap:5px;min-width:0;flex:1 1 150px",
            )}
          >
            <span style={css(LABEL)}>{display(fp.birth.label)}</span>
            <input
              data-testid="edit-birth"
              type="date"
              className="om-af5a0dda1a om-085f976b12"
              value={fp.birth.value}
              onChange={fp.birth.onChange}
              max={v.eiMaxBirth}
              style={css(INPUT + "#F5F2F3")}
            />
            {v.eiAgeHas ? (
              <span style={css("font-size:11px;color:" + v.eiAgeFg)}>
                {display(v.eiAgeL)}
              </span>
            ) : null}
          </label>
        </div>
        <div style={css("display:flex;gap:12px;flex-wrap:wrap")}>
          <label
            style={css(
              "display:flex;flex-direction:column;gap:5px;min-width:0;flex:1.4 1 190px",
            )}
          >
            <span style={css(LABEL)}>{display(fp.birthplace.label)}</span>
            <span style={css("position:relative;display:block")}>
              <select
                data-testid="edit-birthplace"
                className="om-af5a0dda1a om-085f976b12"
                value={place}
                onChange={fp.birthplace.onChange}
                style={css(INPUT + "#F5F2F3" + SELECT)}
              >
                <option value="">{translateUi("Seleccione…")}</option>
                {natGroups.map((group) => (
                  <optgroup key={group.prov} label={group.prov}>
                    {group.cities.map((city) => (
                      <option key={city.v} value={city.v}>
                        {display(city.label)}
                      </option>
                    ))}
                  </optgroup>
                ))}
                <option value="Estrangeiro">
                  {translateUi("Estrangeiro")}
                </option>
                {placeListed ? null : (
                  <option value={place}>{display(place)}</option>
                )}
              </select>
              <Chevron />
            </span>
          </label>
          <Field f={fp.bi} grow="1 1 170px" />
        </div>
      </Section>
      <Section icon="contact_phone" title="Contacto">
        <div style={css("display:flex;gap:12px;flex-wrap:wrap")}>
          {(v.eiContact || []).map((f) => (
            <Field key={f.key} f={f} />
          ))}
        </div>
        <label style={css("display:flex;flex-direction:column;gap:5px")}>
          <span style={css(LABEL)}>{display(v.eiAddr.label)}</span>
          <textarea
            data-testid="edit-address"
            maxLength={v.eiAddr.max}
            className="om-af5a0dda1a om-085f976b12"
            value={v.eiAddr.value}
            onChange={v.eiAddr.onChange}
            rows={2}
            placeholder={translateUi(
              "Bairro, quarteirão, rua, nº da casa e ponto de referência",
            )}
            style={css(
              "border:1px solid transparent;background:#F5F2F3;border-radius:12px;padding:11px;width:100%;resize:vertical;font:inherit;line-height:1.45;transition:all .18s ease",
            )}
          />
        </label>
      </Section>
      {v.eiMinor ? (
        <div
          data-testid="profile-guardian-section"
          style={css(
            "display:flex;flex-direction:column;gap:11px;padding:14px;border-radius:14px;background:#FFF8E8",
          )}
        >
          <div
            style={css(
              "display:flex;align-items:center;gap:7px;font-size:13px;font-weight:600;flex-wrap:wrap",
            )}
          >
            <span
              aria-hidden="true"
              style={css(
                "font-family:'Material Symbols Rounded';font-size:18px;color:#D9123F",
              )}
            >
              family_restroom
            </span>
            {translateUi("Encarregado de educação")}
            <span style={css("font-size:11px;font-weight:400;color:#6E6668")}>
              {display(v.eiGuardNote)}
            </span>
          </div>
          <div
            data-testid="profile-guardian-note"
            style={css("font-size:11px;color:#8A4B00")}
          >
            {translateUi(
              "Estudante menor de idade: o nome e o telefone do encarregado de educação são obrigatórios.",
            )}
          </div>
          <div style={css("display:flex;gap:12px;flex-wrap:wrap")}>
            {(v.eiGuard || []).map((f) => (
              <Field key={f.key} f={f} bg="#fff" required={f.key !== "gRel"} />
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
