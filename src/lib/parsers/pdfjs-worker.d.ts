// pdfjs-dist ships no typings for its worker entry; it's imported only for
// its side effect (registering `globalThis.pdfjsWorker`).
declare module "pdfjs-dist/legacy/build/pdf.worker.mjs";
