/** Local handles of products opened in this app. Not an account record. */

export function rememberHandle(handles: string[], handle: string, limit = 8): string[] {
  if (!handle) return handles.slice(0, limit);
  return [handle, ...handles.filter((item) => item !== handle)].slice(0, limit);
}
