export interface CalendarReference {
  label: string;
  url: string;
}

export type EventResourceType = 'video' | 'article' | 'audio';

export interface EventResource {
  type: EventResourceType;
  url: string;
}

export interface IslamicEvent {
  id: string;
  title: string;
  hijriMonth: number;
  hijriDay: number;
  summary: string;
  fullDetails: readonly string[];
  references: readonly CalendarReference[];
  resources: readonly EventResource[];
  youtubeUrl: string;
  articleUrl: string;
}

const ramadanResources: readonly EventResource[] = [
  { type: 'video', url: 'https://www.youtube.com/results?search_query=Ramadan+Quran+2%3A183-185' },
  { type: 'article', url: 'https://quran.com/2/183-185' },
  { type: 'audio', url: 'https://quran.com/2/183-185' },
];

export const ISLAMIC_EVENTS: readonly IslamicEvent[] = [
  {
    id: 'islamic-new-year',
    title: 'Islamic New Year',
    hijriMonth: 1,
    hijriDay: 1,
    summary: 'The first day of Muharram marks the start of a new Hijri year. The calendar date alone does not prescribe a special act of worship.',
    fullDetails: [],
    references: [],
    resources: [],
    youtubeUrl: 'https://www.youtube.com/results?search_query=Islamic+New+Year+Hijri+calendar',
    articleUrl: 'https://www.britannica.com/topic/Islamic-calendar',
  },
  {
    id: 'ashura',
    title: 'Day of Ashura',
    hijriMonth: 1,
    hijriDay: 10,
    summary: 'Ashura is the tenth day of Muharram. Some Muslims observe fasting on this day; check trusted local guidance for its practice.',
    fullDetails: ['Fasting on Ashura is reported in the Sunnah. Local scholars can advise on related observances and practice.'],
    references: [],
    resources: [],
    youtubeUrl: 'https://www.youtube.com/results?search_query=Day+of+Ashura+meaning+and+fasting',
    articleUrl: 'https://sunnah.com/bukhari:2004',
  },
  {
    id: 'ramadan',
    title: 'Ramadan begins',
    hijriMonth: 9,
    hijriDay: 1,
    summary: 'A month of fasting, worship, and reflection, beginning at sunset before the first fast.',
    fullDetails: [
      'Fasting during Ramadan is prescribed for believers, with concessions described in Qur’an 2:183–185.',
      'Laylat al-Qadr is sought in the odd nights of the final ten nights; its exact night is not known in advance.',
    ],
    references: [
      { label: 'Qur’an 2:183–185', url: 'https://quran.com/2/183-185' },
      { label: 'Qur’an 97:1–5', url: 'https://quran.com/97/1-5' },
      { label: 'Sahih al-Bukhari 2024', url: 'https://sunnah.com/bukhari:2024' },
    ],
    resources: ramadanResources,
    youtubeUrl: 'https://www.youtube.com/results?search_query=Ramadan+Quran+2%3A183-185',
    articleUrl: 'https://quran.com/2/183-185',
  },
  {
    id: 'eid-al-fitr',
    title: 'Eid al-Fitr',
    hijriMonth: 10,
    hijriDay: 1,
    summary: 'Eid al-Fitr marks the end of Ramadan and begins on 1 Shawwal, subject to local moon sighting.',
    fullDetails: [
      'The estimated date may differ from local announcements based on moon sighting.',
      'Check trusted local guidance for Eid prayer arrangements and the timing of zakat al-fitr.',
    ],
    references: [
      { label: 'Qur’an 2:185', url: 'https://quran.com/2/185' },
      { label: 'Sahih al-Bukhari 953', url: 'https://sunnah.com/bukhari:953' },
    ],
    resources: [
      { type: 'video', url: 'https://www.youtube.com/results?search_query=Eid+al-Fitr+prayer+and+meaning' },
      { type: 'article', url: 'https://quran.com/2/185' },
      { type: 'audio', url: 'https://quran.com/2/185' },
    ],
    youtubeUrl: 'https://www.youtube.com/results?search_query=Eid+al-Fitr+prayer+and+meaning',
    articleUrl: 'https://sunnah.com/bukhari:953',
  },
  {
    id: 'day-of-arafah',
    title: 'Day of Arafah',
    hijriMonth: 12,
    hijriDay: 9,
    summary: 'The ninth day of Dhu al-Hijjah falls during the Hajj season, one day before Eid al-Adha.',
    fullDetails: ['The Day of Arafah is associated with Hajj and is observed on 9 Dhu al-Hijjah. Fasting is voluntary for those not performing Hajj; follow trusted guidance for personal circumstances.'],
    references: [],
    resources: [],
    youtubeUrl: 'https://www.youtube.com/results?search_query=Day+of+Arafah+Hajj',
    articleUrl: 'https://sunnah.com/muslim:1162',
  },
  {
    id: 'eid-al-adha',
    title: 'Eid al-Adha',
    hijriMonth: 12,
    hijriDay: 10,
    summary: 'The tenth day of Dhu al-Hijjah marks Eid al-Adha. Its date is an estimate and can differ with local moon sighting.',
    fullDetails: ['Eid al-Adha begins on 10 Dhu al-Hijjah. Dates and local prayer arrangements should be confirmed with your local community.'],
    references: [],
    resources: [],
    youtubeUrl: 'https://www.youtube.com/results?search_query=Eid+al-Adha+meaning+and+prayer',
    articleUrl: 'https://www.britannica.com/topic/Eid-al-Adha',
  },
];
