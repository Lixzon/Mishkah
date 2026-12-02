import * as Sharing from 'expo-sharing';
import ViewShot, { type ViewShotRef } from 'react-native-view-shot';
import { useRef, useState } from 'react';
import { Image, Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import {
  getRamadanCalendarDates,
  HIJRI_MONTHS,
  type IslamicDate,
  type UpcomingIslamicEvent,
} from '../domain/islamicCalendar';
import type { CalendarReference, EventResource, EventResourceType } from '../data/events';
import { addCalendarDays } from '../domain/prayer';

interface IslamicCalendarCardProps {
  cityName: string;
  currentDate: IslamicDate | null;
  error: string;
  events: readonly UpcomingIslamicEvent[];
  onNotice: (message: string) => void;
  onReadMore: (event: UpcomingIslamicEvent) => void;
}

interface EventDetails {
  lines: string[];
  references: readonly CalendarReference[];
  resources: readonly EventResource[];
}

/** Teal accent used on the calendar cards so the countdown reads first. */
const TEAL = '#7CC5A7';

const CALENDAR_PHOTOS = [
  require('../../assets/share-backgrounds/ocean.jpg'),
  require('../../assets/share-backgrounds/sky.jpg'),
  require('../../assets/share-backgrounds/skyline.jpg'),
  require('../../assets/share-backgrounds/snow.jpg'),
  require('../../assets/share-backgrounds/mountain-starry.jpg'),
  require('../../assets/share-backgrounds/mountain-valley.jpg'),
  require('../../assets/share-backgrounds/alpine-range.jpg'),
  require('../../assets/share-backgrounds/forest-sunrise.jpg'),
  require('../../assets/share-backgrounds/lakeshore.jpg'),
] as const;

const RESOURCE_ACTIONS: Record<EventResourceType, { label: string; icon: string }> = {
  video: { label: 'Watch', icon: '▶' },
  article: { label: 'Read', icon: '▤' },
  audio: { label: 'Listen', icon: '♫' },
};

function formatGregorianDate(date: string): string {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'long',
    timeZone: 'UTC',
  }).format(new Date(`${date}T12:00:00Z`));
}

function eventDetails(event: UpcomingIslamicEvent): EventDetails {
  const hijriDate = `${event.hijriDay} ${HIJRI_MONTHS[event.hijriMonth - 1]} ${event.hijriYear} AH`;
  const dateDetails = event.id === 'ramadan'
    ? (() => {
      const ramadan = getRamadanCalendarDates(event.date);
      const oddNightDates = ramadan.oddNights
        .map(({ hijriDay, beginsAt }) => `Night of ${hijriDay} Ramadan · sunset ${formatGregorianDate(beginsAt)}`)
        .join('; ');
      const firstFinalNight = ramadan.finalTenNights[0];
      return [
        `First fast: 1 Ramadan · ${formatGregorianDate(ramadan.firstFast)} (estimated). Ramadan begins at sunset on ${formatGregorianDate(addCalendarDays(ramadan.firstFast, -1))}.`,
        `Last fast: ${ramadan.finalHijriDay} Ramadan · ${formatGregorianDate(ramadan.lastFast)} (estimated). Ramadan ends at sunset that day.`,
        `Final ten nights: Ramadan ${firstFinalNight?.hijriDay ?? '21'}–${ramadan.finalHijriDay}. Each night begins at sunset on the previous Gregorian date.`,
        `Estimated odd nights: ${oddNightDates}.`,
      ];
    })()
    : [];

  return {
    lines: [
      event.summary,
      ...event.fullDetails,
      `Hijri date: ${hijriDate}.`,
      `Estimated Gregorian date: ${formatGregorianDate(event.date)}.`,
      ...dateDetails,
    ],
    references: event.references,
    resources: event.resources,
  };
}

function makeShareText(event: UpcomingIslamicEvent, details: EventDetails, cityName: string): string {
  const references = details.references.length
    ? `\n\nSources:\n${details.references.map(({ label, url }) => `${label}: ${url}`).join('\n')}`
    : '';
  const resources = details.resources.length
    ? `\n\nLearn more:\n${details.resources.map(({ type, url }) => `${RESOURCE_ACTIONS[type].label}: ${url}`).join('\n')}`
    : '';
  return [
    `Mishkah · Islamic calendar`,
    event.title,
    `Estimated date: ${formatGregorianDate(event.date)} · ${event.hijriDay} ${HIJRI_MONTHS[event.hijriMonth - 1]} ${event.hijriYear} AH`,
    ...details.lines,
    `Countdown: ${event.daysUntil === 0 ? 'Today' : `In ${event.daysUntil} days`}.`,
    `Dates are estimates for ${cityName} and may differ by local moon sighting.`,
  ].join('\n') + references + resources;
}

function escapeXml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function wrapText(lines: readonly string[], maxCharacters: number): string[] {
  return lines.flatMap((line) => {
    const words = line.split(/\s+/);
    const wrapped: string[] = [];
    let current = '';
    for (const word of words) {
      if (current && `${current} ${word}`.length > maxCharacters) {
        wrapped.push(current);
        current = word;
      } else {
        current = current ? `${current} ${word}` : word;
      }
    }
    if (current) wrapped.push(current);
    return wrapped;
  });
}

/** Clean, text-only countdown card (no photo) for sharing a single event. */
function makeCountdownSvg(event: UpcomingIslamicEvent, cityName: string): string {
  const titleLines = wrapText([event.title], 26).slice(0, 2);
  const titleSvg = titleLines.map((line, index) =>
    `<text x="88" y="${308 + index * 74}" fill="#FFFFFF" font-size="62" font-family="Georgia,serif">${escapeXml(line)}</text>`,
  ).join('');
  const dateY = 308 + titleLines.length * 74 + 8;
  const hijriDate = `${event.hijriDay} ${HIJRI_MONTHS[event.hijriMonth - 1]} ${event.hijriYear} AH`;
  const countdownSvg = event.daysUntil === 0
    ? `<text x="88" y="800" fill="${TEAL}" font-size="140" font-family="Georgia,serif" letter-spacing="4">TODAY</text>`
    : `<text x="88" y="836" fill="${TEAL}" font-size="230" font-family="Georgia,serif">${event.daysUntil}</text>
<text x="92" y="898" fill="#FFFFFF" fill-opacity=".68" font-size="27" font-family="Arial,Helvetica,sans-serif" letter-spacing="6">${event.daysUntil === 1 ? 'DAY TO GO' : 'DAYS TO GO'}</text>`;
  const caveat = wrapText(
    [`Estimated for ${cityName}; dates may differ by local moon sighting.`],
    52,
  ).map((line, index) =>
    `<text x="88" y="${1040 + index * 34}" fill="#FFFFFF" fill-opacity=".58" font-size="22" font-family="Arial,Helvetica,sans-serif">${escapeXml(line)}</text>`,
  ).join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
<defs>
<linearGradient id="countdownBg" x1="0" y1="0" x2="0.9" y2="1">
<stop offset="0" stop-color="#0C332E"/>
<stop offset=".55" stop-color="#06201D"/>
<stop offset="1" stop-color="#030D0C"/>
</linearGradient>
</defs>
<rect width="1080" height="1350" fill="url(#countdownBg)"/>
<rect x="54" y="54" width="972" height="1242" rx="38" fill="none" stroke="${TEAL}" stroke-opacity=".32" stroke-width="1.5"/>
<rect x="88" y="108" width="8" height="80" rx="4" fill="#E8C781"/>
<text x="124" y="140" fill="#F4E2B9" font-size="22" font-family="Arial,Helvetica,sans-serif" letter-spacing="3.4">MISHKAH · ISLAMIC CALENDAR</text>
${titleSvg}
<text x="88" y="${dateY}" fill="#FFFFFF" fill-opacity=".74" font-size="24" font-family="Arial,Helvetica,sans-serif">${escapeXml(hijriDate)} · ${escapeXml(formatGregorianDate(event.date))}</text>
${countdownSvg}
<rect x="88" y="966" width="72" height="3" rx="1.5" fill="#E8C781" fill-opacity=".85"/>
${caveat}
<text x="540" y="1226" text-anchor="middle" fill="#FFFFFF" font-size="34" font-family="Georgia,serif" letter-spacing="10">Mishkah</text>
<text x="540" y="1262" text-anchor="middle" fill="#FFFFFF" fill-opacity=".55" font-size="15" font-family="Arial,Helvetica,sans-serif" letter-spacing="4">BY LIXZON</text>
</svg>`;
}

export function IslamicCalendarCard({
  cityName,
  currentDate,
  error,
  events,
  onNotice,
  onReadMore,
}: IslamicCalendarCardProps) {
  const [expandedEventKey, setExpandedEventKey] = useState<string | null>(null);
  const [countdownEvent, setCountdownEvent] = useState<UpcomingIslamicEvent | null>(null);
  const countdownCardRef = useRef<ViewShotRef | null>(null);
  const expandedEvent = events.find((event) => `${event.id}:${event.hijriYear}` === expandedEventKey);

  /** One-tap share of a clean, text-only countdown image. */
  const shareCountdown = async (event: UpcomingIslamicEvent) => {
    try {
      if (Platform.OS === 'web') {
        const svg = makeCountdownSvg(event, cityName);
        const file = new File([svg], `mishkah-${event.id}-countdown.svg`, { type: 'image/svg+xml' });
        const webNavigator = navigator as Navigator & {
          share?: (data: ShareData) => Promise<void>;
          canShare?: (data: ShareData) => boolean;
        };
        if (webNavigator.share && webNavigator.canShare?.({ files: [file] })) {
          await webNavigator.share({
            title: `${event.title} · Mishkah`,
            text: makeShareText(event, eventDetails(event), cityName),
            files: [file],
          });
          onNotice('Countdown card shared.');
          return;
        }
        const objectUrl = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
        const anchor = document.createElement('a');
        anchor.href = objectUrl;
        anchor.download = `mishkah-${event.id}-countdown.svg`;
        anchor.click();
        window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
        onNotice('Countdown card downloaded.');
        return;
      }

      setCountdownEvent(event);
      await new Promise((resolve) => setTimeout(resolve, 150));
      if (!countdownCardRef.current || !(await Sharing.isAvailableAsync())) {
        setCountdownEvent(null);
        onNotice('Image sharing is not available on this device.');
        return;
      }
      const imageUri = await countdownCardRef.current.capture();
      setCountdownEvent(null);
      if (!imageUri) throw new Error('The countdown card image could not be captured.');
      await Sharing.shareAsync(imageUri, {
        mimeType: 'image/png',
        dialogTitle: `Share ${event.title} countdown`,
      });
    } catch (shareError) {
      setCountdownEvent(null);
      if (shareError instanceof Error && shareError.name === 'AbortError') return;
      onNotice(`Could not share the countdown: ${shareError instanceof Error ? shareError.message : 'sharing is unavailable'}`);
    }
  };

  const openExternalLink = async (label: string, url: string) => {
    try {
      await Linking.openURL(url);
    } catch (openError) {
      onNotice(`Could not open ${label}: ${openError instanceof Error ? openError.message : 'link handling is unavailable'}`);
    }
  };

  return (
    <View style={styles.calendarCard}>
      <Image source={CALENDAR_PHOTOS[8]} resizeMode="cover" style={StyleSheet.absoluteFill} />
      <View style={styles.calendarScrim} />
      <Text style={styles.eyebrow}>ISLAMIC CALENDAR · ESTIMATE</Text>
      {currentDate ? (
        <>
          <Text style={styles.currentDate}>
            {currentDate.day} {HIJRI_MONTHS[currentDate.month - 1]} {currentDate.year} AH
          </Text>
          <Text style={styles.location}>{cityName} · dates may differ by local moon sighting.</Text>
          {events.map((event) => {
            const eventKey = `${event.id}:${event.hijriYear}`;
            const expanded = expandedEventKey === eventKey;
            return (
              <View key={eventKey}>
                <View style={styles.eventRow}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ expanded }}
                    onPress={() => setExpandedEventKey(expanded ? null : eventKey)}
                    style={styles.eventRowMain}
                  >
                    <View style={styles.eventCopy}>
                      <Text style={styles.eventTitle}>{event.title}</Text>
                      <Text style={styles.eventDate}>
                        {event.hijriDay} {HIJRI_MONTHS[event.hijriMonth - 1]} · {formatGregorianDate(event.date)}
                      </Text>
                    </View>
                    <Text style={styles.countdown}>
                      {event.daysUntil === 0 ? (
                        <Text style={styles.countdownNumber}>Today</Text>
                      ) : (
                        <>In <Text style={styles.countdownNumber}>{event.daysUntil}</Text> days</>
                      )}
                    </Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Share countdown for ${event.title}`}
                    onPress={() => void shareCountdown(event)}
                    style={styles.countdownShare}
                  >
                    <Text style={styles.countdownShareGlyph}>⤴</Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={expanded ? `Collapse ${event.title}` : `Expand ${event.title}`}
                    accessibilityState={{ expanded }}
                    onPress={() => setExpandedEventKey(expanded ? null : eventKey)}
                    style={styles.chevronButton}
                  >
                    <Text style={styles.chevron}>{expanded ? '⌃' : '⌄'}</Text>
                  </Pressable>
                </View>
                {expanded && expandedEvent ? (
                  <View style={styles.expandedEvent}>
                    <Text style={styles.teaserTitle}>{expandedEvent.title}</Text>
                    <Text style={styles.teaserSummary}>{expandedEvent.summary}</Text>
                    <View style={styles.teaserActions}>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Read more about ${expandedEvent.title} in Mishkah`}
                        onPress={() => onReadMore(expandedEvent)}
                        style={[styles.teaserButton, styles.internalButton]}
                      >
                        <Text style={styles.teaserButtonText}>📖 Read More in Mishkah</Text>
                      </Pressable>
                      <Pressable
                        accessibilityRole="link"
                        accessibilityLabel={`Watch ${expandedEvent.title} on YouTube`}
                        onPress={() => void openExternalLink('YouTube', expandedEvent.youtubeUrl)}
                        style={[styles.teaserButton, styles.youtubeButton]}
                      >
                        <Text style={styles.teaserButtonText}>🎥 Watch on YouTube</Text>
                      </Pressable>
                      <Pressable
                        accessibilityRole="link"
                        accessibilityLabel={`Learn more about ${expandedEvent.title} online`}
                        onPress={() => void openExternalLink('the article', expandedEvent.articleUrl)}
                        style={[styles.teaserButton, styles.articleButton]}
                      >
                        <Text style={styles.teaserButtonText}>📚 Learn More Online</Text>
                      </Pressable>
                    </View>
                  </View>
                ) : null}
              </View>
            );
          })}
        </>
      ) : (
        <Text style={styles.location}>{error || 'Islamic calendar dates are unavailable.'}</Text>
      )}
      {countdownEvent ? (
        <ViewShot
          ref={countdownCardRef}
          options={{ format: 'png', quality: 1, result: 'tmpfile' }}
          style={styles.countdownCapture}
        >
          <Text style={styles.countdownCaptureEyebrow}>MISHKAH · ISLAMIC CALENDAR</Text>
          <Text style={styles.countdownCaptureTitle}>{countdownEvent.title}</Text>
          <Text style={styles.countdownCaptureDate}>
            {countdownEvent.hijriDay} {HIJRI_MONTHS[countdownEvent.hijriMonth - 1]} {countdownEvent.hijriYear} AH · {formatGregorianDate(countdownEvent.date)}
          </Text>
          <Text style={styles.countdownCaptureNumber}>
            {countdownEvent.daysUntil === 0 ? 'TODAY' : countdownEvent.daysUntil}
          </Text>
          <Text style={styles.countdownCaptureUnit}>
            {countdownEvent.daysUntil === 0 ? '' : countdownEvent.daysUntil === 1 ? 'DAY TO GO' : 'DAYS TO GO'}
          </Text>
          <Text style={styles.countdownCaptureCaveat}>Estimated for {cityName}; local moon sighting may differ.</Text>
          <Text style={styles.countdownCaptureBrand}>Mishkah</Text>
          <Text style={styles.countdownCaptureCredit}>BY LIXZON</Text>
        </ViewShot>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  calendarCard: { position: 'relative', overflow: 'hidden', padding: 14, marginTop: 9, borderRadius: 18, borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)', backgroundColor: '#14201D' },
  calendarScrim: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(5, 15, 13, 0.78)' },
  eyebrow: { color: '#E8D19A', fontSize: 9, fontWeight: '700', letterSpacing: 0.8 },
  currentDate: { color: '#FFFFFF', fontSize: 14, fontWeight: '700', marginTop: 7 },
  location: { color: 'rgba(255,255,255,0.84)', fontSize: 12, lineHeight: 18, marginTop: 7 },
  eventRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10, paddingTop: 7, marginTop: 6, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.23)' },
  eventRowMain: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  eventCopy: { flex: 1, minWidth: 0 },
  eventTitle: { color: '#FFFFFF', fontSize: 12, fontWeight: '600' },
  eventDate: { color: 'rgba(255,255,255,0.76)', fontSize: 9, lineHeight: 13, marginTop: 2 },
  chevronButton: { width: 34, height: 34, marginLeft: 4, alignItems: 'center', justifyContent: 'center' },
  countdown: { color: 'rgba(255,255,255,0.82)', fontSize: 11, fontWeight: '600' },
  countdownNumber: { color: TEAL, fontSize: 15, fontWeight: '800' },
  countdownShare: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(124,197,167,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(124,197,167,0.42)',
  },
  countdownShareGlyph: { color: TEAL, fontSize: 12, fontWeight: '800' },
  chevron: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  expandedEvent: { gap: 9, paddingTop: 12 },
  teaserTitle: { color: '#FFFFFF', fontSize: 15, fontWeight: '700', lineHeight: 20 },
  teaserSummary: { color: 'rgba(255,255,255,0.86)', fontSize: 12, lineHeight: 18 },
  teaserActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 3 },
  teaserButton: {
    minHeight: 44,
    flexGrow: 1,
    flexBasis: '44%',
    justifyContent: 'center',
    paddingHorizontal: 10,
    borderRadius: 22,
    borderWidth: 1,
  },
  internalButton: { backgroundColor: 'rgba(124,197,167,0.2)', borderColor: 'rgba(124,197,167,0.56)' },
  youtubeButton: { backgroundColor: 'rgba(225,75,75,0.2)', borderColor: 'rgba(255,125,125,0.5)' },
  articleButton: { backgroundColor: 'rgba(232,209,154,0.18)', borderColor: 'rgba(232,209,154,0.52)' },
  teaserButtonText: { color: '#FFFFFF', fontSize: 10, fontWeight: '700', textAlign: 'center' },
  countdownCapture: {
    position: 'absolute',
    left: -10000,
    top: 0,
    width: 360,
    height: 450,
    padding: 22,
    borderRadius: 20,
    backgroundColor: '#06201D',
  },
  countdownCaptureEyebrow: { color: '#F4E2B9', fontSize: 9, fontWeight: '700', letterSpacing: 2 },
  countdownCaptureTitle: { color: '#FFFFFF', fontSize: 22, fontWeight: '700', lineHeight: 28, marginTop: 16 },
  countdownCaptureDate: { color: 'rgba(255,255,255,0.72)', fontSize: 10, lineHeight: 15, marginTop: 8 },
  countdownCaptureNumber: { color: TEAL, fontSize: 64, fontWeight: '700', marginTop: 16 },
  countdownCaptureUnit: { color: 'rgba(255,255,255,0.68)', fontSize: 10, fontWeight: '700', letterSpacing: 3, marginTop: 2 },
  countdownCaptureCaveat: { color: 'rgba(255,255,255,0.55)', fontSize: 9, lineHeight: 13, marginTop: 16 },
  countdownCaptureBrand: { color: '#FFFFFF', fontSize: 18, letterSpacing: 5, textAlign: 'center', marginTop: 10 },
  countdownCaptureCredit: { color: 'rgba(255,255,255,0.55)', fontSize: 8, letterSpacing: 2, textAlign: 'center', marginTop: 4 },
});
