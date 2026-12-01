import { sha256Hex } from "./sha256.ts";

export const DOCUMENT_TYPES = ["bi", "carta", "eleitor", "outro"] as const;
export type DocumentType = (typeof DOCUMENT_TYPES)[number];

export const DOCUMENT_SIDES = ["front", "back"] as const;
export type DocumentSide = (typeof DOCUMENT_SIDES)[number];

export const TWO_SIDED: readonly DocumentType[] = ["bi", "carta"];

export const documentSides = (type: string): DocumentSide[] =>
  (TWO_SIDED as readonly string[]).includes(type)
    ? ["front", "back"]
    : ["front"];

export const SCAN_CONTENT_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export const MAX_SCAN_PAGE_BYTES = 10 * 1024 * 1024;

export type ScanPageInput = {
  side: DocumentSide;
  content_type: string;
  data: string;
};

export type ScanRequest = {
  document_type: DocumentType;
  pages: ScanPageInput[];
};

export type ScanFields = {
  first_name: string | null;
  last_name: string | null;
  gender: "M" | "F" | null;
  birth_date: string | null;
  birthplace: string | null;
  address?: string | null;
  document_number: string | null;
  valid_until: string | null;
};

export type ScanResult = {
  document_type: DocumentType;
  pages: { side: DocumentSide; content_type: string; size_bytes: number }[];
  fields: ScanFields;
  extracted_fields: number;
  confidence: number;
};

export type ScanOutcome =
  | { ok: true; result: ScanResult }
  | { ok: false; status: 400 | 422; detail: string };

type Identity = Omit<ScanFields, "document_number" | "valid_until"> & {
  numbers: Record<DocumentType, string>;
  valid_until: string;
};

const IDENTITIES: Identity[] = [
  {
    first_name: "Ellen Nonsa",
    last_name: "Simão",
    gender: "F",
    birth_date: "2013-10-02",
    birthplace: "Matola, Maputo",
    valid_until: "2031-03-14",
    numbers: {
      bi: "110305678912B",
      carta: "MPT-0458721",
      eleitor: "10030567891",
      outro: "AB1234567",
    },
  },
  {
    first_name: "Abdul Gafur Omar",
    last_name: "Amade",
    gender: "M",
    birth_date: "2003-08-20",
    birthplace: "Nampula, Nampula",
    valid_until: "2030-06-11",
    numbers: {
      bi: "030100458721N",
      carta: "NPL-0381245",
      eleitor: "03010045872",
      outro: "AC7654321",
    },
  },
  {
    first_name: "Graça Luísa",
    last_name: "Macuácua",
    gender: "F",
    birth_date: "1998-04-17",
    birthplace: "Xai-Xai, Gaza",
    valid_until: "2029-11-02",
    numbers: {
      bi: "100204785314G",
      carta: "GZA-0917364",
      eleitor: "10020478531",
      outro: "AD2468135",
    },
  },
  {
    first_name: "Tomás Ernesto",
    last_name: "Chissano",
    gender: "M",
    birth_date: "2009-01-25",
    birthplace: "Beira, Sofala",
    valid_until: "2032-05-30",
    numbers: {
      bi: "070309124563S",
      carta: "SFL-0652198",
      eleitor: "07030912456",
      outro: "AE1357924",
    },
  },
];

const BASE64 = /^[A-Za-z0-9+/]+={0,2}$/;

const decodeBase64 = (data: string): Uint8Array | null => {
  const clean = data.replace(/\s+/g, "");
  if (!clean || clean.length % 4 !== 0 || !BASE64.test(clean)) return null;
  try {
    const binary = atob(clean);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return bytes;
  } catch {
    return null;
  }
};

const startsWith = (bytes: Uint8Array, signature: number[], at = 0) =>
  signature.every((value, index) => bytes[at + index] === value);

export const sniffImageType = (bytes: Uint8Array): string | null => {
  if (startsWith(bytes, [0xff, 0xd8, 0xff])) return "image/jpeg";
  if (startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
    return "image/png";
  if (
    startsWith(bytes, [0x52, 0x49, 0x46, 0x46]) &&
    startsWith(bytes, [0x57, 0x45, 0x42, 0x50], 8)
  )
    return "image/webp";
  return null;
};

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const FIELDS_BY_TYPE: Record<DocumentType, (keyof ScanFields)[]> = {
  bi: [
    "first_name",
    "last_name",
    "gender",
    "birth_date",
    "birthplace",
    "document_number",
    "valid_until",
  ],
  carta: [
    "first_name",
    "last_name",
    "birth_date",
    "document_number",
    "valid_until",
  ],
  eleitor: ["first_name", "last_name", "birth_date", "document_number"],
  outro: ["first_name", "last_name", "document_number"],
};

export type ScanPage = { side: DocumentSide; type: string; bytes: Uint8Array };

export type ValidScanRequest = {
  ok: true;
  documentType: DocumentType;
  pages: ScanPage[];
};

type ScanFailure = Extract<ScanOutcome, { ok: false }>;

/** Checks a POST /document-scans body and decodes its page images. */
export function validateScanRequest(
  body: unknown,
): ValidScanRequest | ScanFailure {
  const bad = (detail: string): ScanFailure => ({
    ok: false,
    status: 400,
    detail,
  });
  if (!isObject(body)) return bad("The request body must be a JSON object.");
  for (const key of Object.keys(body))
    if (key !== "document_type" && key !== "pages")
      return bad(`Unknown property "${key}".`);
  const type = body.document_type;
  if (!(DOCUMENT_TYPES as readonly unknown[]).includes(type))
    return bad(`document_type must be one of: ${DOCUMENT_TYPES.join(", ")}.`);
  const documentType = type as DocumentType;
  const maxPages = TWO_SIDED.includes(documentType) ? 2 : 1;
  const pages = body.pages;
  if (!Array.isArray(pages) || pages.length < 1 || pages.length > maxPages)
    return bad(
      `pages must have between 1 and ${maxPages} item${maxPages > 1 ? "s" : ""} for document_type "${documentType}".`,
    );
  const seen = new Set<string>();
  const decoded: ScanPage[] = [];
  for (const [index, page] of pages.entries()) {
    const at = `pages[${index}]`;
    if (!isObject(page)) return bad(`${at} must be an object.`);
    for (const key of Object.keys(page))
      if (!["side", "content_type", "data"].includes(key))
        return bad(`Unknown property "${at}.${key}".`);
    if (!(DOCUMENT_SIDES as readonly unknown[]).includes(page.side))
      return bad(`${at}.side must be one of: ${DOCUMENT_SIDES.join(", ")}.`);
    const side = page.side as DocumentSide;
    if (side === "back" && maxPages === 1)
      return bad(`${at}.side "back" is not allowed for "${documentType}".`);
    if (seen.has(side)) return bad(`${at}.side "${side}" is repeated.`);
    seen.add(side);
    if (!(SCAN_CONTENT_TYPES as readonly unknown[]).includes(page.content_type))
      return bad(
        `${at}.content_type must be one of: ${SCAN_CONTENT_TYPES.join(", ")}.`,
      );
    if (typeof page.data !== "string" || !page.data)
      return bad(`${at}.data must be a base64 encoded image.`);
    const bytes = decodeBase64(page.data);
    if (!bytes) return bad(`${at}.data must be valid base64.`);
    if (bytes.length > MAX_SCAN_PAGE_BYTES)
      return bad(`${at}.data must have at most ${MAX_SCAN_PAGE_BYTES} bytes.`);
    const sniffed = sniffImageType(bytes);
    if (sniffed !== page.content_type)
      return {
        ok: false,
        status: 422,
        detail: `${at} is not a readable ${String(page.content_type)} image.`,
      };
    decoded.push({ side, type: sniffed, bytes });
  }
  if (!seen.has("front")) return bad(`pages must include the "front" side.`);
  return { ok: true, documentType, pages: decoded };
}

/** Simulated reader used by the mock API: deterministic demo identities. */
export function scanDocument(body: unknown): ScanOutcome {
  const valid = validateScanRequest(body);
  if (valid.ok !== true) return valid as ScanFailure;
  const { documentType, pages: decoded } = valid;
  const seen = new Set(decoded.map((page) => page.side));
  const pages = (body as { pages: ScanPageInput[] }).pages;
  const front = pages.find((page) => page.side === "front") as ScanPageInput;
  const digest = sha256Hex(front.data);
  const identity =
    IDENTITIES[parseInt(digest.slice(0, 8), 16) % IDENTITIES.length];
  const wanted = new Set(FIELDS_BY_TYPE[documentType]);
  if (documentType === "bi" && !seen.has("back")) {
    wanted.delete("birthplace");
    wanted.delete("valid_until");
  }
  const all: ScanFields = {
    first_name: identity.first_name,
    last_name: identity.last_name,
    gender: identity.gender,
    birth_date: identity.birth_date,
    birthplace: identity.birthplace,
    document_number: identity.numbers[documentType],
    valid_until: identity.valid_until,
  };
  const fields = Object.fromEntries(
    (Object.keys(all) as (keyof ScanFields)[]).map((key) => [
      key,
      wanted.has(key) ? all[key] : null,
    ]),
  ) as ScanFields;
  const confidence =
    Math.round((0.9 + (parseInt(digest.slice(8, 12), 16) % 90) / 1000) * 100) /
    100;
  return {
    ok: true,
    result: {
      document_type: documentType,
      pages: decoded.map((page) => ({
        side: page.side,
        content_type: page.type,
        size_bytes: page.bytes.length,
      })),
      fields,
      extracted_fields: wanted.size,
      confidence,
    },
  };
}
