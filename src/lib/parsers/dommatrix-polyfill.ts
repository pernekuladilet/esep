// Minimal pure-JS 2D `DOMMatrix` for Node/serverless.
//
// pdfjs-dist (inside pdf-parse) runs `new DOMMatrix()` at module top level
// (e.g. `const SCALE_MATRIX = new DOMMatrix()`), so merely importing it in a
// runtime without DOMMatrix throws "ReferenceError: DOMMatrix is not defined".
// pdfjs tries to borrow DOMMatrix from the native `@napi-rs/canvas` package,
// but loads it via `createRequire()` at runtime — invisible to Vercel's file
// tracing — so on Vercel the native module is missing and the import crashes.
//
// We only extract text/tables (no page rendering), so a correct 2D affine
// matrix is all pdfjs needs. Canvas-only globals (Path2D, ImageData) are not
// touched at import time and stay unpolyfilled on purpose.

type Init = ArrayLike<number> | { a: number; b: number; c: number; d: number; e: number; f: number };

export class DOMMatrixPolyfill {
  a = 1;
  b = 0;
  c = 0;
  d = 1;
  e = 0;
  f = 0;

  constructor(init?: Init | string) {
    if (init === undefined || typeof init === "string") return;
    if ("length" in init) {
      if (init.length === 6) {
        [this.a, this.b, this.c, this.d, this.e, this.f] = Array.from(init);
      } else if (init.length === 16) {
        // 4x4 column-major → keep the 2D components (m11 m12 m21 m22 m41 m42).
        this.a = init[0];
        this.b = init[1];
        this.c = init[4];
        this.d = init[5];
        this.e = init[12];
        this.f = init[13];
      } else {
        throw new TypeError("DOMMatrix init must have 6 or 16 elements");
      }
      return;
    }
    ({ a: this.a, b: this.b, c: this.c, d: this.d, e: this.e, f: this.f } = init);
  }

  static fromMatrix(other?: Init): DOMMatrixPolyfill {
    return new DOMMatrixPolyfill(other);
  }

  static fromFloat64Array(array: Float64Array): DOMMatrixPolyfill {
    return new DOMMatrixPolyfill(array);
  }

  static fromFloat32Array(array: Float32Array): DOMMatrixPolyfill {
    return new DOMMatrixPolyfill(array);
  }

  get m11() { return this.a; }
  set m11(v) { this.a = v; }
  get m12() { return this.b; }
  set m12(v) { this.b = v; }
  get m21() { return this.c; }
  set m21(v) { this.c = v; }
  get m22() { return this.d; }
  set m22(v) { this.d = v; }
  get m41() { return this.e; }
  set m41(v) { this.e = v; }
  get m42() { return this.f; }
  set m42(v) { this.f = v; }

  get is2D() {
    return true;
  }

  get isIdentity() {
    return this.a === 1 && this.b === 0 && this.c === 0 && this.d === 1 && this.e === 0 && this.f === 0;
  }

  private set6(a: number, b: number, c: number, d: number, e: number, f: number): this {
    this.a = a;
    this.b = b;
    this.c = c;
    this.d = d;
    this.e = e;
    this.f = f;
    return this;
  }

  /** this = this × other */
  multiplySelf(other?: Init): this {
    const o = new DOMMatrixPolyfill(other);
    return this.set6(
      this.a * o.a + this.c * o.b,
      this.b * o.a + this.d * o.b,
      this.a * o.c + this.c * o.d,
      this.b * o.c + this.d * o.d,
      this.a * o.e + this.c * o.f + this.e,
      this.b * o.e + this.d * o.f + this.f,
    );
  }

  /** this = other × this */
  preMultiplySelf(other?: Init): this {
    const o = new DOMMatrixPolyfill(other);
    return this.set6(
      o.a * this.a + o.c * this.b,
      o.b * this.a + o.d * this.b,
      o.a * this.c + o.c * this.d,
      o.b * this.c + o.d * this.d,
      o.a * this.e + o.c * this.f + o.e,
      o.b * this.e + o.d * this.f + o.f,
    );
  }

  translateSelf(tx = 0, ty = 0): this {
    return this.multiplySelf([1, 0, 0, 1, tx, ty]);
  }

  scaleSelf(scaleX = 1, scaleY = scaleX, scaleZ = 1, originX = 0, originY = 0): this {
    void scaleZ; // 2D only; kept for signature compatibility
    this.translateSelf(originX, originY);
    this.multiplySelf([scaleX, 0, 0, scaleY, 0, 0]);
    return this.translateSelf(-originX, -originY);
  }

  rotateSelf(degrees = 0): this {
    const rad = (degrees * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    return this.multiplySelf([cos, sin, -sin, cos, 0, 0]);
  }

  invertSelf(): this {
    const det = this.a * this.d - this.b * this.c;
    if (det === 0 || !Number.isFinite(det)) {
      return this.set6(NaN, NaN, NaN, NaN, NaN, NaN);
    }
    return this.set6(
      this.d / det,
      -this.b / det,
      -this.c / det,
      this.a / det,
      (this.c * this.f - this.d * this.e) / det,
      (this.b * this.e - this.a * this.f) / det,
    );
  }

  multiply(other?: Init) { return new DOMMatrixPolyfill(this).multiplySelf(other); }
  translate(tx?: number, ty?: number) { return new DOMMatrixPolyfill(this).translateSelf(tx, ty); }
  scale(sx?: number, sy?: number, sz?: number, ox?: number, oy?: number) {
    return new DOMMatrixPolyfill(this).scaleSelf(sx, sy, sz, ox, oy);
  }
  rotate(degrees?: number) { return new DOMMatrixPolyfill(this).rotateSelf(degrees); }
  inverse() { return new DOMMatrixPolyfill(this).invertSelf(); }

  transformPoint(point: { x?: number; y?: number; z?: number; w?: number } = {}) {
    const { x = 0, y = 0, z = 0, w = 1 } = point;
    return { x: this.a * x + this.c * y + this.e * w, y: this.b * x + this.d * y + this.f * w, z, w };
  }

  toFloat64Array() {
    return new Float64Array([this.a, this.b, 0, 0, this.c, this.d, 0, 0, 0, 0, 1, 0, this.e, this.f, 0, 1]);
  }

  toFloat32Array() {
    return new Float32Array(this.toFloat64Array());
  }

  toString() {
    return `matrix(${this.a}, ${this.b}, ${this.c}, ${this.d}, ${this.e}, ${this.f})`;
  }
}

/** Installs the polyfill only when the runtime has no DOMMatrix of its own. */
export function ensureDOMMatrix(): void {
  const g = globalThis as { DOMMatrix?: unknown };
  if (typeof g.DOMMatrix === "undefined") {
    g.DOMMatrix = DOMMatrixPolyfill;
  }
}
