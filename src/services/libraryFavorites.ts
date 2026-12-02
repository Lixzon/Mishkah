import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createEmptyLibraryFavorites,
  normalizeLibraryFavorites,
  type LibraryFavorites,
} from '../domain/libraryFavorites';

const STORAGE_KEY = 'mishkah.library.favorites.v1';
let writeQueue: Promise<void> = Promise.resolve();

export async function loadLibraryFavorites(): Promise<LibraryFavorites> {
  const stored = await AsyncStorage.getItem(STORAGE_KEY);
  if (stored === null) return createEmptyLibraryFavorites();

  let parsed: unknown;
  try {
    parsed = JSON.parse(stored);
  } catch {
    throw new Error('Saved Library favorites could not be read because the stored data is invalid.');
  }
  return normalizeLibraryFavorites(parsed);
}

export function saveLibraryFavorites(favorites: LibraryFavorites): Promise<void> {
  const serialized = JSON.stringify(favorites);
  const operation = writeQueue.then(() => AsyncStorage.setItem(STORAGE_KEY, serialized));
  writeQueue = operation.catch(() => undefined);
  return operation;
}
