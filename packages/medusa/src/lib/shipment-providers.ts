// Shipment provider adapters (Phase 6 task 2). Pure module; no framework
// imports. The `manual` driver is the default for dev and as the fallback
// until Shiprocket/ClickPost credentials exist — its quotes, labels and
// tracking rows are deterministic mocks and always flagged `mock: true`.
// Live adapters slot in behind the same driver shape when keys are provided.

export const PROVIDER_SERVICE_LEVELS = ["express", "standard", "economy"] as const

export interface ProviderQuote {
  provider: string
  service_level: string
  currency_code: string
  amount: number // minor units (paise)
  estimated_days_min: number
  estimated_days_max: number
  mock: true
}

export interface ProviderLabel {
  label_url: string
  mock: true
}

export interface ProviderTrackingRow {
  status: string
  location: string
  note: string
  at: string
  mock: true
}

export interface ShipmentProviderDriver {
  name: string
  configured: boolean
  getRates(input: { country_code: string; weight_kg: number; service_level?: string }): Promise<ProviderQuote[]>
  createLabel(input: { shipment_id: string; carrier: string; tracking_number: string }): Promise<ProviderLabel>
  track(input: { carrier: string; tracking_number: string }): Promise<ProviderTrackingRow[]>
}

export class ProviderNotConfiguredError extends Error {
  provider: string
  constructor(provider: string) {
    super(
      `Provider '${provider}' is not configured. Live carrier adapters need owner credentials; the 'manual' driver works without them.`
    )
    this.name = "ProviderNotConfiguredError"
    this.provider = provider
  }
}

// Deterministic mock pricing: domestic IN is cheap and fast, export legs cost
// more per kg. Express multiplies cost and shortens the window.
const RATE_TABLE: Record<string, { base: number; per_kg: number; days: [number, number] }> = {
  IN: { base: 7900, per_kg: 2900, days: [2, 5] },
  default: { base: 84900, per_kg: 24900, days: [5, 10] },
}

const expressFactor = (level: string) => (level === "express" ? 1.5 : level === "economy" ? 0.85 : 1)

const manualRates = (country: string, weightKg: number, level: string): ProviderQuote[] => {
  const table = RATE_TABLE[country] ?? RATE_TABLE.default
  const levels = level ? [level] : [...PROVIDER_SERVICE_LEVELS]
  return levels.map((service) => {
    const factor = expressFactor(service)
    const days = table.days.map((d) => Math.max(1, Math.round(d * (service === "express" ? 0.6 : service === "economy" ? 1.4 : 1))))
    return {
      provider: "manual",
      service_level: service,
      currency_code: "inr",
      amount: Math.round((table.base + table.per_kg * weightKg) * factor),
      estimated_days_min: days[0],
      estimated_days_max: Math.max(days[0], days[1]),
      mock: true as const,
    }
  })
}

const manualTrack = (trackingNumber: string): ProviderTrackingRow[] => {
  const now = Date.now()
  const row = (status: string, location: string, note: string, hoursAgo: number): ProviderTrackingRow => ({
    status,
    location,
    note: `${note} (tracking ${trackingNumber})`,
    at: new Date(now - hoursAgo * 3600_000).toISOString(),
    mock: true as const,
  })
  return [
    row("shipped", "Origin facility", "Shipment handed to carrier", 72),
    row("in_transit", "Major hub", "Package in transit", 48),
    row("out_for_delivery", "Local hub", "Out for delivery", 6),
  ]
}

const manualDriver: ShipmentProviderDriver = {
  name: "manual",
  configured: true,
  async getRates({ country_code, weight_kg, service_level }) {
    return manualRates(country_code, weight_kg, service_level ?? "")
  },
  async createLabel({ shipment_id, tracking_number }) {
    return {
      label_url: `/static/provider-labels/${shipment_id}-${tracking_number}.pdf`,
      mock: true as const,
    }
  },
  async track({ tracking_number }) {
    return manualTrack(tracking_number)
  },
}

// Stub adapters: same shape as the manual driver but refuse to run until the
// owner supplies carrier credentials. Replace the method bodies then.
const stubDriver = (name: string): ShipmentProviderDriver => ({
  name,
  configured: false,
  async getRates() {
    throw new ProviderNotConfiguredError(name)
  },
  async createLabel() {
    throw new ProviderNotConfiguredError(name)
  },
  async track() {
    throw new ProviderNotConfiguredError(name)
  },
})

const REGISTRY: Record<string, ShipmentProviderDriver> = {
  manual: manualDriver,
  shiprocket: stubDriver("shiprocket"),
  clickpost: stubDriver("clickpost"),
}

export function getShipmentProvider(name?: string | null): ShipmentProviderDriver {
  const key = String(name ?? "manual").trim().toLowerCase()
  const driver = REGISTRY[key]
  if (!driver) {
    throw new Error(`Unknown shipment provider '${key}'. Available: ${Object.keys(REGISTRY).join(", ")}.`)
  }
  return driver
}

export function listShipmentProviders(): { name: string; configured: boolean }[] {
  return Object.values(REGISTRY).map((driver) => ({ name: driver.name, configured: driver.configured }))
}

export function parseProviderTestInput(
  raw: unknown
):
  | { ok: true; input: { provider: string; country_code: string; weight_kg: number; service_level?: string } }
  | { ok: false; error: string } {
  if (!raw || typeof raw !== "object") {
    return { ok: false, error: "Provider test input is required." }
  }
  const body = raw as Record<string, unknown>
  const provider = String(body.provider ?? "manual").trim().toLowerCase()
  if (!REGISTRY[provider]) {
    return { ok: false, error: `Unknown provider '${provider}'.` }
  }
  const countryCode = String(body.country_code ?? "").trim().toUpperCase()
  if (!/^[A-Z]{2}$/.test(countryCode)) {
    return { ok: false, error: "country_code must be a 2-letter code." }
  }
  const weightKg = Number(body.weight_kg)
  if (!Number.isFinite(weightKg) || weightKg <= 0 || weightKg > 500) {
    return { ok: false, error: "weight_kg must be between 0 and 500 kg." }
  }
  const serviceLevel = String(body.service_level ?? "").trim().toLowerCase()
  if (serviceLevel && !(PROVIDER_SERVICE_LEVELS as readonly string[]).includes(serviceLevel)) {
    return { ok: false, error: "service_level must be express, standard or economy." }
  }
  return {
    ok: true,
    input: {
      provider,
      country_code: countryCode,
      weight_kg: weightKg,
      ...(serviceLevel ? { service_level: serviceLevel } : {}),
    },
  }
}
