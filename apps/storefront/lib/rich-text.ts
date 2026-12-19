// Inline link markup for translated page copy: `[[label|/path]]`. Keeps whole
// sentences translatable instead of splitting them around JSX anchors.
export type RichPart =
  | { type: 'text'; text: string }
  | { type: 'link'; text: string; href: string }

const LINK_MARKUP = /\[\[([^|\]]+)\|([^\]]+)\]\]/g

export function parseRichText(text: string): RichPart[] {
  const parts: RichPart[] = []
  let cursor = 0
  for (const match of text.matchAll(LINK_MARKUP)) {
    const index = match.index ?? 0
    if (index > cursor) parts.push({ type: 'text', text: text.slice(cursor, index) })
    parts.push({ type: 'link', text: match[1], href: match[2] })
    cursor = index + match[0].length
  }
  if (cursor < text.length) parts.push({ type: 'text', text: text.slice(cursor) })
  return parts
}
