export const storageKey = 'manetrack.v1';
export const supportUrl = 'https://manmatters.com/';
export const severity = ['None', 'Mild', 'Moderate', 'High', 'Very high'] as const;
export const changes = ['Improved', 'About the same', 'Worse', 'Unsure'] as const;
export type Change = (typeof changes)[number];
export type Mode = 'personal' | 'demo';

export type CheckIn = {
  id: string;
  recordedAt: string;
  date: string;
  shedding: number;
  discomfort: number;
  change: Change;
  days: number;
  worsening: boolean;
  concerns: boolean;
  support: boolean;
  notes: string;
};

export type Journey = { start: string; review: string; entries: CheckIn[] };
export type State = { mode: Mode; personal?: Journey; demo?: Journey };

export function readState(): State {
  try {
    const raw = localStorage.getItem(storageKey);
    if (raw) {
      const saved = JSON.parse(raw) as State;
      if (saved?.mode === 'personal' || saved?.mode === 'demo') return saved;
    }
  } catch {
    // A blocked or unavailable storage area still permits an in-memory session.
  }
  return { mode: 'personal' };
}

export function localDate(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function dateOffset(days: number) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return localDate(date);
}

export function daysBetween(start: string, end = localDate()) {
  return Math.round((Date.parse(end) - Date.parse(start)) / 86_400_000);
}

export function weekFor(start: string, end = localDate()) {
  return Math.floor(Math.max(0, daysBetween(start, end)) / 7) + 1;
}

export function formatDate(date: string, compact = false) {
  if (!date) return 'Not set';
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric', month: 'short', ...(compact ? {} : { year: 'numeric' }),
    timeZone: 'UTC',
  }).format(new Date(date));
}

export function history(journey: Journey) {
  return [...journey.entries].sort((a, b) => b.recordedAt.localeCompare(a.recordedAt));
}

export function makeDemo(): Journey {
  const samples = [
    { offset: -34, shedding: 3, discomfort: 2, days: 5, change: 'Unsure' },
    { offset: -27, shedding: 3, discomfort: 2, days: 6, change: 'About the same' },
    { offset: -20, shedding: 2, discomfort: 2, days: 5, change: 'Improved' },
    { offset: -13, shedding: 2, discomfort: 1, days: 7, change: 'Improved' },
    { offset: -6, shedding: 1, discomfort: 1, days: 6, change: 'Improved' },
  ] as const;
  return {
    start: dateOffset(-37),
    review: dateOffset(17),
    entries: samples.map(({ offset, ...sample }) => ({
      ...sample, id: `sample-${offset}`, date: dateOffset(offset),
      recordedAt: `${dateOffset(offset)}T10:00:00.000Z`,
      worsening: false, concerns: false, support: false, notes: '',
    })),
  };
}

export function needsSupport(entry?: CheckIn) {
  return Boolean(entry && (entry.worsening || entry.concerns || entry.support || entry.change === 'Worse'));
}

export function consultationSummary(journey: Journey, demo: boolean) {
  const entries = history(journey);
  const latest = entries[0];
  const duration = Math.max(0, daysBetween(journey.start));
  const concerns = entries.flatMap((entry) => {
    const flags = [
      entry.worsening || entry.change === 'Worse' ? 'Worsening symptoms reported' : '',
      entry.concerns ? 'New concerns reported' : '',
      entry.support ? 'Clinical support requested' : '',
    ].filter(Boolean);
    return flags.length || entry.notes ? [`${formatDate(entry.date)}: ${[...flags, entry.notes].filter(Boolean).join('. ')}`] : [];
  });
  const introduction = [
    ...(demo ? ['Demo journey. Includes fictional sample data.'] : []),
    `Prepared ${formatDate(localDate())}`,
  ];
  const sections = [
    { title: 'Treatment duration', lines: [
      `Started ${formatDate(journey.start)} · ${duration} ${duration === 1 ? 'day' : 'days'} elapsed · Week ${weekFor(journey.start)}`,
      `Clinician-provided review date: ${formatDate(journey.review)}`,
    ] },
    { title: 'Latest reported symptom changes', lines: [
      latest ? `${latest.change}. Shedding: ${severity[latest.shedding]}. Scalp discomfort: ${severity[latest.discomfort]}.` : 'No check-ins recorded.',
    ] },
    { title: 'Self-reported routine consistency', lines: [
      latest ? `Latest check-in: ${latest.days} of 7 days followed.` : 'No routine consistency recorded.',
    ] },
    { title: 'Weekly check-in history (latest first)', bulleted: entries.length > 0, lines: entries.length
      ? entries.map(entry => `Week ${weekFor(journey.start, entry.date)}, ${formatDate(entry.date)}: shedding ${severity[entry.shedding].toLowerCase()}, scalp discomfort ${severity[entry.discomfort].toLowerCase()}, perceived change ${entry.change.toLowerCase()}, routine followed ${entry.days}/7 days.`)
      : ['No check-ins recorded.'] },
    { title: 'Your concerns', bulleted: concerns.length > 0, lines: concerns.length ? concerns : ['No concerns or notes recorded.'] },
    { title: 'Questions to discuss with my clinician', bulleted: true, lines: [
      'What do the changes I recorded mean for my next review?',
      'Which changes should prompt me to contact you before the next review?',
      'What should I track between now and our next conversation?',
    ] },
  ];
  const text = [
    'ManeTrack | Consultation summary',
    ...introduction,
    ...sections.flatMap(section => ['', section.title, ...section.lines.map(line => section.bulleted ? `• ${line}` : line)]),
  ].join('\n');
  return { introduction, sections, text };
}
