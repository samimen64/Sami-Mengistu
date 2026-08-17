import { Fragment } from "react"

// Lightweight formatter for the coach's responses: supports paragraphs,
// bullet / numbered lists, and **bold** emphasis. Keeps output clean without
// pulling in a full markdown dependency.

function renderInline(text: string, keyBase: string) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g)
  return parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={`${keyBase}-${i}`} className="font-semibold text-foreground">
          {part.slice(2, -2)}
        </strong>
      )
    }
    return <Fragment key={`${keyBase}-${i}`}>{part}</Fragment>
  })
}

export function MessageContent({ text }: { text: string }) {
  const lines = text.split("\n")
  const blocks: React.ReactNode[] = []
  let listItems: { ordered: boolean; content: string }[] = []

  const flushList = (key: string) => {
    if (listItems.length === 0) return
    const ordered = listItems[0].ordered
    const items = listItems.map((li, i) => (
      <li key={`${key}-li-${i}`} className="leading-relaxed">
        {renderInline(li.content, `${key}-li-${i}`)}
      </li>
    ))
    blocks.push(
      ordered ? (
        <ol key={key} className="ml-5 list-decimal space-y-1">
          {items}
        </ol>
      ) : (
        <ul key={key} className="ml-5 list-disc space-y-1 marker:text-primary">
          {items}
        </ul>
      ),
    )
    listItems = []
  }

  lines.forEach((raw, i) => {
    const line = raw.trim()
    const bullet = line.match(/^[-*•]\s+(.*)/)
    const numbered = line.match(/^\d+[.)]\s+(.*)/)

    if (bullet) {
      listItems.push({ ordered: false, content: bullet[1] })
    } else if (numbered) {
      listItems.push({ ordered: true, content: numbered[1] })
    } else {
      flushList(`list-${i}`)
      if (line.length > 0) {
        blocks.push(
          <p key={`p-${i}`} className="leading-relaxed">
            {renderInline(line, `p-${i}`)}
          </p>,
        )
      }
    }
  })
  flushList("list-end")

  return <div className="space-y-2.5 text-sm">{blocks}</div>
}
