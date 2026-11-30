import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { MarkdownLite } from "./markdown-lite";

describe("MarkdownLite", () => {
  it("renders **bold** spans as <strong>", () => {
    render(<MarkdownLite text="Доход вырос на **12%** за месяц." />);
    const strong = screen.getByText("12%");
    expect(strong.tagName).toBe("STRONG");
  });

  it("renders a bullet list as actual <li> items, not literal dashes", () => {
    render(<MarkdownLite text={"Траты:\n- Аренда\n- Зарплата"} />);
    expect(screen.getByText("Аренда").tagName).toBe("LI");
    expect(screen.getByText("Зарплата").tagName).toBe("LI");
    expect(screen.queryByText(/^-\s/)).not.toBeInTheDocument();
  });

  it("renders a numbered list as <ol><li>", () => {
    const { container } = render(<MarkdownLite text={"1. Первое\n2. Второе"} />);
    expect(container.querySelector("ol")).not.toBeNull();
    expect(screen.getByText("Первое").tagName).toBe("LI");
  });

  it("never injects raw HTML from the model's text — it's always escaped as text", () => {
    const malicious = "Обычный текст <img src=x onerror=alert(1)> и **жирный**";
    const { container } = render(<MarkdownLite text={malicious} />);
    // No <img> element was created; the tag shows up only as literal text.
    expect(container.querySelector("img")).toBeNull();
    expect(container.textContent).toContain("<img src=x onerror=alert(1)>");
  });

  it("treats a lone double-asterisk pair with no closing marker as plain text", () => {
    const { container } = render(<MarkdownLite text="Это **не закрыто" />);
    expect(container.querySelector("strong")).toBeNull();
    expect(container.textContent).toBe("Это **не закрыто");
  });
});
