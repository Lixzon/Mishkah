export const LIBRARY_FAVORITE_CATEGORIES = ['hadiths', 'duas', 'sayings', 'names', 'archives'] as const;

export type LibraryFavoriteCategory = (typeof LIBRARY_FAVORITE_CATEGORIES)[number];
export type LibraryFavorites = Record<LibraryFavoriteCategory, string[]>;

export function createEmptyLibraryFavorites(): LibraryFavorites {
  return { hadiths: [], duas: [], sayings: [], names: [], archives: [] };
}

export function normalizeLibraryFavorites(value: unknown): LibraryFavorites {
  const result = createEmptyLibraryFavorites();
  if (!value || typeof value !== 'object' || Array.isArray(value)) return result;

  const stored = value as Partial<Record<LibraryFavoriteCategory, unknown>>;
  for (const category of LIBRARY_FAVORITE_CATEGORIES) {
    const ids = stored[category];
    if (!Array.isArray(ids)) continue;
    result[category] = [...new Set(ids.filter((id): id is string => typeof id === 'string' && id.length > 0))];
  }
  return result;
}

export function toggleLibraryFavorite(
  favorites: LibraryFavorites,
  category: LibraryFavoriteCategory,
  id: string,
): LibraryFavorites {
  const selected = favorites[category];
  return {
    ...favorites,
    [category]: selected.includes(id)
      ? selected.filter((item) => item !== id)
      : [...selected, id],
  };
}
