import { unstable_isUnrecognizedActionError } from "next/navigation";

// Errors that mean "this tab is running an older build than the server" —
// after a new deployment the browser still holds the previous JS, whose
// Server Action IDs / chunk URLs the new deployment no longer has. Only a
// full reload fixes these; every other error is a real failure and must
// not be disguised as "the site was updated".
const STALE_MESSAGE_PATTERNS = [
  /Server Action .* was not found on the server/i,
  /Failed to find Server Action/i,
  /Loading chunk [\w-]+ failed/i,
  /Loading CSS chunk/i,
  /Failed to fetch dynamically imported module/i,
  /error loading dynamically imported module/i,
  /Importing a module script failed/i,
];

export function isStaleDeploymentError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  if (unstable_isUnrecognizedActionError(error)) return true;
  const { name, message } = error as { name?: unknown; message?: unknown };
  if (name === "UnrecognizedActionError" || name === "ChunkLoadError") return true;
  return typeof message === "string" && STALE_MESSAGE_PATTERNS.some((re) => re.test(message));
}
