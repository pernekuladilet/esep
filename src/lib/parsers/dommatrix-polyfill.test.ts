import { describe, expect, it } from "vitest";
import { DOMMatrixPolyfill as M } from "./dommatrix-polyfill";

describe("DOMMatrixPolyfill", () => {
  it("defaults to identity and accepts 6- and 16-element inits", () => {
    expect(new M().isIdentity).toBe(true);
    const m = new M([2, 0, 0, 3, 10, 20]);
    expect([m.a, m.d, m.e, m.f]).toEqual([2, 3, 10, 20]);
    const m16 = new M(new M([1, 2, 3, 4, 5, 6]).toFloat64Array());
    expect([m16.a, m16.b, m16.c, m16.d, m16.e, m16.f]).toEqual([1, 2, 3, 4, 5, 6]);
  });

  it("composes like the spec (post-multiply for translate/scale)", () => {
    const m = new M().scaleSelf(2, -2).translateSelf(0, -5);
    expect(m.transformPoint({ x: 1, y: 0 })).toMatchObject({ x: 2, y: 10 });
  });

  it("inverts and pre-multiplies", () => {
    const m = new M([2, 1, 1, 3, 4, 5]);
    const id = m.multiply(m.inverse());
    [id.a, id.b, id.c, id.d, id.e, id.f].forEach((v, i) =>
      expect(v).toBeCloseTo([1, 0, 0, 1, 0, 0][i]),
    );
    const pre = new M([1, 0, 0, 1, 0, 0]).preMultiplySelf([1, 0, 0, 1, 7, 8]);
    expect([pre.e, pre.f]).toEqual([7, 8]);
  });
});
