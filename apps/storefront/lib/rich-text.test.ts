import test from "node:test"
import assert from "node:assert/strict"
import { parseRichText } from "./rich-text.ts"

test("plain text stays a single text part", () => {
  assert.deepEqual(parseRichText("Just words."), [{ type: "text", text: "Just words." }])
})

test("a link splits the sentence into text and link parts", () => {
  assert.deepEqual(parseRichText("Write to [[support|mailto:support@example.com]] today."), [
    { type: "text", text: "Write to " },
    { type: "link", text: "support", href: "mailto:support@example.com" },
    { type: "text", text: " today." },
  ])
})

test("two links in one string are both parsed", () => {
  const parts = parseRichText("See [[export|/export-shipping]] and [[returns|/returns]].")
  assert.deepEqual(parts.filter((part) => part.type === "link"), [
    { type: "link", text: "export", href: "/export-shipping" },
    { type: "link", text: "returns", href: "/returns" },
  ])
})

test("unbalanced markup is left as text", () => {
  assert.deepEqual(parseRichText("Broken [[link"), [{ type: "text", text: "Broken [[link" }])
})

test("an empty string yields no parts", () => {
  assert.deepEqual(parseRichText(""), [])
})
