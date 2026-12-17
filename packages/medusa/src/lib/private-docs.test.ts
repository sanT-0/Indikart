import test from "node:test"
import assert from "node:assert/strict"
import {
  PRIVATE_DOC_MAX_BYTES,
  createPrivateDocToken,
  parsePrivateDocument,
  verifyPrivateDocToken,
} from "./private-docs.ts"

test("parsePrivateDocument accepts a PDF data URL and normalises base64", () => {
  const parsed = parsePrivateDocument({
    file_name: "gst-certificate.pdf",
    mime_type: "application/PDF",
    content_base64: "data:application/pdf;base64,aGVsbG8=",
  })
  assert.equal(parsed.ok, true)
  if (parsed.ok) {
    assert.equal(parsed.row.file_name, "gst-certificate.pdf")
    assert.equal(parsed.row.mime_type, "application/pdf")
    assert.equal(parsed.row.size_bytes, 5)
    assert.equal(parsed.row.content_base64, "aGVsbG8=")
  }
})

test("parsePrivateDocument rejects bad types, names, base64 and oversize files", () => {
  const base = { file_name: "doc.pdf", mime_type: "application/pdf", content_base64: "aGVsbG8=" }
  assert.equal(parsePrivateDocument({ ...base, mime_type: "text/html" }).ok, false)
  assert.equal(parsePrivateDocument({ ...base, file_name: "   " }).ok, false)
  assert.equal(parsePrivateDocument({ ...base, content_base64: "!!!" }).ok, false)
  assert.equal(parsePrivateDocument({ ...base, content_base64: "" }).ok, false)
  const tooBig = Buffer.alloc(PRIVATE_DOC_MAX_BYTES + 1).toString("base64")
  assert.equal(parsePrivateDocument({ ...base, content_base64: tooBig }).ok, false)
  assert.equal(parsePrivateDocument(null).ok, false)
})

test("private document tokens verify only the exact scope, id and unexpired expiry", () => {
  const now = 1_800_000_000
  const secret = "test-secret"
  const token = createPrivateDocToken("kyc-document", "vkycd_123", 600, now, secret)
  const params = { exp: token.exp, sig: token.sig }
  assert.equal(verifyPrivateDocToken("kyc-document", "vkycd_123", params, now + 1, secret), true)
  assert.equal(verifyPrivateDocToken("kyc-document", "vkycd_123", params, now + 601, secret), false)
  assert.equal(verifyPrivateDocToken("product-document", "vkycd_123", params, now + 1, secret), false)
  assert.equal(verifyPrivateDocToken("kyc-document", "vkycd_999", params, now + 1, secret), false)
  assert.equal(
    verifyPrivateDocToken("kyc-document", "vkycd_123", { exp: token.exp, sig: `${token.sig}x` }, now + 1, secret),
    false
  )
  assert.equal(verifyPrivateDocToken("not-a-scope", "vkycd_123", params, now + 1, secret), false)
})

test("private document token TTL is capped at seven days", () => {
  const now = 1_800_000_000
  const token = createPrivateDocToken("po-document", "spod_1", 365 * 24 * 60 * 60, now, "secret")
  assert.equal(token.exp, now + 7 * 24 * 60 * 60)
  assert.match(token.url, /^\/private-documents\/po-document\/spod_1\?exp=\d+&sig=/)
})
