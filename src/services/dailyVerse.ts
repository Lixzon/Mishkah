import AsyncStorage from '@react-native-async-storage/async-storage';
import { getDailyQuranSchedule, utcDateKey } from '../domain/quranSchedule';

export interface DailyVerse {
  dateKey: string;
  globalAyah: number;
  surahNumber: number;
  surahName: string;
  ayahNumber: number;
  arabic: string;
  translation: string;
}

interface QuranCloudVerse {
  number: number;
  numberInSurah: number;
  text: string;
  edition: { identifier: string };
  surah: { number: number; englishName: string };
}

interface QuranCloudResponse {
  code: number;
  data: QuranCloudVerse[];
}

const STORAGE_PREFIX = 'mishkah.quran.daily-verse.schedule-v2';
const QURAN_API_BASE_URL = 'https://api.alquran.cloud/v1';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isQuranCloudVerse(value: unknown): value is QuranCloudVerse {
  if (!isRecord(value)) return false;
  const { edition, surah } = value;
  if (!isRecord(edition) || !isRecord(surah)) return false;
  return Number.isInteger(value.number) &&
    Number.isInteger(value.numberInSurah) &&
    typeof value.text === 'string' &&
    typeof edition.identifier === 'string' &&
    Number.isInteger(surah.number) &&
    typeof surah.englishName === 'string';
}

function cachedVerse(value: string | null, dateKey: string, globalAyah: number): DailyVerse | null {
  if (!value) return null;
  try {
    const parsed: unknown = JSON.parse(value);
    if (
      typeof parsed === 'object' &&
      parsed !== null &&
      'dateKey' in parsed &&
      parsed.dateKey === dateKey &&
      'globalAyah' in parsed &&
      parsed.globalAyah === globalAyah &&
      'surahNumber' in parsed &&
      Number.isInteger(parsed.surahNumber) &&
      'surahName' in parsed &&
      typeof parsed.surahName === 'string' &&
      'ayahNumber' in parsed &&
      Number.isInteger(parsed.ayahNumber) &&
      'arabic' in parsed &&
      typeof parsed.arabic === 'string' &&
      'translation' in parsed &&
      typeof parsed.translation === 'string'
    ) {
      return {
        dateKey,
        globalAyah,
        surahNumber: parsed.surahNumber as number,
        surahName: parsed.surahName,
        ayahNumber: parsed.ayahNumber as number,
        arabic: parsed.arabic,
        translation: parsed.translation,
      };
    }
  } catch {
    return null;
  }
  return null;
}

async function fetchQuranCloudVerses(globalAyah: number): Promise<QuranCloudVerse[]> {
  const url = `${QURAN_API_BASE_URL}/ayah/${globalAyah}/editions/quran-uthmani,en.sahih`;
  const response = await fetch(url);
  if (!response.ok) throw new Error(`The Quran source could not load today’s verse (HTTP ${response.status}).`);
  const value: unknown = await response.json();
  if (!isRecord(value) || value.code !== 200 || !Array.isArray(value.data)) {
    throw new Error('The Quran source returned an invalid verse response.');
  }
  const verses = value.data.filter(isQuranCloudVerse);
  if (verses.length !== 2) throw new Error('The Quran source did not return Arabic and translation editions.');
  return verses;
}

export async function getDailyVerse(
  date = new Date(),
  forceRefresh = false,
): Promise<DailyVerse> {
  const dateKey = utcDateKey(date);
  const { globalAyah, surah: expectedSurah, ayah: expectedAyah } = getDailyQuranSchedule(date);
  const storageKey = `${STORAGE_PREFIX}:${dateKey}`;
  if (!forceRefresh) {
    const cached = cachedVerse(await AsyncStorage.getItem(storageKey), dateKey, globalAyah);
    if (cached) return cached;
  }

  const verses = await fetchQuranCloudVerses(globalAyah);
  const arabic = verses.find((verse) => verse.edition.identifier === 'quran-uthmani');
  const translation = verses.find((verse) => verse.edition.identifier === 'en.sahih');
  if (!arabic || !translation) throw new Error('The Quran source returned unexpected editions.');
  if (
    arabic.number !== globalAyah ||
    translation.number !== globalAyah ||
    arabic.surah.number !== expectedSurah ||
    translation.surah.number !== expectedSurah ||
    arabic.numberInSurah !== expectedAyah ||
    translation.numberInSurah !== expectedAyah ||
    arabic.surah.englishName !== translation.surah.englishName
  ) {
    throw new Error('The Quran source returned a different verse than the shared schedule selected.');
  }

  const result: DailyVerse = {
    dateKey,
    globalAyah,
    surahNumber: arabic.surah.number,
    surahName: arabic.surah.englishName,
    ayahNumber: arabic.numberInSurah,
    arabic: arabic.text,
    translation: translation.text,
  };
  await AsyncStorage.setItem(storageKey, JSON.stringify(result));
  return result;
}
