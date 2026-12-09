/** Console errors and warnings logged since the last call. */
export function takeConsole(): string[] {
  return ((globalThis as Record<string, unknown>).__omakaseConsole as string[]).splice(0);
}
