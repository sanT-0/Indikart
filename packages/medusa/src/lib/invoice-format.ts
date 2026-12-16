// Pure formatting helpers for order paperwork (kept import-free so tests can
// load them directly).
export type DocKind = "gst" | "commercial" | "packing"

const STATE_ALIASES: Record<string, string> = {
  ap: "andhra pradesh",
  ar: "arunachal pradesh",
  as: "assam",
  br: "bihar",
  cg: "chhattisgarh",
  ct: "chhattisgarh",
  dl: "delhi",
  ga: "goa",
  gj: "gujarat",
  hr: "haryana",
  hp: "himachal pradesh",
  jh: "jharkhand",
  ka: "karnataka",
  kl: "kerala",
  mp: "madhya pradesh",
  mh: "maharashtra",
  mn: "manipur",
  ml: "meghalaya",
  mz: "mizoram",
  nl: "nagaland",
  od: "odisha",
  or: "odisha",
  pb: "punjab",
  rj: "rajasthan",
  sk: "sikkim",
  tn: "tamil nadu",
  ts: "telangana",
  tg: "telangana",
  tr: "tripura",
  up: "uttar pradesh",
  uk: "uttarakhand",
  ua: "uttarakhand",
  wb: "west bengal",
}

export function normalizeState(value: unknown): string {
  const raw = String(value ?? "").trim().toLowerCase()
  return STATE_ALIASES[raw] ?? raw
}

// Indian financial year label, e.g. 2025-26 for Jan 2026.
export function fiscalYear(date: Date): string {
  const year = date.getFullYear()
  const start = date.getMonth() >= 3 ? year : year - 1
  return `${start}-${String((start + 1) % 100).padStart(2, "0")}`
}

export function documentNumber(kind: DocKind, date: Date, displayId: number): string {
  const prefix = kind === "gst" ? "INV" : kind === "commercial" ? "CI" : "PL"
  return `${prefix}/${fiscalYear(date)}/${String(displayId).padStart(6, "0")}`
}

