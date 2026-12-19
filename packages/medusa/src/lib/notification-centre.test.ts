import assert from "node:assert/strict"
import test from "node:test"
import {
  buildNotificationCentreFilter,
  listNotificationCentre,
  toNotificationCentreRows,
} from "./notification-centre.ts"

test("notification centre filter combines id and email with $or", () => {
  assert.equal(buildNotificationCentreFilter("buyer", [], []), null)
  assert.deepEqual(buildNotificationCentreFilter("buyer", ["cus_1"], []), {
    recipient_type: "buyer",
    recipient_id: { $in: ["cus_1"] },
  })
  assert.deepEqual(buildNotificationCentreFilter("buyer", [], ["a@example.com"]), {
    recipient_type: "buyer",
    recipient_email: { $in: ["a@example.com"] },
  })
  assert.deepEqual(buildNotificationCentreFilter("vendor", ["v_1"], ["v@example.com"]), {
    recipient_type: "vendor",
    $or: [
      { recipient_id: { $in: ["v_1"] } },
      { recipient_email: { $in: ["v@example.com"] } },
    ],
  })
})

test("notification centre queries once per recipient type with lowercased emails and a limit", async () => {
  const calls: { filter: any; options: any }[] = []
  const rowsByType: Record<string, any[]> = {
    buyer: [
      {
        id: "ntf_1",
        template: "order.confirmed",
        subject: "Order #1 confirmed",
        status: "queued",
        recipient_email: "buyer@example.com",
        created_at: "2026-12-17T10:00:00.000Z",
      },
    ],
    customer: [
      {
        id: "ntf_2",
        template: "account.welcome",
        subject: "Welcome",
        status: "sent",
        recipient_email: "buyer@example.com",
        created_at: "2026-12-18T10:00:00.000Z",
      },
    ],
  }
  const scope = {
    resolve(key: string) {
      assert.equal(key, "rfq")
      return {
        listNotificationOutboxes: async (filter: any, options: any) => {
          calls.push({ filter, options })
          return rowsByType[filter.recipient_type] ?? []
        },
      }
    },
  }
  const result = await listNotificationCentre(scope, {
    recipientTypes: ["buyer", "customer", "buyer"],
    recipientIds: ["cus_1", "cus_1"],
    emails: ["Buyer@Example.COM", "buyer@example.com"],
    limit: 10,
  })
  assert.equal(calls.length, 2, "one query per unique recipient type")
  assert.deepEqual(calls[0].filter, {
    recipient_type: "buyer",
    $or: [
      { recipient_id: { $in: ["cus_1"] } },
      { recipient_email: { $in: ["buyer@example.com"] } },
    ],
  })
  assert.deepEqual(calls[0].options, { order: { created_at: "DESC" }, take: 10 })
  assert.deepEqual(result.map((row) => row.id), ["ntf_2", "ntf_1"])
})

test("notification centre rows dedupe, sort newest first and stay minimal", () => {
  const rows = toNotificationCentreRows([
    {
      id: "ntf_1",
      template: "order.confirmed",
      subject: "Order #1 confirmed",
      status: "queued",
      recipient_email: "buyer@example.com",
      payload: { secretish: "not exposed" },
      created_at: "2026-12-17T10:00:00.000Z",
    },
    {
      id: "ntf_2",
      template: "payment.confirmed",
      subject: "Payment confirmed",
      status: "sent",
      error: null,
      sent_at: "2026-12-18T10:00:00.000Z",
      created_at: "2026-12-18T09:00:00.000Z",
    },
    {
      id: "ntf_1",
      template: "order.confirmed",
      subject: "Order #1 confirmed",
      status: "sent",
      created_at: "2026-12-17T10:00:00.000Z",
    },
  ])
  assert.equal(rows.length, 2)
  assert.equal(rows[0].id, "ntf_2")
  assert.equal(rows[1].id, "ntf_1")
  assert.equal("payload" in rows[0], false)
  assert.equal("recipient_email" in rows[0], false)
})

test("notification centre tolerates missing or malformed lists", () => {
  assert.deepEqual(toNotificationCentreRows(undefined as any), [])
  assert.deepEqual(toNotificationCentreRows([null, {}]), [])
})
