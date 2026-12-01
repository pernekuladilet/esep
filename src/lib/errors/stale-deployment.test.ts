import { describe, expect, it } from "vitest";
import { isStaleDeploymentError } from "./stale-deployment";

describe("isStaleDeploymentError", () => {
  it("recognizes an outdated Server Action / chunk after a deploy", () => {
    const action = new Error('Server Action "abc123" was not found on the server.');
    action.name = "UnrecognizedActionError";
    expect(isStaleDeploymentError(action)).toBe(true);
    const chunk = new Error("Loading chunk 42 failed.");
    chunk.name = "ChunkLoadError";
    expect(isStaleDeploymentError(chunk)).toBe(true);
  });

  it("does not treat real failures as a version mismatch", () => {
    expect(
      isStaleDeploymentError(
        new Error("Failed to load external module pdf-parse: ReferenceError: DOMMatrix is not defined"),
      ),
    ).toBe(false);
    expect(isStaleDeploymentError(new Error("An error occurred in the Server Components render."))).toBe(false);
    expect(isStaleDeploymentError(null)).toBe(false);
  });
});
