/** Passwords for new accounts may not contain any whitespace. Checked at sign-up only. */
export function hasSpace(password: string): boolean {
  return /\s/.test(password)
}
