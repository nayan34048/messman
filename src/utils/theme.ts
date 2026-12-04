export type ThemeMode = 'light' | 'dark';

export const THEME_STORAGE_KEY = 'mess_theme';

export function parseStoredTheme(raw: string | null | undefined): ThemeMode | null {
  if (raw === 'light' || raw === 'dark') return raw;
  return null;
}

export function resolveInitialTheme(
  stored: string | null | undefined,
  prefersDark: boolean
): ThemeMode {
  const parsed = parseStoredTheme(stored);
  if (parsed) return parsed;
  return prefersDark ? 'dark' : 'light';
}

export function toggleThemeValue(current: ThemeMode): ThemeMode {
  return current === 'dark' ? 'light' : 'dark';
}
