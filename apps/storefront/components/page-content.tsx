import Link from 'next/link'
import { parseRichText } from '@/lib/rich-text'
import type { PageItem, PageSection } from '@/lib/i18n/pages/types'
import { PageSection as Section } from './static-page'

// Renders the translated static-page body: paragraphs, bulleted/numbered items
// and FAQ entries. Inline links use the `[[label|/path]]` markup.
function Rich({ text }: { text: string }) {
  return (
    <>
      {parseRichText(text).map((part, index) => {
        if (part.type === 'text') return <span key={index}>{part.text}</span>
        return part.href.startsWith('/') ? (
          <Link key={index} href={part.href}>
            {part.text}
          </Link>
        ) : (
          <a key={index} href={part.href}>
            {part.text}
          </a>
        )
      })}
    </>
  )
}

function Item({ item }: { item: PageItem }) {
  return (
    <>
      {item.label ? <strong>{item.label} </strong> : null}
      <Rich text={item.text} />
    </>
  )
}

export function PageSections({ sections }: { sections: PageSection[] }) {
  return (
    <>
      {sections.map((section) => (
        <Section key={section.title} title={section.title}>
          {section.paragraphs?.map((paragraph, index) => (
            <p key={index}>
              <Rich text={paragraph} />
            </p>
          ))}
          {section.items ? (
            section.ordered ? (
              <ol>
                {section.items.map((item, index) => (
                  <li key={index}>
                    <Item item={item} />
                  </li>
                ))}
              </ol>
            ) : (
              <ul>
                {section.items.map((item, index) => (
                  <li key={index}>
                    <Item item={item} />
                  </li>
                ))}
              </ul>
            )
          ) : null}
          {section.qa?.map((entry) => (
            <div key={entry.q}>
              <h3>{entry.q}</h3>
              <p>
                <Rich text={entry.a} />
              </p>
            </div>
          ))}
        </Section>
      ))}
    </>
  )
}
