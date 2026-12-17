export const noteLimit = 4000;
export type Wish = 'want' | 'dream';
export type VisitDate = { precision: 'year' | 'day'; value: string } | null;
export interface Visit {
  id: string;
  placeId: string;
  date: VisitDate;
  memory: string;
  createdAt: string;
  updatedAt: string;
}
export interface Preference {
  placeId: string;
  wish: Wish | null;
  savedAt: string | null;
  note: string;
}
export interface PlaceJournal {
  visits: Visit[];
  preference?: Preference;
}
export interface JournalRecords {
  visits: Visit[];
  preferences: Preference[];
}
export interface JournalSnapshot extends JournalRecords {
  revision: string;
  lastExportAt: string | null;
}
export interface JournalBackup extends JournalRecords {
  format: 'atlas-journal';
  schemaVersion: 1;
  catalogueVersion: string;
  exportedAt: string;
}
export type Edit =
  | { type: 'wish'; wish: Wish | null; note?: string }
  | { type: 'note'; note: string }
  | { type: 'add-visit'; date: VisitDate; memory: string; keepWish: boolean; note?: string }
  | { type: 'edit-visit'; id: string; date: VisitDate; memory: string }
  | { type: 'remove-visit'; id: string };

export const wishLabels = { want: 'Want to visit', dream: 'Dream' } as const;
export const emptyPlace: PlaceJournal = { visits: [] };

export function statusLabel({ visits, preference }: PlaceJournal) {
  const wish = preference?.wish;
  if (visits.length) return wish ? (wish === 'want' ? 'Visited · Want to return' : 'Visited · Dream return') : 'Visited';
  return wish ? wishLabels[wish] : 'Unexplored';
}

export function validVisitDate(date: VisitDate) {
  if (!date) return true;
  if (date.precision === 'year') return /^\d{4}$/.test(date.value) && date.value !== '0000';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date.value) || date.value.startsWith('0000')) return false;
  const calendar = new Date(`${date.value}T00:00:00Z`);
  return Number.isFinite(calendar.valueOf()) && calendar.toISOString().slice(0, 10) === date.value;
}

export function visitDateLabel(date: VisitDate) {
  if (!date) return 'Date unknown';
  if (date.precision === 'year') return date.value;
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeZone: 'UTC' })
    .format(new Date(`${date.value}T00:00:00Z`));
}

export function applyEdit(previous: PlaceJournal, placeId: string, change: Edit, now: string, newId: () => string): PlaceJournal {
  let { visits, preference } = previous;
  if ('date' in change && !validVisitDate(change.date)) throw new Error('Enter a valid calendar date.');
  if (('memory' in change && change.memory.length > noteLimit) ||
    ('note' in change && (change.note?.length ?? 0) > noteLimit)) throw new Error('Keep notes and memories within 4,000 characters.');

  if (change.type === 'edit-visit' || change.type === 'remove-visit') {
    if (!visits.some(({ id }) => id === change.id)) throw new Error('That visit has already been removed.');
    visits = change.type === 'remove-visit' ? visits.filter(({ id }) => id !== change.id) :
      visits.map((visit) => visit.id === change.id
        ? { ...visit, date: change.date, memory: change.memory, updatedAt: now } : visit);
  }

  if (change.type === 'add-visit') {
    visits = [...visits, {
      id: newId(), placeId, date: change.date, memory: change.memory, createdAt: now, updatedAt: now,
    }];
  }

  if (change.type === 'wish' || change.type === 'note' || change.type === 'add-visit') {
    const previousWish = preference?.wish ?? null;
    const wish = change.type === 'wish' ? change.wish :
      change.type === 'add-visit' && !change.keepWish ? null : previousWish;
    const note = change.note ?? preference?.note ?? '';
    preference = wish || note ? {
      placeId, wish, note, savedAt: wish ? (wish === previousWish ? preference?.savedAt ?? now : now) : null,
    } : undefined;
  }

  return { visits, preference };
}

export interface TravelMark { visited: boolean; wish: Wish | null }

export function travelMarks(records: JournalRecords | undefined) {
  const marks = new Map<string, TravelMark>();
  for (const { placeId } of records?.visits ?? []) {
    marks.set(placeId, { visited: true, wish: null });
  }
  for (const { placeId, wish } of records?.preferences ?? []) {
    if (wish) marks.set(placeId, { visited: marks.has(placeId), wish });
  }
  return marks;
}
