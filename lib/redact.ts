/** Strip tokens before a message is shown, stored, or sent to a crash hook. */
export function redactSensitive(message: string): string {
  return message
    .replace(/access_token=[^&\s#]+/gi, 'access_token=[redacted]')
    .replace(/Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi, 'Bearer [redacted]');
}
