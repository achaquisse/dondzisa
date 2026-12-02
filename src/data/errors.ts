/** The detail of an API error (problem+json), or the error message. */
export function errorDetail(error: unknown): string {
  const data = (error as any)?.response?.data;
  return (
    (data && typeof data === "object" && (data.detail || data.title)) ||
    (error instanceof Error ? error.message : "") ||
    ""
  );
}
