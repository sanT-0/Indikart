import assert from "node:assert/strict"
import test from "node:test"
import {
  getShipmentProvider,
  listShipmentProviders,
  parseProviderTestInput,
  ProviderNotConfiguredError,
} from "./shipment-providers.ts"

test("manual driver quotes deterministic INR rates that scale with weight", async () => {
  const driver = getShipmentProvider("manual")
  const [one, two] = await driver.getRates({ country_code: "IN", weight_kg: 1 })
  const [, heavier] = await driver.getRates({ country_code: "IN", weight_kg: 3 })
  assert.equal(one.provider, "manual")
  assert.equal(one.currency_code, "inr")
  assert.equal(one.mock, true)
  assert.ok(heavier.amount > one.amount, "heavier parcels cost more")
  assert.ok(one.estimated_days_min <= one.estimated_days_max)
})

test("export legs cost more than domestic and express costs more than standard", async () => {
  const driver = getShipmentProvider("manual")
  const [domestic] = await driver.getRates({ country_code: "IN", weight_kg: 2, service_level: "standard" })
  const [exportRate] = await driver.getRates({ country_code: "US", weight_kg: 2, service_level: "standard" })
  const [express] = await driver.getRates({ country_code: "IN", weight_kg: 2, service_level: "express" })
  assert.ok(exportRate.amount > domestic.amount)
  assert.ok(express.amount > domestic.amount)
})

test("manual label and tracking are flagged mocks", async () => {
  const driver = getShipmentProvider("manual")
  const label = await driver.createLabel({ shipment_id: "vship_1", carrier: "manual", tracking_number: "TRK1" })
  assert.equal(label.mock, true)
  assert.match(label.label_url, /vship_1-TRK1/)
  const tracking = await driver.track({ carrier: "manual", tracking_number: "TRK1" })
  assert.equal(tracking.length, 3)
  assert.ok(tracking.every((row) => row.mock === true))
  assert.deepEqual(tracking.map((row) => row.status), ["shipped", "in_transit", "out_for_delivery"])
})

test("unconfigured stub providers refuse with a clear error", async () => {
  for (const name of ["shiprocket", "clickpost"]) {
    const driver = getShipmentProvider(name)
    assert.equal(driver.configured, false)
    await assert.rejects(() => driver.getRates({ country_code: "IN", weight_kg: 1 }), ProviderNotConfiguredError)
  }
  assert.throws(() => getShipmentProvider("dhl"), /Unknown shipment provider/)
})

test("registry lists manual as configured and carriers as not", () => {
  const listed = listShipmentProviders()
  assert.deepEqual(listed.find((p) => p.name === "manual"), { name: "manual", configured: true })
  assert.deepEqual(listed.find((p) => p.name === "shiprocket"), { name: "shiprocket", configured: false })
})

test("parseProviderTestInput accepts valid input and rejects bad fields", () => {
  const ok = parseProviderTestInput({ provider: "Manual", country_code: " in ", weight_kg: 2.5, service_level: "express" })
  assert.equal(ok.ok, true)
  if (ok.ok) {
    assert.deepEqual(ok.input, { provider: "manual", country_code: "IN", weight_kg: 2.5, service_level: "express" })
  }
  assert.equal(parseProviderTestInput({ country_code: "IN", weight_kg: 1 }).ok, true)
  assert.match((parseProviderTestInput({ country_code: "IND", weight_kg: 1 }) as any).error, /2-letter/)
  assert.match((parseProviderTestInput({ country_code: "IN", weight_kg: 0 }) as any).error, /weight/)
  assert.match((parseProviderTestInput({ country_code: "IN", weight_kg: 900 }) as any).error, /weight/)
  assert.match((parseProviderTestInput({ provider: "dhl", country_code: "IN", weight_kg: 1 }) as any).error, /Unknown provider/)
  assert.match((parseProviderTestInput({ country_code: "IN", weight_kg: 1, service_level: "overnight" }) as any).error, /service_level/)
})
