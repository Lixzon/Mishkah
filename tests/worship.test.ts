import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { EVENING_ADHKAR, HISN_AL_MUSLIM_DUAS, MORNING_ADHKAR, searchDuas } from '../src/domain/adhkar';
import { getDailyHadith, HADITH_COLLECTIONS, NAWAWI_FORTY, searchHadiths } from '../src/domain/hadith';
import { NAMES_OF_ALLAH } from '../src/data/namesOfAllah';
import {
  createEmptyLibraryFavorites,
  normalizeLibraryFavorites,
  toggleLibraryFavorite,
} from '../src/domain/libraryFavorites';
import {
  incrementDhikrCount,
  makeCustomDhikr,
  nextTasbeehCount,
  POST_SALAH_COUNTERS,
  resetPostSalahCounts,
  TASBEEH_PRESETS,
} from '../src/domain/tasbeeh';
import { computeUnlockedFeatures } from '../src/domain/streakRewards';
import { getContextualAnswer } from '../src/domain/assistant';

describe('offline worship library', () => {
  it('contains forty uniquely identified Nawawi teaching summaries', () => {
    assert.equal(NAWAWI_FORTY.length, 40);
    assert.equal(new Set(NAWAWI_FORTY.map((entry) => entry.id)).size, 40);
    assert.ok(NAWAWI_FORTY.every((entry) => entry.reference.includes('Al-Nawawi 40')));
  });

  it('includes all 99 Names of Allah for the Library grid', () => {
    assert.equal(NAMES_OF_ALLAH.length, 99);
    assert.deepEqual(NAMES_OF_ALLAH.map((name) => name.id), Array.from({ length: 99 }, (_, index) => index + 1));
    assert.ok(NAMES_OF_ALLAH.every((name) => name.arabic && name.transliteration && name.meaning));
  });

  it('includes Arabic text for three daily Hadith examples', () => {
    for (const id of ['bukhari-mercy', 'nawawi-3', 'nawawi-15']) {
      const hadith = HADITH_COLLECTIONS.find((entry) => entry.id === id);
      assert.match(hadith?.arabic ?? '', /[\u0600-\u06FF]/u);
    }
  });

  it('searches hadith by teaching, chapter, and collection', () => {
    assert.ok(searchHadiths('intentions', 'nawawi40').some((entry) => entry.id === 'nawawi-1'));
    assert.ok(searchHadiths('gentleness', 'muslim').some((entry) => entry.id === 'muslim-gentleness'));
    assert.equal(searchHadiths('care for neighbors', 'bukhari')[0]?.id, 'bukhari-neighbor');
    assert.equal(searchHadiths('mercy others')[0]?.id, 'bukhari-mercy');
    assert.deepEqual(searchHadiths('no matching hadith'), []);
  });

  it('selects one stable daily card for a given date', () => {
    const date = new Date('2026-11-06T09:00:00.000Z');
    assert.deepEqual(getDailyHadith(date), getDailyHadith(date));
    assert.ok(getDailyHadith(date).reference.length > 0);
  });

  it('keeps the daily Hadith rotation in Nawawi and makes Sahih collections available immediately', () => {
    const date = new Date('2026-11-06T09:00:00.000Z');
    assert.equal(getDailyHadith(date).collection, 'nawawi40');
    const extendedRotation = Array.from({ length: 48 }, (_, day) =>
      getDailyHadith(new Date(date.getTime() + day * 86_400_000), true),
    );
    assert.ok(extendedRotation.some((entry) => entry.collection !== 'nawawi40'));
    assert.equal(computeUnlockedFeatures(6).includes('extended-hadith'), false);
    assert.equal(computeUnlockedFeatures(7).includes('extended-hadith'), false);
    assert.ok(searchHadiths('', 'bukhari').length > 0);
    assert.ok(searchHadiths('', 'muslim').length > 0);
    assert.equal(computeUnlockedFeatures(14).includes('premium-theme-collection'), true);
    assert.equal(computeUnlockedFeatures(21).includes('reciter-library'), true);
  });

  it('normalizes and toggles saved Library favorites by category', () => {
    const empty = createEmptyLibraryFavorites();
    const selected = toggleLibraryFavorite(empty, 'hadiths', 'bukhari-mercy');
    assert.deepEqual(selected.hadiths, ['bukhari-mercy']);
    assert.deepEqual(toggleLibraryFavorite(selected, 'hadiths', 'bukhari-mercy').hadiths, []);
    assert.deepEqual(toggleLibraryFavorite(empty, 'archives', 'story:adam').archives, ['story:adam']);
    assert.deepEqual(
      normalizeLibraryFavorites({ duas: ['dua-travel', 'dua-travel', 3], unknown: ['item'] }),
      { hadiths: [], duas: ['dua-travel'], sayings: [], names: [], archives: [] },
    );
  });

  it('provides complete matching morning and evening routine entries', () => {
    assert.ok(MORNING_ADHKAR.length >= 8);
    assert.equal(EVENING_ADHKAR.length, MORNING_ADHKAR.length);
    for (const entries of [MORNING_ADHKAR, EVENING_ADHKAR]) {
      assert.equal(new Set(entries.map((entry) => entry.id)).size, entries.length);
      assert.ok(entries.every((entry) =>
        entry.arabic && entry.transliteration && entry.meaning && entry.reference && entry.count > 0,
      ));
      assert.ok(entries.every((entry) => !entry.transliteration.includes('…') && !entry.transliteration.includes('...')));
    }

    const morningOpening = MORNING_ADHKAR.find((entry) => entry.id === 'morning-opening');
    const eveningOpening = EVENING_ADHKAR.find((entry) => entry.id === 'evening-opening');
    assert.ok(morningOpening?.arabic.endsWith('الْمَصِيرُ'));
    assert.ok(eveningOpening?.arabic.endsWith('النُّشُورُ'));
    assert.equal(morningOpening?.reference, 'Jami‘ at-Tirmidhi 3391');
    assert.equal(MORNING_ADHKAR.find((entry) => entry.id === 'morning-afiyah')?.reference, 'Sunan Ibn Majah 3871');
    assert.equal(MORNING_ADHKAR.find((entry) => entry.id === 'morning-ayat-kursi')?.reference, 'Qur’an 2:255');
    assert.match(
      MORNING_ADHKAR.find((entry) => entry.id === 'morning-ayat-kursi')?.transliteration ?? '',
      /wa huwa-l-‘aliyyul-‘azim\.$/,
    );
  });

  it('finds supplications by context and category', () => {
    assert.equal(searchDuas('journey')[0]?.id, 'dua-travel');
    assert.equal(searchDuas('', 'sleep').length, 2);
    assert.ok(HISN_AL_MUSLIM_DUAS.every((dua) => dua.reference && dua.context));
    assert.equal(new Set(HISN_AL_MUSLIM_DUAS.map((dua) => dua.id)).size, HISN_AL_MUSLIM_DUAS.length);
    assert.ok(HISN_AL_MUSLIM_DUAS.every((dua) => dua.arabic && dua.transliteration && dua.meaning && dua.count > 0));
    assert.equal(searchDuas('سُبْحَانَ الَّذِي')[0]?.id, 'dua-travel');
    assert.equal(searchDuas('سبحان الذي')[0]?.id, 'dua-travel');
  });

  it('uses the requested tasbeeh targets and clamps progress', () => {
    assert.ok(TASBEEH_PRESETS.some((preset) => preset.category === 'post-salah' && preset.target === 33));
    assert.ok(TASBEEH_PRESETS.some((preset) => preset.category === 'forgiveness' && preset.target === 100));
    assert.equal(nextTasbeehCount(32, 33), 33);
    assert.equal(nextTasbeehCount(33, 33), 33);
    assert.equal(makeCustomDhikr('  Personal dhikr  ', 100, 1)?.label, 'Personal dhikr');
    assert.equal(makeCustomDhikr('', 100, 1), null);
  });

  it('keeps the five post-salah counters independent and preserves Astaghfirullah on prayer reset', () => {
    assert.deepEqual(POST_SALAH_COUNTERS.slice(0, 3).map((counter) => counter.target), [33, 33, 34]);
    assert.equal(incrementDhikrCount(33, 33), 33);
    assert.equal(incrementDhikrCount(1, null), 2);
    assert.deepEqual(
      resetPostSalahCounts({
        'post-salah-subhanallah': 33,
        'post-salah-alhamdulillah': 33,
        'post-salah-allahu-akbar': 34,
        'post-salah-astaghfirullah': 18,
        'post-salah-la-ilaha-illallah': 5,
      }),
      {
        'post-salah-subhanallah': 0,
        'post-salah-alhamdulillah': 0,
        'post-salah-allahu-akbar': 0,
        'post-salah-astaghfirullah': 18,
        'post-salah-la-ilaha-illallah': 0,
      },
    );
  });

  it('answers worship questions from the offline catalog and routes reciter help', () => {
    assert.match(getContextualAnswer('dua for travel').answer, /journey|return/i);
    assert.match(getContextualAnswer('open reciter library').answer, /21-day Mishkah practice streak/);
    assert.match(getContextualAnswer('qibla direction').answer, /Guidance → Qibla/);
  });
});