import { isSafeEmail } from "./webhookSecurity.ts";

const DRAFT_FIELDS = [
  "designer_name",
  "title",
  "garment_type",
  "color",
  "image_url",
  "custom_text",
  "placement",
  "design_scale",
] as const;

const SUBMISSION_FIELDS = [
  "title",
  "description",
  "designer_name",
  "design_type",
  "image_url",
  "garment_type",
  "colors",
  "ai_prompt",
] as const;

export type DesignRecordKind = "draft" | "submission";

/**
 * The stored designer email is the signed-in account.
 * A designer_email field on the request is ignored.
 */
export function designRecordFromSession(
  kind: DesignRecordKind,
  body: Record<string, unknown>,
  sessionEmail: string,
) {
  const fields = kind === "draft" ? DRAFT_FIELDS : SUBMISSION_FIELDS;
  const row: Record<string, unknown> = { designer_email: sessionEmail.trim().toLowerCase() };
  for (const field of fields) {
    if (body[field] !== undefined) row[field] = body[field];
  }
  return row;
}

export function sessionEmailOrNull(email: unknown): string | null {
  if (!isSafeEmail(email)) return null;
  return email.trim().toLowerCase();
}
