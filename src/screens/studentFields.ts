import { ADULT_AGE, LIMITS, ageOn, localTodayIso } from "../data/inputRules.ts";

export const STUDENT_FIELD_MAX = {
  first: LIMITS.studentNamePart,
  last: LIMITS.studentNamePart,
  gender: 9,
  birth: 10,
  bi: LIMITS.identityDocument,
  biValid: 10,
  birthplace: LIMITS.centreCity,
  phone: LIMITS.studentPhone,
  email: LIMITS.studentEmail,
  address: LIMITS.studentAddress,
  gName: LIMITS.userName,
  gRel: 40,
  gPhone: LIMITS.studentPhone,
};

export const STUDENT_FIELD_TYPE = {
  phone: "tel",
  gPhone: "tel",
  email: "email",
};

export const STUDENT_FIELD_ICON = {
  phone: "whatsapp",
  gPhone: "whatsapp",
  email: "mail",
};

export const STUDENT_FIELD_TEXT: Record<string, [string, string]> = {
  first: ["Nomes", "Ex.: Ana Maria"],
  last: ["Apelido", "Ex.: Macamo"],
  gender: ["Género", "Feminino / Masculino"],
  birth: ["Data de nascimento", "dd/mm/aaaa"],
  bi: ["Nº do BI", "000000000000A"],
  biValid: ["Validade do BI", "dd/mm/aaaa"],
  birthplace: ["Naturalidade", "Cidade, Província"],
  phone: ["Telefone", "84 000 0000"],
  email: ["Email", "nome@email.com"],
  address: ["Morada", ""],
  gName: ["Nome do encarregado", "Nome completo"],
  gRel: ["Parentesco", "Mãe, pai, tio…"],
  gPhone: ["Telefone do encarregado", "84 000 0000"],
};

export const STUDENT_PERSONAL_KEYS = [
  "first",
  "last",
  "gender",
  "birth",
  "bi",
  "biValid",
  "birthplace",
];
export const STUDENT_CONTACT_KEYS = ["phone", "email"];
export const STUDENT_GUARDIAN_KEYS = ["gName", "gRel", "gPhone"];

const NAT: Array<[string, string[]]> = [
  ["Maputo Cidade", ["Maputo"]],
  [
    "Maputo Província",
    ["Matola", "Boane", "Marracuene", "Namaacha", "Manhiça"],
  ],
  ["Gaza", ["Xai-Xai", "Chókwè", "Chibuto"]],
  ["Inhambane", ["Inhambane", "Maxixe", "Vilankulo"]],
  ["Sofala", ["Beira", "Dondo", "Nhamatanda"]],
  ["Manica", ["Chimoio", "Manica", "Gondola"]],
  ["Tete", ["Tete", "Moatize"]],
  ["Zambézia", ["Quelimane", "Mocuba", "Gurúè"]],
  ["Nampula", ["Nampula", "Nacala", "Angoche", "Ilha de Moçambique"]],
  ["Niassa", ["Lichinga", "Cuamba"]],
  ["Cabo Delgado", ["Pemba", "Montepuez"]],
];

export const NATURALITY_GROUPS = NAT.map(([prov, cs]) => ({
  prov,
  cities: cs.map((c) => ({
    v: c + ", " + prov.replace(" Cidade", "").replace(" Província", ""),
    label: c,
  })),
}));

/** A form field (label, limits, value) of the student's personal data. */
export function studentField(
  key: string,
  value: unknown,
  onChange: (event: any) => void,
) {
  const [label, ph] = STUDENT_FIELD_TEXT[key];
  return {
    key,
    label,
    ph,
    max: STUDENT_FIELD_MAX[key],
    type: STUDENT_FIELD_TYPE[key] || "text",
    icon: STUDENT_FIELD_ICON[key] || "",
    value: value == null ? "" : String(value),
    onChange,
  };
}

/** Age from an ISO date of birth: the guardian is asked only for minors. */
export function studentAge(birthIso: unknown) {
  const age = ageOn(birthIso, localTodayIso());
  const minor = age !== null && age < ADULT_AGE;
  return {
    age,
    minor,
    has: age !== null && age >= 0,
    label:
      age === null
        ? ""
        : age + " anos" + (minor ? " · menor, exige encarregado" : ""),
    fg: minor ? "#8A4B00" : "#6E6668",
    guardNote: minor
      ? "· obrigatório — estudante menor de idade (" + age + " anos)"
      : "· obrigatório para menores de 18 anos",
  };
}
