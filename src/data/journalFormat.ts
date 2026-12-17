import { z } from 'zod';
import { noteLimit, validVisitDate } from '../domain/journal';
import type { JournalBackup, JournalRecords } from '../domain/journal';
import { catalogueVersion } from './places';

export const maximumBackupBytes = 32 * 1024 * 1024;
const placeId = z.string().regex(/^[a-z0-9-]{1,80}$/);
const timestamp = z.iso.datetime();
const visitDate = z.object({
  precision: z.enum(['day', 'year']), value: z.string().max(10),
}).nullable().refine(validVisitDate, 'Invalid visit date');
const visit = z.object({
  id: z.uuid(), placeId, date: visitDate, memory: z.string().max(noteLimit),
  createdAt: timestamp, updatedAt: timestamp,
});
const preference = z.object({
  placeId, wish: z.enum(['want', 'dream']).nullable(), savedAt: timestamp.nullable(), note: z.string().max(noteLimit),
}).refine((entry) => Boolean(entry.wish) === Boolean(entry.savedAt), 'Wish and saved date must agree');
const backupSchema = z.object({
  format: z.literal('atlas-journal'), schemaVersion: z.literal(1),
  catalogueVersion: z.string().min(1).max(100), exportedAt: timestamp,
  visits: z.array(visit).max(30_000), preferences: z.array(preference).max(15_000),
});

export function makeBackup(records: JournalRecords, now: string): JournalBackup {
  return {
    format: 'atlas-journal', schemaVersion: 1, catalogueVersion, exportedAt: now,
    visits: records.visits, preferences: records.preferences,
  };
}

export function parseBackup(text: string): JournalBackup {
  let content: unknown;
  try {
    content = JSON.parse(text);
  } catch {
    throw new Error('This file is not valid JSON.');
  }
  if (typeof content === 'object' && content !== null && 'format' in content &&
    content.format === 'atlas-journal' && 'schemaVersion' in content && content.schemaVersion !== 1) {
    throw new Error('Atlas does not support this backup version.');
  }
  const result = backupSchema.safeParse(content);
  if (!result.success) throw new Error('This file is not a valid Atlas backup. Check its dates and record fields.');
  const { visits, preferences } = result.data;
  if (new Set(visits.map(({ id }) => id)).size !== visits.length ||
    new Set(preferences.map(({ placeId: id }) => id)).size !== preferences.length) {
    throw new Error('This backup contains duplicate records.');
  }
  return result.data;
}
