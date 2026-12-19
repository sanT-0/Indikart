import assert from "node:assert/strict"
import test from "node:test"
import { parseReviewInput, parseReviewModeration, reviewAggregate } from "./reviews.ts"

test("review input validates rating and body", () => {
  const ok = parseReviewInput({ rating: 5, title: " Lovely ", body: " Beautiful craftsmanship. ", order_line_item_id: " item_1 " })
  assert.equal(ok.ok, true)
  if (ok.ok) {
    assert.equal(ok.input.rating, 5)
    assert.equal(ok.input.title, "Lovely")
    assert.equal(ok.input.order_line_item_id, "item_1")
  }
  assert.match((parseReviewInput({ rating: 0, body: "valid body here" }) as any).error, /whole number/)
  assert.match((parseReviewInput({ rating: 6, body: "valid body here" }) as any).error, /whole number/)
  assert.match((parseReviewInput({ rating: 4.5, body: "valid body here" }) as any).error, /whole number/)
  assert.match((parseReviewInput({ rating: 4, body: "ok" }) as any).error, /5 characters/)
  const noTitle = parseReviewInput({ rating: 4, body: "valid body here" })
  assert.equal(noTitle.ok, true)
  if (noTitle.ok) assert.equal(noTitle.input.title, null)
})

test("moderation accepts publish/reject with note", () => {
  assert.deepEqual(parseReviewModeration({ status: "published" }), { ok: true, status: "published", note: null })
  const rejected = parseReviewModeration({ status: " Rejected ", note: " Off-topic " })
  assert.equal(rejected.ok, true)
  if (rejected.ok) assert.equal(rejected.note, "Off-topic")
  assert.equal(parseReviewModeration({ status: "pending" }).ok, false)
})

test("aggregate computes average and distribution over published reviews", () => {
  const empty = reviewAggregate([])
  assert.equal(empty.count, 0)
  assert.equal(empty.average, null)

  const agg = reviewAggregate([{ rating: 5 }, { rating: 4 }, { rating: 4 }, { rating: 2 }])
  assert.equal(agg.count, 4)
  assert.equal(agg.average, 3.8)
  assert.deepEqual(agg.distribution, { 1: 0, 2: 1, 3: 0, 4: 2, 5: 1 })
})
