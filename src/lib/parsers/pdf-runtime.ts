import type { PDFParse as PDFParseClass } from "pdf-parse";
import { ensureDOMMatrix } from "@/lib/parsers/dommatrix-polyfill";

let loading: Promise<typeof PDFParseClass> | null = null;

/**
 * Loads pdf-parse in a way that works in serverless Node (Vercel), not just
 * on a dev machine:
 *
 * 1. DOMMatrix is polyfilled *before* pdfjs-dist is evaluated — pdfjs calls
 *    `new DOMMatrix()` at module top level and would otherwise rely on the
 *    native `@napi-rs/canvas`, which Vercel's tracing doesn't bundle.
 * 2. The pdfjs worker is imported explicitly. It registers itself on
 *    `globalThis.pdfjsWorker`, so pdfjs runs it in-process ("fake worker")
 *    instead of resolving `./pdf.worker.mjs` at runtime — a path the bundler
 *    and the tracer can't see. A static specifier here gets it traced.
 * 3. Everything is a dynamic import, so a failure surfaces as a rejected
 *    promise inside the parser (→ "couldn't read PDF") instead of crashing
 *    the whole Server Action module at load time.
 */
// While loading, pdfjs tries to borrow DOMMatrix/ImageData/Path2D from the
// native @napi-rs/canvas and logs a warning for each one it can't get. Those
// are only used to *render* pages onto a canvas, which we never do (text and
// tables only; DOMMatrix is polyfilled), so these exact lines are noise in
// the Vercel logs. Only these known messages are dropped, only during import.
const EXPECTED_CANVAS_WARNINGS = [
  /^Warning: Cannot load "@napi-rs\/canvas" package/,
  /^Warning: Cannot polyfill `(ImageData|Path2D|DOMMatrix)`/,
];

async function withoutCanvasWarnings<T>(load: () => Promise<T>): Promise<T> {
  const original = console.warn;
  console.warn = (...args: unknown[]) => {
    const first = args[0];
    if (typeof first === "string" && EXPECTED_CANVAS_WARNINGS.some((re) => re.test(first))) return;
    original(...args);
  };
  try {
    return await load();
  } finally {
    console.warn = original;
  }
}

export function loadPdfParse(): Promise<typeof PDFParseClass> {
  loading ??= withoutCanvasWarnings(async () => {
    ensureDOMMatrix();
    await import("pdfjs-dist/legacy/build/pdf.worker.mjs");
    const { PDFParse } = await import("pdf-parse");
    return PDFParse;
  }).catch((error: unknown) => {
    loading = null; // allow a retry on the next request
    throw error;
  });
  return loading;
}
