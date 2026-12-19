// Shape of the translated static-page content (About, How it works, …).
// English is the source of truth; every other locale must supply the same
// structure. Link markup inside a string is `[[label|/path]]`.
export type PageItem = {
  /** Bold lead-in, e.g. "Account data:" — omitted when the item has no label. */
  label?: string
  text: string
}

export type PageQA = {
  q: string
  a: string
}

export type PageSection = {
  title: string
  paragraphs?: string[]
  items?: PageItem[]
  /** Render `items` as a numbered list instead of bullets. */
  ordered?: boolean
  qa?: PageQA[]
}

export type PageDoc = {
  title: string
  intro: string
  /** "Last updated: …" sentence, appended to the intro. */
  updated?: string
  sections: PageSection[]
}

export type DictPages = {
  about: PageDoc
  howItWorks: PageDoc
  exportShipping: PageDoc
  contact: PageDoc
  faq: PageDoc
  privacy: PageDoc
  terms: PageDoc
  returns: PageDoc
}
