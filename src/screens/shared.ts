// Values shared by the view model (logic.ts) and the per-screen view builders.

export const TODAY_ISO = "2026-10-01";
// Identity documents are OCR-read; heavier JPEG compression loses characters.
export const DOCUMENT_JPEG_QUALITY = 0.95;

export const BLANK_COURSE = {
  id: "",
  name: "—",
  price: 0,
  unit: "/mês",
  dur: "",
  levels: "",
  icon: "school",
};

export const BLANK_TURMA = {
  id: "",
  sd: "",
  ed: "",
  course: "",
  name: "—",
  time: "",
  days: "",
  prof: "",
  room: "",
  cap: 0,
  n: 0,
  start: "",
  end: "",
};

export const BLANK_STUDENT = {
  id: "",
  name: "",
  code: "",
  g: "",
  birth: "",
  phone: "",
  email: "",
  addr: "",
  bi: "",
  turmas: [],
  status: "ok",
};
