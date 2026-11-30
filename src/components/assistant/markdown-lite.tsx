import { Fragment, type ReactNode } from "react";

// Deliberately not a full markdown library and never dangerouslySetInnerHTML
// — this only ever turns the model's text into React elements, so there is
// no HTML string to sanitize and no injection surface: React escapes every
// text node it renders regardless of what the model wrote.
function renderInline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) => {
    if (part.length > 4 && part.startsWith("**") && part.endsWith("**")) {
      return <strong key={i}>{part.slice(2, -2)}</strong>;
    }
    return <Fragment key={i}>{part}</Fragment>;
  });
}

type ListBlock = { type: "ul" | "ol"; items: string[] };

export function MarkdownLite({ text }: { text: string }) {
  const lines = text.split("\n");
  const blocks: ReactNode[] = [];
  let list: ListBlock | null = null;

  function flushList() {
    if (!list) return;
    const items = list.items;
    blocks.push(
      list.type === "ul" ? (
        <ul key={blocks.length} className="list-disc space-y-0.5 pl-5">
          {items.map((item, i) => (
            <li key={i}>{renderInline(item)}</li>
          ))}
        </ul>
      ) : (
        <ol key={blocks.length} className="list-decimal space-y-0.5 pl-5">
          {items.map((item, i) => (
            <li key={i}>{renderInline(item)}</li>
          ))}
        </ol>
      ),
    );
    list = null;
  }

  for (const rawLine of lines) {
    const line = rawLine.trim();
    const bullet = line.match(/^[-*]\s+(.*)/);
    const numbered = line.match(/^\d+\.\s+(.*)/);

    if (bullet) {
      if (!list || list.type !== "ul") {
        flushList();
        list = { type: "ul", items: [] };
      }
      list.items.push(bullet[1]);
    } else if (numbered) {
      if (!list || list.type !== "ol") {
        flushList();
        list = { type: "ol", items: [] };
      }
      list.items.push(numbered[1]);
    } else {
      flushList();
      if (line.length > 0) {
        blocks.push(<p key={blocks.length}>{renderInline(line)}</p>);
      }
    }
  }
  flushList();

  return <div className="flex flex-col gap-1.5">{blocks}</div>;
}
