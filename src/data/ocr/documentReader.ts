// Reads identity documents from OCR output. Ported from the former Go
// backend (adapters/tesseract/document_reader.go): Tesseract TSV is grouped
// into lines, Mozambican BI fields are found by their bilingual labels, and
// fields that the full-page pass misses are re-read from cropped regions.

export type Rect = { x0: number; y0: number; x1: number; y1: number };
export type OcrLine = { text: string; bounds: Rect | null };
export type OcrPage = {
  text: string;
  lines: OcrLine[];
  confidence: number;
  words: number;
};

/** One page image the reader can OCR, whole or cropped, with a page segmentation mode. */
export type PageImage = {
  width: number;
  height: number;
  recognize(psm: string, crop?: Rect): Promise<OcrPage>;
};

export type DocumentFields = {
  first_name: string | null;
  last_name: string | null;
  gender: string | null;
  birth_date: string | null;
  birthplace: string | null;
  document_number: string | null;
  valid_until: string | null;
  height: string | null;
  address: string | null;
  issued_on: string | null;
  issued_in: string | null;
  marital_status: string | null;
  father_name: string | null;
  mother_name: string | null;
  card_serial: string | null;
};

export const emptyFields = (): DocumentFields => ({
  first_name: null,
  last_name: null,
  gender: null,
  birth_date: null,
  birthplace: null,
  document_number: null,
  valid_until: null,
  height: null,
  address: null,
  issued_on: null,
  issued_in: null,
  marital_status: null,
  father_name: null,
  mother_name: null,
  card_serial: null,
});

export const countFields = (fields: DocumentFields) =>
  Object.values(fields).filter((value) => value !== null).length;

// ---------------------------------------------------------------------------
// Geometry
// ---------------------------------------------------------------------------

export const rect = (x0: number, y0: number, x1: number, y1: number): Rect => ({
  x0: Math.min(x0, x1),
  y0: Math.min(y0, y1),
  x1: Math.max(x0, x1),
  y1: Math.max(y0, y1),
});
const dx = (r: Rect) => r.x1 - r.x0;
const dy = (r: Rect) => r.y1 - r.y0;
const isEmpty = (r: Rect | null): r is null =>
  !r || r.x1 <= r.x0 || r.y1 <= r.y0;
const union = (a: Rect, b: Rect) =>
  rect(
    Math.min(a.x0, b.x0),
    Math.min(a.y0, b.y0),
    Math.max(a.x1, b.x1),
    Math.max(a.y1, b.y1),
  );
export const intersect = (a: Rect, b: Rect): Rect | null => {
  const r = {
    x0: Math.max(a.x0, b.x0),
    y0: Math.max(a.y0, b.y0),
    x1: Math.min(a.x1, b.x1),
    y1: Math.min(a.y1, b.y1),
  };
  return isEmpty(r) ? null : r;
};
const div = (a: number, b: number) => Math.trunc(a / b);

// ---------------------------------------------------------------------------
// Tesseract TSV
// ---------------------------------------------------------------------------

export function readTSV(tsv: string): OcrPage {
  const lines: OcrLine[] = [];
  let lineWords: string[] = [];
  let lineBounds: Rect | null = null;
  let currentLine = "";
  let confidence = 0;
  let words = 0;
  const flush = () => {
    if (lineWords.length) {
      lines.push({ text: lineWords.join(" "), bounds: lineBounds });
      lineWords = [];
      lineBounds = null;
    }
  };
  for (const row of tsv.split(/\r?\n/)) {
    const columns = row.split("\t");
    if (columns.length < 12 || columns[0] !== "5") continue;
    const word = columns.slice(11).join("\t").trim();
    if (!word) continue;
    const line = columns.slice(1, 5).join(":");
    if (currentLine && line !== currentLine) flush();
    currentLine = line;
    lineWords.push(word);
    const [x, y, w, h] = columns.slice(6, 10).map(Number);
    if ([x, y, w, h].every(Number.isInteger) && w > 0 && h > 0) {
      const box = rect(x, y, x + w, y + h);
      lineBounds = lineBounds ? union(lineBounds, box) : box;
    }
    const score = Number(columns[10]);
    if (Number.isFinite(score) && score >= 0) {
      confidence += Math.min(score, 100) / 100;
      words++;
    }
  }
  flush();
  return {
    text: lines.map((line) => line.text).join("\n"),
    lines,
    confidence,
    words,
  };
}

// ---------------------------------------------------------------------------
// Field patterns
// ---------------------------------------------------------------------------

const FIELD_PATTERNS: [RegExp, keyof DocumentFields][] = [
  [/^(?:nome|primeiro nome|given names?)\s*[:-]?\s*(.*)$/i, "first_name"],
  [/^(?:apelido|sobrenome|surname|last name)\s*[:-]?\s*(.*)$/i, "last_name"],
  [/^(?:sexo|sex|gender)\s*[:-]?\s*(.*)$/i, "gender"],
  [
    /^(?:data de nascimento|nascimento|date of birth)\s*[:-]?\s*(.*)$/i,
    "birth_date",
  ],
  [
    /^(?:naturalidade|local de nascimento|birthplace)\s*[:-]?\s*(.*)$/i,
    "birthplace",
  ],
  [
    /^(?:n[úu]mero do documento|n[úu]mero de identifica[çc][ãa]o|n[ºo.]|document number)\s*[:-]?\s*(.*)$/i,
    "document_number",
  ],
  [
    /^(?:v[áa]lido at[ée]|validade|expiry date|valid until)\s*[:-]?\s*(.*)$/i,
    "valid_until",
  ],
];
const FIELD_LIMITS = [60, 60, 1, 10, 80, 20, 10];

const DATE = /\b(\d{2})[/.-](\d{2})[/.-](\d{4})\b|\b(\d{4})-(\d{2})-(\d{2})\b/;
const BI_NUMBER = /\b[0-9]{12}[0-9a-z]\b/i;
const BI_SERIAL = /\b[A-Z]{2}[0-9]{7}\b/;
const BI_HEIGHT = /\b[12][,.][0-9]{2}\s*m\b/i;
const BI_NAME = /^\p{Lu}[\p{Lu} ]{4,79}$/u;
const BI_MRZ = /^IDMOZ([A-Z0-9<]{9})[A-Z0-9<]([A-Z0-9<]{13})/i;
const BI_MRZ_DATES = /^([0-9]{6})[0-9A-Z<]([MF])([0-9]{6})[0-9A-Z<]MOZ/i;
const BI_MRZ_NAMES = /^([A-Z]+)<<([A-Z<]+)/i;
const BI_BIRTHPLACE_LABEL = /natur\w*|place.*birth/i;
const BI_MARITAL_LABEL = /estado civil|marital status/i;
const BI_ADDRESS_LABEL = /local de resi|address/i;
const BI_SIGNATURE_LABEL = /assinatura|signature/i;
const BI_FLOOR = /(\d+)\s*[°º]\s*[,/]?\s*(ANDAR)/gi;
const BI_EXPIRY_LABEL = /v[áa]lido at[ée]|expiry date/i;
const BI_ISSUE_LABEL =
  "emiss[aã]o|emins[aã]o|issuance date|[lt]nsuance date|tesuance date";
const BI_ISSUE_LABEL_PATTERN = new RegExp(BI_ISSUE_LABEL, "i");

const isUpper = (value: string) => value.toUpperCase() === value;

// Letters OCR commonly reads in place of digits ("AAT621455" for AA7621455).
const DIGIT_LOOKALIKES: Record<string, string> = {
  O: "0",
  I: "1",
  L: "1",
  Z: "2",
  S: "5",
  T: "7",
  B: "8",
};

/** A card serial (two letters, seven digits) with digit look-alikes repaired. */
function cardSerial(line: string) {
  for (const token of line.toUpperCase().match(/\b[A-Z]{2}[0-9A-Z]{7}\b/g) ??
    []) {
    const digits = [...token.slice(2)].map(
      (char) => DIGIT_LOOKALIKES[char] ?? char,
    );
    const repaired = token.slice(0, 2) + digits.join("");
    if (/^[A-Z]{2}[0-9]{7}$/.test(repaired) && /[0-9]/.test(token.slice(2)))
      return repaired;
  }
  return "";
}

function clearBINumberLetter(value: string) {
  if (value.length !== 13) return false;
  const letter = value[12];
  return letter >= "A" && letter <= "Z" && letter !== "L";
}

export function normalizeBINumber(value: string) {
  if (value.length !== 13 || !BI_NUMBER.test(value)) return value;
  const fix: Record<string, string> = {
    "1": "I",
    L: "I",
    "0": "O",
    "5": "S",
    "8": "B",
  };
  return fix[value[12]] ? value.slice(0, 12) + fix[value[12]] : value;
}

const normalizeBIAddress = (value: string) =>
  value.split(/\s+/).filter(Boolean).join(" ").replace(BI_FLOOR, "$1°, $2");

export function parsedDate(value: string) {
  const match = DATE.exec(value);
  if (!match) return "";
  const date = match[1] ? `${match[3]}-${match[2]}-${match[1]}` : match[0];
  const [year, month, day] = date.split("-").map(Number);
  const check = new Date(Date.UTC(year, month - 1, day));
  return check.getUTCFullYear() === year &&
    check.getUTCMonth() === month - 1 &&
    check.getUTCDate() === day
    ? date
    : "";
}

function mrzDate(value: string, expiry: boolean, now = new Date()) {
  const year = Number(value.slice(0, 2));
  const century = !expiry && year > now.getFullYear() % 100 ? 1900 : 2000;
  return parsedDate(
    `${century + year}-${value.slice(2, 4)}-${value.slice(4, 6)}`,
  );
}

function biText(value: string) {
  const trimmed = value.replace(/^[ |:.-]+|[ |:.-]+$/g, "");
  return BI_NAME.test(trimmed) ? trimmed : "";
}

function biValueUntil(
  lines: string[],
  expression: string,
  validate: (value: string) => string,
  stop?: RegExp,
) {
  const label = new RegExp(`(?:${expression})`, "i");
  for (let i = 0; i < lines.length; i++) {
    const match = label.exec(lines[i]);
    if (!match) continue;
    let rest = lines[i].slice(match.index + match[0].length).trim();
    const colon = rest.lastIndexOf(":");
    if (colon >= 0) rest = rest.slice(colon + 1).trim();
    const value = validate(rest);
    if (value) return value;
    for (let j = i + 1; j < lines.length && j <= i + 5; j++) {
      if (stop?.test(lines[j])) break;
      const next = validate(lines[j].trim());
      if (next) return next;
    }
  }
  return "";
}

const biValue = (
  lines: string[],
  expression: string,
  validate: (value: string) => string,
) => biValueUntil(lines, expression, validate);

function addressLines(lines: string[], from: number) {
  const address: string[] = [];
  for (const next of lines.slice(from)) {
    if (BI_SIGNATURE_LABEL.test(next) || address.length === 3) break;
    if (
      next.length > 3 &&
      next.length <= 80 &&
      isUpper(next) &&
      !next.includes("<")
    )
      address.push(next);
  }
  return address;
}

export function extractBIFields(
  fields: DocumentFields,
  text: string,
  side: string,
) {
  const lines = text.split("\n").map((line) => line.trim());
  if (side === "front") {
    let value = biValue(lines, "n[º°o].?", (s) => BI_NUMBER.exec(s)?.[0] ?? "");
    if (value) {
      value = value.toUpperCase();
      const current = fields.document_number;
      if (
        !current ||
        !current.startsWith(value.slice(0, 12)) ||
        clearBINumberLetter(value) ||
        !clearBINumberLetter(current)
      )
        fields.document_number = value;
    }
    value = biValue(lines, "data de nascimento|date of birth", parsedDate);
    if (value) fields.birth_date = value;
    value = biValue(lines, "sexo|sex", (s) =>
      s === "M" || s === "F" ? s : "",
    );
    if (value) fields.gender = value;
    value = biValue(
      lines,
      "altura|height",
      (s) => BI_HEIGHT.exec(s)?.[0] ?? "",
    );
    if (value) fields.height = value;
    value = biValueUntil(
      lines,
      "natur\\w*|place\\s+(?:of|\\w+)\\s+birth",
      biText,
      BI_ADDRESS_LABEL,
    );
    if (value) fields.birthplace = value;
    value = biValue(lines, "nome|name", biText);
    if (value) {
      const parts = value.split(/\s+/).filter(Boolean);
      if (parts.length > 1) {
        fields.first_name = parts.slice(0, -1).join(" ");
        fields.last_name = parts[parts.length - 1];
      }
    }
    const addressAt = lines.findIndex((line) => BI_ADDRESS_LABEL.test(line));
    if (addressAt >= 0) {
      const address = addressLines(lines, addressAt + 1);
      if (address.length)
        fields.address = normalizeBIAddress(address.join(" "));
    }
    return;
  }
  const back: [
    string,
    (value: string) => string,
    keyof DocumentFields,
    RegExp?,
  ][] = [
    [BI_ISSUE_LABEL, parsedDate, "issued_on", BI_EXPIRY_LABEL],
    ["v[áa]lido at[ée]|expiry date", parsedDate, "valid_until"],
    [
      "emitid[oe] em|emi\\w*[od]o em|[il1|]ssued in|tesued in",
      biText,
      "issued_in",
    ],
    [
      "estado civil|marital status",
      (s) => {
        const value = biText(s);
        return fields.issued_in && value === fields.issued_in ? "" : value;
      },
      "marital_status",
    ],
    ["nome do pai|father name", biText, "father_name"],
    ["nome da m[ãa]e|mother name", biText, "mother_name"],
  ];
  for (const [label, validate, key, stop] of back) {
    const value = biValueUntil(lines, label, validate, stop);
    if (value) fields[key] = value;
  }
  for (const line of lines) {
    const serial = BI_SERIAL.exec(line)?.[0] ?? cardSerial(line);
    if (serial && !fields.card_serial) fields.card_serial = serial;
    // MRZ lines only hold A-Z, 0-9 and "<"; drop OCR noise such as "/".
    const compact = line.toUpperCase().replace(/[^A-Z0-9<]/g, "");
    const mrz = BI_MRZ.exec(compact);
    if (mrz) {
      if (!fields.card_serial) fields.card_serial = mrz[1];
      const number = mrz[2].replace(/^<+|<+$/g, "");
      const current = fields.document_number;
      if (
        BI_NUMBER.test(number) &&
        (!current ||
          (current.startsWith(number.slice(0, 12)) &&
            !clearBINumberLetter(current) &&
            clearBINumberLetter(number)))
      )
        fields.document_number = number;
    }
    const dates = BI_MRZ_DATES.exec(compact);
    if (dates) {
      if (!fields.birth_date) {
        const birth = mrzDate(dates[1], false);
        if (birth) fields.birth_date = birth;
      }
      if (!fields.gender) fields.gender = dates[2];
      if (!fields.valid_until) {
        const expiry = mrzDate(dates[3], true);
        if (expiry) fields.valid_until = expiry;
      }
    }
    const names = BI_MRZ_NAMES.exec(compact);
    if (names) {
      if (!fields.last_name) fields.last_name = names[1];
      if (!fields.first_name)
        fields.first_name = names[2].replace(/^<+|<+$/g, "").replace(/</g, " ");
    }
  }
}

/** Generic label/value extraction for driving licences, voter cards and others. */
export function extractFields(fields: DocumentFields, text: string) {
  const lines = text.split("\n");
  lines.forEach((raw, i) => {
    const line = raw.trim();
    for (let j = 0; j < FIELD_PATTERNS.length; j++) {
      const [pattern, key] = FIELD_PATTERNS[j];
      const match = pattern.exec(line);
      if (!match || j === 4) continue;
      let value = match[1].trim();
      if (!value && i + 1 < lines.length) value = lines[i + 1].trim();
      if (j === 3 || j === 6) {
        value = parsedDate(value);
        if (!value) continue;
      }
      if (j === 2) {
        value = value.toUpperCase();
        if (value !== "M" && value !== "F") continue;
      }
      if (value && [...value].length <= FIELD_LIMITS[j]) fields[key] = value;
      break;
    }
  });
}

/** "CIDADE DE MAPUTO" → "Cidade De Maputo", "MAÉ-B" → "Maé-B". */
export function titleCase(value: string) {
  return value
    .toLowerCase()
    .replace(
      /(^|[^\p{L}])(\p{L})/gu,
      (_, before, letter) => before + letter.toUpperCase(),
    );
}

// ---------------------------------------------------------------------------
// Cropped re-reads of BI regions
// ---------------------------------------------------------------------------

async function readCrop(image: PageImage, bounds: Rect, psm: string) {
  const area = intersect(bounds, rect(0, 0, image.width, image.height));
  if (!area) return null;
  try {
    return await image.recognize(psm, area);
  } catch {
    return null;
  }
}

const cropText = async (image: PageImage, bounds: Rect, psm: string) =>
  (await readCrop(image, bounds, psm))?.text ?? "";

async function readBIBirthplace(image: PageImage, lines: OcrLine[]) {
  const label = lines.find(
    (line) => BI_BIRTHPLACE_LABEL.test(line.text) && !isEmpty(line.bounds),
  );
  if (label?.bounds) {
    const b = label.bounds;
    const width = Math.max(220, div(dx(b) * 2, 3));
    const region = rect(
      b.x0 - 8,
      b.y0 + div(dy(b), 2),
      b.x0 + width,
      b.y0 + div(dy(b), 2) + 47,
    );
    for (const candidate of (await cropText(image, region, "6")).split("\n")) {
      const value = biText(candidate.trim());
      if (value) return value;
    }
  }
  const address = lines.find(
    (line) => BI_ADDRESS_LABEL.test(line.text) && !isEmpty(line.bounds),
  );
  if (address?.bounds) {
    const b = address.bounds;
    const region = rect(
      b.x0,
      b.y0 - div(dy(b) * 7, 10) - 1,
      b.x0 + div(dy(b) * 23, 5),
      b.y0 + div(dy(b), 6),
    );
    for (const candidate of (await cropText(image, region, "6")).split("\n")) {
      const value = biText(candidate.trim());
      if (value) return value;
    }
  }
  return "";
}

async function readBIMaritalStatus(image: PageImage, lines: OcrLine[]) {
  const label = lines.find(
    (line) => BI_MARITAL_LABEL.test(line.text) && !isEmpty(line.bounds),
  );
  if (!label?.bounds) return "";
  const b = label.bounds;
  const region = rect(b.x0 - 12, b.y1 + 1, b.x1 + 12, b.y1 + 2 * dy(b) + 10);
  return biText((await cropText(image, region, "7")).trim());
}

async function readBIAddress(image: PageImage, lines: OcrLine[]) {
  let bounds: Rect | null = null;
  let found = false;
  let count = 0;
  for (const line of lines) {
    if (!found) {
      found = BI_ADDRESS_LABEL.test(line.text);
      continue;
    }
    if (BI_SIGNATURE_LABEL.test(line.text) || count === 3) break;
    if (
      line.text.length > 3 &&
      line.text.length <= 80 &&
      isUpper(line.text) &&
      !line.text.includes("<") &&
      !isEmpty(line.bounds)
    ) {
      bounds = bounds ? union(bounds, line.bounds) : line.bounds;
      count++;
    }
  }
  if (count < 2 || !bounds) return "";
  const page = await readCrop(
    image,
    rect(bounds.x0 - 4, bounds.y0 - 8, bounds.x1 + 12, bounds.y1 + 12),
    "11",
  );
  if (!page) return "";
  const address = page.text
    .split("\n")
    .map((line) => line.trim())
    .filter(
      (line) =>
        line.length > 3 &&
        line.length <= 80 &&
        isUpper(line) &&
        !line.includes("<"),
    );
  return address.length === count ? normalizeBIAddress(address.join(" ")) : "";
}

async function readBIIssueDate(image: PageImage, lines: OcrLine[]) {
  let found = false;
  for (const line of lines) {
    if (!found) {
      found = BI_ISSUE_LABEL_PATTERN.test(line.text);
      continue;
    }
    if (BI_EXPIRY_LABEL.test(line.text)) break;
    if (!DATE.test(line.text) || !line.bounds) continue;
    const b = line.bounds;
    const value = parsedDate(
      await cropText(image, rect(b.x0 - 6, b.y0 - 4, b.x1 + 7, b.y1 + 6), "7"),
    );
    if (value) return value;
    break;
  }
  const expiry = lines.find(
    (line) => BI_EXPIRY_LABEL.test(line.text) && !isEmpty(line.bounds),
  );
  if (!expiry?.bounds) return "";
  const e = expiry.bounds;
  for (const line of lines) {
    const b = line.bounds;
    if (
      isEmpty(b) ||
      b.x1 >= e.x0 ||
      b.y0 < e.y0 - dy(e) ||
      b.y1 > e.y1 + 2 * dy(e) ||
      !DATE.test(line.text)
    )
      continue;
    const direct = parsedDate(line.text);
    if (direct) return direct;
    const value = parsedDate(
      await cropText(image, rect(b.x0 - 6, b.y0 - 4, b.x1 + 7, b.y1 + 6), "7"),
    );
    if (value) return value;
  }
  return "";
}

// ---------------------------------------------------------------------------
// Whole document
// ---------------------------------------------------------------------------

export async function readDocument(
  documentType: string,
  pages: { side: string; image: PageImage }[],
): Promise<{ fields: DocumentFields; confidence: number }> {
  const fields = emptyFields();
  let confidence = 0;
  let words = 0;
  for (const { side, image } of pages) {
    const page = await image.recognize(documentType === "bi" ? "11" : "6");
    if (documentType === "bi") {
      extractBIFields(fields, page.text, side);
      if (side === "front") {
        if (!fields.birthplace) {
          const value = await readBIBirthplace(image, page.lines);
          if (value) fields.birthplace = value;
        }
        if (fields.address) {
          const value = await readBIAddress(image, page.lines);
          if (value) fields.address = value;
        }
      }
      if (side === "back") {
        const value = await readBIMaritalStatus(image, page.lines);
        const current = fields.marital_status;
        if (
          value &&
          (!current ||
            (value.length > current.length && value.startsWith(current)))
        )
          fields.marital_status = value;
        if (!fields.issued_on) {
          const issued = await readBIIssueDate(image, page.lines);
          if (issued) fields.issued_on = issued;
        }
      }
    } else extractFields(fields, page.text);
    confidence += page.confidence;
    words += page.words;
  }
  if (documentType === "bi" && fields.document_number)
    fields.document_number = normalizeBINumber(fields.document_number);
  for (const key of [
    "first_name",
    "last_name",
    "birthplace",
    "address",
    "issued_in",
    "marital_status",
    "father_name",
    "mother_name",
  ] as const)
    if (fields[key]) fields[key] = titleCase(fields[key]);
  return { fields, confidence: words ? confidence / words : 0 };
}
