/** The detail of an API error (problem+json), or the error message. */
export function errorDetail(error: unknown): string {
  const data = (error as any)?.response?.data;
  return (
    (data && typeof data === "object" && (data.detail || data.title)) ||
    (error instanceof Error ? error.message : "") ||
    ""
  );
}

/** Why something failed, to show below the message that says what failed. */
export type ErrorCause = {
  /** What happened and what to do about it; empty when it is not known. */
  reason: string;
  /** The original message and codes, for whoever looks into it. */
  detail: string;
};

const text = (value: unknown) => (typeof value === "string" ? value : "");

/**
 * The codes an error carries, most specific first. Supabase Auth, the database
 * and axios each keep them in a different place; an ApiError has them in its
 * details.
 */
function errorCodes(error: any): string[] {
  const codes = [
    error?.details?.code,
    error?.details?.error,
    error?.response?.data?.code,
    error?.code,
  ].map(text);
  return [...new Set(codes)].filter((code) => code && !/^unspecif/.test(code));
}

const REASONS: [RegExp, string][] = [
  [
    /exchange external code/i,
    "O Supabase não conseguiu confirmar a conta junto da Google. Verifique o segredo do cliente Google (Client Secret) nas definições de autenticação do projecto Supabase.",
  ],
  [/\baccess_denied\b/, "O início de sessão com a Google foi cancelado."],
  [
    /\b(pkce_code_verifier_not_found|bad_code_verifier|flow_state_\w+|bad_oauth_state|bad_oauth_callback)\b/,
    "O pedido de início de sessão expirou ou foi aberto noutro navegador ou endereço. Inicie sessão de novo.",
  ],
  [
    /\b(signup_disabled|provider_disabled|oauth_provider_not_supported)\b|provider is not enabled/i,
    "O início de sessão com a Google não está activo no projecto Supabase.",
  ],
  [
    /\b(PGRST202|PGRST205|42883|42P01)\b/,
    "A base de dados não corresponde a esta versão da aplicação. Aplique as migrações pendentes.",
  ],
  [
    /\b(ERR_NETWORK|ECONNABORTED|ETIMEDOUT)\b|failed to fetch/i,
    "O servidor não respondeu. Verifique a ligação à Internet.",
  ],
];

export function errorCause(error: unknown): ErrorCause {
  const codes = errorCodes(error);
  const message =
    errorDetail(error) || (error instanceof Error ? error.name : String(error));
  const status = (error as any)?.details?.status;
  const all = [
    ...codes,
    typeof status === "number" ? `HTTP ${status}` : "",
  ].filter(Boolean);
  const known = REASONS.find(([pattern]) =>
    pattern.test([message, ...codes].join(" ")),
  );
  return {
    reason: known?.[1] ?? "",
    detail: message + (all.length ? ` (${all.join(" · ")})` : ""),
  };
}

const logged = new WeakSet<object>();

/**
 * Writes a failure to the browser console: what the app was doing, the cause
 * and its codes, and the error itself. An error that passes through several
 * places is written by the first one only.
 */
export function logError(doing: string, error: unknown) {
  if (typeof error === "object" && error !== null) {
    if (logged.has(error)) return;
    logged.add(error);
  }
  const hint = text((error as any)?.details?.hint);
  console.error(
    `[Dondzisa] ${doing}: ${errorCause(error).detail}${hint ? ` Hint: ${hint}` : ""}`,
    error,
  );
}
