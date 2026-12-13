const startedAt = Date.now();

/** Milliseconds since this module was first imported. Used as a startup mark, not a device benchmark. */
export function startupElapsedMs(): number {
  return Date.now() - startedAt;
}
