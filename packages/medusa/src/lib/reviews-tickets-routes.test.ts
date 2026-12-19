import assert from "node:assert/strict"
import test from "node:test"
import { createRequire } from "node:module"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"

const requireCjs = createRequire(`${process.cwd()}/src/lib/reviews-tickets-routes.test.ts`)
requireCjs("ts-node").register({
  transpileOnly: true,
  compilerOptions: { module: "CommonJS", moduleResolution: "node", esModuleInterop: true },
})

const { POST: submitReview } = requireCjs("../api/store/reviews/route.ts")
const { GET: publicReviews } = requireCjs("../api/store/products/[id]/reviews/route.ts")
const { GET: adminReviews } = requireCjs("../api/admin/reviews/route.ts")
const { POST: moderateReview } = requireCjs("../api/admin/reviews/[id]/moderate/route.ts")
const storeTickets = requireCjs("../api/store/tickets/route.ts")
const { GET: getStoreTicket } = requireCjs("../api/store/tickets/[id]/route.ts")
const { POST: replyStoreTicket } = requireCjs("../api/store/tickets/[id]/reply/route.ts")
const vendorTickets = requireCjs("../api/vendor/tickets/route.ts")
const { GET: getVendorTicket } = requireCjs("../api/vendor/tickets/[id]/route.ts")
const { GET: adminTicketQueue } = requireCjs("../api/admin/tickets/route.ts")
const { GET: getAdminTicket } = requireCjs("../api/admin/tickets/[id]/route.ts")
const { POST: replyAdminTicket } = requireCjs("../api/admin/tickets/[id]/reply/route.ts")
const { POST: setAdminTicketStatus } = requireCjs("../api/admin/tickets/[id]/status/route.ts")

function makeRes() {
  return {
    statusCode: 200,
    body: undefined as any,
    status(code: number) {
      this.statusCode = code
      return this
    },
    json(body: any) {
      this.body = body
      return this
    },
  }
}

function matches(row: any, filter: Record<string, any> = {}) {
  for (const [key, expected] of Object.entries(filter)) {
    if (expected && typeof expected === "object" && Array.isArray(expected.$in)) {
      if (!expected.$in.includes(row[key])) return false
    } else if (row[key] !== expected) {
      return false
    }
  }
  return true
}

function makeBackend() {
  const state = {
    users: {
      ops_1: { id: "ops_1", email: "ops@indikart.test", role: "ops" },
      support_1: { id: "support_1", email: "support@indikart.test", role: "support" },
      finance_1: { id: "finance_1", email: "finance@indikart.test", role: "finance" },
    } as Record<string, { id: string; email: string; role: string }>,
    orders: [
      {
        id: "o1",
        display_id: 101,
        customer_id: "cus1",
        status: "completed",
        email: "buyer1@example.com",
        items: [
          { id: "li1", product_id: "p1", title: "Kashmiri Saffron" },
          { id: "li2", product_id: "p2", title: "Wooden Elephant" },
        ],
      },
      {
        id: "o_other",
        display_id: 102,
        customer_id: "cus2",
        status: "completed",
        email: "buyer2@example.com",
        items: [{ id: "li3", product_id: "p2", title: "Wooden Elephant" }],
      },
    ],
    products: [
      { id: "p1", title: "Kashmiri Saffron", handle: "saffron", vendor: { id: "v1", company_name: "Acme" } },
      { id: "p2", title: "Wooden Elephant", handle: "elephant", vendor: { id: "v1", company_name: "Acme" } },
    ],
    shipments: [{ id: "sh1", order_id: "o1", status: "delivered" }],
    reviews: [] as any[],
    tickets: [] as any[],
    messages: [] as any[],
    audits: [] as any[],
    vendors: {
      v1: { id: "v1", metadata: { login_email: "vendor1@indikart.test" } },
      v2: { id: "v2", metadata: { login_email: "vendor2@indikart.test" } },
    } as Record<string, { id: string; metadata: { login_email: string } }>,
    seq: 0,
  }

  const nextId = (prefix: string) => `${prefix}_${++state.seq}`

  const service = {
    query: {
      graph: async ({ entity, filters }: any) => {
        if (entity === "order") {
          return { data: state.orders.filter((row) => matches(row, filters ?? {})) }
        }
        if (entity === "product") {
          return { data: state.products.filter((row) => matches(row, filters ?? {})) }
        }
        return { data: [] }
      },
    },
    user: {
      retrieveUser: async (id: string) => {
        const user = state.users[id]
        if (!user) throw new Error("not found")
        return { id: user.id, email: user.email, metadata: { role: user.role } }
      },
    },
    vendor: {
      listVendorShipments: async (filter: any) =>
        state.shipments.filter((row) => matches(row, filter ?? {})),
      retrieveVendor: async (id: string) => {
        const vendor = state.vendors[id]
        if (!vendor) throw new Error("not found")
        return vendor
      },
    },
    catalog_extension: {
      listProductReviews: async (filter: any) =>
        state.reviews.filter((row) => matches(row, filter ?? {})),
      createProductReviews: async (data: any) => {
        const row = {
          id: nextId("prev"),
          created_at: new Date().toISOString(),
          ...data,
        }
        state.reviews.push(row)
        return row
      },
      updateProductReviews: async (data: any) => {
        const row = state.reviews.find((review) => review.id === data.id)
        if (!row) throw new Error("review not found")
        Object.assign(row, data)
        return row
      },
    },
    support: {
      listSupportTickets: async (filter: any) =>
        state.tickets.filter((row) => matches(row, filter ?? {})),
      listAndCountSupportTickets: async (filter: any) => {
        const rows = state.tickets.filter((row) => matches(row, filter ?? {}))
        return [rows, rows.length]
      },
      createSupportTickets: async (data: any) => {
        const row = {
          id: nextId("stick"),
          created_at: new Date().toISOString(),
          ...data,
        }
        state.tickets.push(row)
        return row
      },
      updateSupportTickets: async (data: any) => {
        const row = state.tickets.find((ticket) => ticket.id === data.id)
        if (!row) throw new Error("ticket not found")
        Object.assign(row, data)
        return row
      },
      listSupportTicketMessages: async (filter: any) =>
        state.messages.filter((row) => matches(row, filter ?? {})),
      createSupportTicketMessages: async (data: any) => {
        const row = {
          id: nextId("stmess"),
          created_at: new Date().toISOString(),
          ...data,
        }
        state.messages.push(row)
        return row
      },
    },
    admin_audit: {
      createAdminAuditLogs: async (data: any) => {
        state.audits.push(data)
        return data
      },
    },
  }

  const scope = {
    resolve(key: string) {
      if (key === Modules.USER || key === "user") return service.user
      if (key === ContainerRegistrationKeys.QUERY) return service.query
      if (key === "vendor") return service.vendor
      if (key === "catalog_extension") return service.catalog_extension
      if (key === "support") return service.support
      if (key === "admin_audit") return service.admin_audit
      throw new Error(`Unexpected service ${key}`)
    },
  }

  return { state, scope }
}

function makeReq(
  scope: any,
  opts: {
    actor?: { id?: string; email?: string } | null
    params?: Record<string, string>
    query?: Record<string, string>
    body?: Record<string, any>
  } = {}
) {
  return {
    scope,
    params: opts.params ?? {},
    query: opts.query ?? {},
    body: opts.body ?? {},
    auth_context: opts.actor ? { actor_id: opts.actor.id, email: opts.actor.email } : {},
  } as any
}

test("review lifecycle: ownership and delivery gates, moderation, public masking", async () => {
  const { state, scope } = makeBackend()
  const cus1 = { id: "cus1", email: "buyer1@example.com" }
  const cus2 = { id: "cus2", email: "buyer2@example.com" }

  // Foreign order is hidden; invalid input rejected.
  const foreign = makeRes()
  await submitReview(
    makeReq(scope, {
      actor: cus2,
      body: { order_id: "o1", product_id: "p1", rating: 5, body: "Excellent product quality." },
    }),
    foreign as any
  )
  assert.equal(foreign.statusCode, 404)

  const badRating = makeRes()
  await submitReview(
    makeReq(scope, {
      actor: cus1,
      body: { order_id: "o1", product_id: "p1", rating: 9, body: "Excellent product quality." },
    }),
    badRating as any
  )
  assert.equal(badRating.statusCode, 400)

  // Pre-delivery gate.
  state.shipments[0].status = "shipped"
  const notDelivered = makeRes()
  await submitReview(
    makeReq(scope, {
      actor: cus1,
      body: { order_id: "o1", product_id: "p1", rating: 5, body: "Excellent product quality." },
    }),
    notDelivered as any
  )
  assert.equal(notDelivered.statusCode, 409)

  state.shipments[0].status = "delivered"
  const created = makeRes()
  await submitReview(
    makeReq(scope, {
      actor: cus1,
      body: {
        order_id: "o1",
        product_id: "p1",
        order_line_item_id: "li1",
        rating: 5,
        title: "Great saffron",
        body: "Excellent product quality and packaging.",
      },
    }),
    created as any
  )
  assert.equal(created.statusCode, 201)
  assert.equal(created.body.review.status, "pending")
  assert.equal(created.body.review.vendor_id, "v1")
  assert.equal(state.reviews.length, 1)

  const duplicate = makeRes()
  await submitReview(
    makeReq(scope, {
      actor: cus1,
      body: { order_id: "o1", product_id: "p1", rating: 4, body: "Trying to review twice." },
    }),
    duplicate as any
  )
  assert.equal(duplicate.statusCode, 409)

  // Pending reviews stay off the public PDP.
  const before = makeRes()
  await publicReviews(makeReq(scope, { params: { id: "p1" } }), before as any)
  assert.equal(before.statusCode, 200)
  assert.equal(before.body.reviews.length, 0)
  assert.equal(before.body.aggregate.average, null)

  // Queue is ops/admin only; moderation publishes + audits.
  const supportQueue = makeRes()
  await adminReviews(
    makeReq(scope, { actor: { id: "support_1" }, query: { status: "pending" } }),
    supportQueue as any
  )
  assert.equal(supportQueue.statusCode, 403)

  const opsQueue = makeRes()
  await adminReviews(
    makeReq(scope, { actor: { id: "ops_1" }, query: { status: "pending" } }),
    opsQueue as any
  )
  assert.equal(opsQueue.statusCode, 200)
  assert.equal(opsQueue.body.reviews.length, 1)
  assert.equal(opsQueue.body.reviews[0].product_title, "Kashmiri Saffron")
  assert.equal(opsQueue.body.counts.pending, 1)

  const reviewId = state.reviews[0].id
  const badModeration = makeRes()
  await moderateReview(
    makeReq(scope, { actor: { id: "ops_1" }, params: { id: reviewId }, body: { status: "live" } }),
    badModeration as any
  )
  assert.equal(badModeration.statusCode, 400)

  const published = makeRes()
  await moderateReview(
    makeReq(scope, {
      actor: { id: "ops_1" },
      params: { id: reviewId },
      body: { status: "published", note: "Verified purchase" },
    }),
    published as any
  )
  assert.equal(published.statusCode, 200)
  assert.equal(published.body.review.status, "published")
  assert.equal(state.reviews[0].moderated_by, "ops@indikart.test")
  assert.equal(state.reviews[0].moderation_note, "Verified purchase")
  assert.equal(state.audits.at(-1).action, "review.published")

  const after = makeRes()
  await publicReviews(makeReq(scope, { params: { id: "p1" } }), after as any)
  assert.equal(after.body.reviews.length, 1)
  assert.equal(after.body.reviews[0].customer_label, "b***@example.com")
  assert.equal(after.body.reviews[0].customer_email, undefined)
  assert.deepEqual(after.body.aggregate, {
    count: 1,
    average: 5,
    distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 1 },
  })
})

test("buyer ticket lifecycle: ownership, operator reply, status transitions and closed guard", async () => {
  const { state, scope } = makeBackend()
  const cus1 = { id: "cus1", email: "buyer1@example.com" }
  const cus2 = { id: "cus2", email: "buyer2@example.com" }

  const anon = makeRes()
  await storeTickets.POST(makeReq(scope, { body: { subject: "Need help", body: "Please help me." } }), anon as any)
  assert.equal(anon.statusCode, 401)

  const short = makeRes()
  await storeTickets.POST(makeReq(scope, { actor: cus1, body: { subject: "Hi", body: "Short" } }), short as any)
  assert.equal(short.statusCode, 400)

  const foreignOrder = makeRes()
  await storeTickets.POST(
    makeReq(scope, {
      actor: cus1,
      body: { subject: "Order issue", body: "Wrong item delivered.", order_id: "o_other" },
    }),
    foreignOrder as any
  )
  assert.equal(foreignOrder.statusCode, 400)
  assert.equal(state.tickets.length, 0)

  const created = makeRes()
  await storeTickets.POST(
    makeReq(scope, {
      actor: cus1,
      body: { subject: "Order issue", body: "Wrong item delivered.", order_id: "o1" },
    }),
    created as any
  )
  assert.equal(created.statusCode, 201)
  assert.match(created.body.ticket.number, /^TCK-\d{4}-0001$/)
  assert.equal(created.body.ticket.requester_type, "customer")
  assert.equal(created.body.ticket.status, "open")
  assert.equal(created.body.message.sender_type, "customer")
  const ticketId = created.body.ticket.id
  assert.equal(state.messages.length, 1)

  // Another buyer cannot see or reply to this ticket.
  const foreignGet = makeRes()
  await getStoreTicket(makeReq(scope, { actor: cus2, params: { id: ticketId } }), foreignGet as any)
  assert.equal(foreignGet.statusCode, 404)
  const foreignReply = makeRes()
  await replyStoreTicket(
    makeReq(scope, { actor: cus2, params: { id: ticketId }, body: { body: "Hijack" } }),
    foreignReply as any
  )
  assert.equal(foreignReply.statusCode, 404)

  const list = makeRes()
  await storeTickets.GET(makeReq(scope, { actor: cus1 }), list as any)
  assert.equal(list.body.tickets.length, 1)
  assert.equal(list.body.tickets[0].id, ticketId)

  const detail = makeRes()
  await getStoreTicket(makeReq(scope, { actor: cus1, params: { id: ticketId } }), detail as any)
  assert.equal(detail.statusCode, 200)
  assert.equal(detail.body.messages.length, 1)

  // Admin queue: finance denied (and list route doesn't resolve services for denied).
  const financeQueue = makeRes()
  await adminTicketQueue(makeReq(scope, { actor: { id: "finance_1" } }), financeQueue as any)
  assert.equal(financeQueue.statusCode, 403)

  const supportQueue = makeRes()
  await adminTicketQueue(
    makeReq(scope, { actor: { id: "support_1" }, query: { status: "open" } }),
    supportQueue as any
  )
  assert.equal(supportQueue.statusCode, 200)
  assert.equal(supportQueue.body.count, 1)

  const emptyReply = makeRes()
  await replyAdminTicket(
    makeReq(scope, { actor: { id: "support_1" }, params: { id: ticketId }, body: { body: "  " } }),
    emptyReply as any
  )
  assert.equal(emptyReply.statusCode, 400)

  const replied = makeRes()
  await replyAdminTicket(
    makeReq(scope, {
      actor: { id: "support_1" },
      params: { id: ticketId },
      body: { body: "We are arranging a replacement." },
    }),
    replied as any
  )
  assert.equal(replied.statusCode, 200)
  assert.equal(replied.body.ticket.status, "answered")
  assert.equal(replied.body.ticket.assigned_to, "support@indikart.test")
  assert.equal(replied.body.message.sender_type, "user")
  assert.equal(state.audits.at(-1).action, "support_ticket.reply")

  const buyerReply = makeRes()
  await replyStoreTicket(
    makeReq(scope, {
      actor: cus1,
      params: { id: ticketId },
      body: { body: "Thanks, please share tracking." },
    }),
    buyerReply as any
  )
  assert.equal(buyerReply.statusCode, 200)
  assert.equal(buyerReply.body.ticket.status, "open")

  const invalidAnswered = makeRes()
  await setAdminTicketStatus(
    makeReq(scope, { actor: { id: "support_1" }, params: { id: ticketId }, body: { status: "answered" } }),
    invalidAnswered as any
  )
  assert.equal(invalidAnswered.statusCode, 400)

  const closed = makeRes()
  await setAdminTicketStatus(
    makeReq(scope, { actor: { id: "support_1" }, params: { id: ticketId }, body: { status: "closed" } }),
    closed as any
  )
  assert.equal(closed.statusCode, 200)
  assert.equal(closed.body.ticket.status, "closed")
  assert.equal(state.audits.at(-1).action, "support_ticket.closed")

  const replyClosed = makeRes()
  await replyStoreTicket(
    makeReq(scope, { actor: cus1, params: { id: ticketId }, body: { body: "One more thing" } }),
    replyClosed as any
  )
  assert.equal(replyClosed.statusCode, 409)

  const adminDetail = makeRes()
  await getAdminTicket(makeReq(scope, { actor: { id: "support_1" }, params: { id: ticketId } }), adminDetail as any)
  assert.equal(adminDetail.statusCode, 200)
  assert.equal(adminDetail.body.messages.length, 3)
})

test("vendor tickets use vendor identity and stay isolated from other vendors and buyers", async () => {
  const { state, scope } = makeBackend()

  const anon = makeRes()
  await vendorTickets.POST(makeReq(scope, { body: { subject: "Payout issue", body: "Where is my payout?" } }), anon as any)
  assert.equal(anon.statusCode, 401)

  const v1 = { id: "v1", email: "vendor1@indikart.test" }
  const v2 = { id: "v2", email: "vendor2@indikart.test" }
  const created = makeRes()
  await vendorTickets.POST(
    makeReq(scope, { actor: v1, body: { subject: "Payout issue", body: "Where is my payout?" } }),
    created as any
  )
  assert.equal(created.statusCode, 201)
  assert.match(created.body.ticket.number, /^TCK-\d{4}-0001$/)
  assert.equal(created.body.ticket.requester_type, "vendor")
  assert.equal(created.body.ticket.requester_email, "vendor1@indikart.test")

  const ticketId = created.body.ticket.id
  const own = makeRes()
  await getVendorTicket(makeReq(scope, { actor: v1, params: { id: ticketId } }), own as any)
  assert.equal(own.statusCode, 200)
  assert.equal(own.body.messages.length, 1)

  const otherVendor = makeRes()
  await getVendorTicket(makeReq(scope, { actor: v2, params: { id: ticketId } }), otherVendor as any)
  assert.equal(otherVendor.statusCode, 404)

  const buyer = makeRes()
  await getStoreTicket(
    makeReq(scope, { actor: { id: "cus1", email: "buyer1@example.com" }, params: { id: ticketId } }),
    buyer as any
  )
  assert.equal(buyer.statusCode, 404)
  assert.equal(state.tickets.length, 1)
})
