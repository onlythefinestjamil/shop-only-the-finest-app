import { secrets } from "base44:runtime";

/** Read a function secret from the Base44 secret store, then Deno.env. */
export function readFunctionSecret(name: string): string | undefined {
  try {
    const stored = secrets.get(name);
    if (typeof stored === "string" && stored.length > 0) return stored;
  } catch {
    // The secret store is only present inside Base44-hosted functions.
  }
  try {
    const fromEnv = Deno.env.get(name);
    if (typeof fromEnv === "string" && fromEnv.length > 0) return fromEnv;
  } catch {
    // Deno.env is only present inside the Base44/Deno runtime.
  }
  return undefined;
}
