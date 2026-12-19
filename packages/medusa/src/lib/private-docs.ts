// Private compliance document validation + expiring signed links.
// Bytes live in Postgres for now (content_base64); object storage (R2) can take
// over later without changing the signed-link contract.
import { createHmac, timingSafeEqual } from "node:crypto"

export const PRIVATE_DOC_MAX_BYTES = 5 * 1024 * 1024
export const COMPLIANCE_DOC_MIME = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
] as const

export const PRIVATE_DOC_SCOPES = [
  "kyc-document",
  "product-document",
  "po-document",
  "rfq-attachment",
] as const
export type PrivateDocScope = (typeof PRIVATE_DOC_SCOPES)[number]

export function parsePrivateDocument(input: unknown) {
  if (!input || typeof input !== "object") {
    return { ok: false as const, error: "Document payload is required." }
  }
  const body = input as Record<string, unknown>
  const fileName = String(body.file_name ?? "")
    .trim()
    .replace(/[\\/]/g, "_")
    // eslint-disable-next-line no-control-regex -- stripping control characters from file names is intentional
    .replace(/[\u0000-\u001f]/g, "")
    .slice(0, 200)
  if (!fileName) return { ok: false as const, error: "Document file name is required." }

  const mimeType = String(body.mime_type ?? "").trim().toLowerCase()
  if (!(COMPLIANCE_DOC_MIME as readonly string[]).includes(mimeType)) {
    return { ok: false as const, error: "Only PDF, JPEG, PNG or WebP documents are allowed." }
  }

  const raw = String(body.content_base64 ?? "")
  const base64 = raw.includes(",") ? raw.slice(raw.indexOf(",") + 1) : raw
  if (!base64 || !/^[A-Za-z0-9+/=\s]+$/.test(base64)) {
    return { ok: false as const, error: "Document is not valid base64." }
  }
  const buffer = Buffer.from(base64, "base64")
  if (!buffer.length) return { ok: false as const, error: "Document is empty." }
  if (buffer.length > PRIVATE_DOC_MAX_BYTES) {
    return { ok: false as const, error: "Document is larger than 5 MB." }
  }
  return {
    ok: true as const,
    row: {
      file_name: fileName,
      mime_type: mimeType,
      size_bytes: buffer.length,
      content_base64: buffer.toString("base64"),
    },
  }
}

const signingSecret = () =>
  process.env.PRIVATE_DOC_SECRET || process.env.JWT_SECRET || "indikart-dev-private-docs"

export function signPrivateDoc(
  scope: PrivateDocScope,
  id: string,
  expSeconds: number,
  secret: string = signingSecret()
): string {
  return createHmac("sha256", secret)
    .update(`${scope}:${id}:${expSeconds}`)
    .digest("base64url")
}

export function createPrivateDocToken(
  scope: PrivateDocScope,
  id: string,
  ttlSeconds = 60 * 60,
  nowSeconds: number = Math.floor(Date.now() / 1000),
  secret: string = signingSecret()
) {
  const ttl = Math.min(Math.max(1, Math.floor(ttlSeconds)), 7 * 24 * 60 * 60)
  const exp = nowSeconds + ttl
  const sig = signPrivateDoc(scope, id, exp, secret)
  const query = `exp=${exp}&sig=${sig}`
  return {
    exp,
    sig,
    query,
    // Outside /store: signed links must work without a publishable API key.
    url: `/private-documents/${scope}/${encodeURIComponent(id)}?${query}`,
  }
}

export function verifyPrivateDocToken(
  scope: string,
  id: string,
  params: { exp?: unknown; sig?: unknown },
  nowSeconds: number = Math.floor(Date.now() / 1000),
  secret: string = signingSecret()
): boolean {
  if (!(PRIVATE_DOC_SCOPES as readonly string[]).includes(scope)) return false
  const exp = Number(params.exp)
  const sig = typeof params.sig === "string" ? params.sig : ""
  if (!Number.isInteger(exp) || exp <= nowSeconds || !sig) return false
  const expected = signPrivateDoc(scope as PrivateDocScope, id, exp, secret)
  const a = Buffer.from(sig)
  const b = Buffer.from(expected)
  return a.length === b.length && timingSafeEqual(a, b)
}
