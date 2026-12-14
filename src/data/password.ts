/**
 * New passwords may not contain spaces anywhere: at the start, in the middle or at the end
 * (tabs and other Unicode spaces count too). Checked at sign-up only, by the form and the
 * server; sign-in still accepts older passwords exactly as typed. Nothing is trimmed: a new
 * password with a space is refused, never silently changed.
 */
export function hasSpace(password: string): boolean {
  return /\s/.test(password)
}
