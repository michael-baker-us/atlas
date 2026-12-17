import 'fake-indexeddb/auto';
import Dexie from 'dexie';
import { afterEach, beforeEach, expect, test } from 'vitest';
import { makeBackup, parseBackup } from '../src/data/journalFormat';
import { JournalConflict, JournalRepository } from '../src/data/journalRepository';
import { statusLabel, travelMarks, validVisitDate } from '../src/domain/journal';

let repository: JournalRepository;
beforeEach(() => { repository = new JournalRepository(`atlas-test-${crypto.randomUUID()}`); });
afterEach(async () => { await repository.delete(); });

test('wishes, visit, return wish, note retention and Undo follow the product rules', async () => {
  expect(statusLabel({ visits: [] })).toBe('Unexplored');
  await repository.edit('prt', { type: 'wish', wish: 'want', note: 'Ride the train to Porto' });
  let snapshot = await repository.snapshot();
  expect(travelMarks(snapshot).get('prt')).toEqual({ visited: false, wish: 'want' });
  await repository.edit('prt', { type: 'wish', wish: 'dream' });
  expect((await repository.snapshot()).preferences[0].wish).toBe('dream');

  const receipt = await repository.edit('prt', { type: 'add-visit', date: null, memory: 'First trip', keepWish: false });
  snapshot = await repository.snapshot();
  expect(snapshot.visits[0].date).toBeNull();
  expect(snapshot.preferences[0]).toMatchObject({ wish: null, note: 'Ride the train to Porto' });
  expect(travelMarks(snapshot).get('prt')).toEqual({ visited: true, wish: null });

  await repository.undo(receipt);
  snapshot = await repository.snapshot();
  expect(snapshot.visits).toHaveLength(0);
  expect(snapshot.preferences[0].wish).toBe('dream');

  await repository.edit('prt', { type: 'add-visit', date: { precision: 'year', value: '2021' }, memory: '', keepWish: true });
  expect((await repository.snapshot()).preferences[0].wish).toBe('dream');
  await repository.edit('prt', { type: 'wish', wish: 'want' });
  snapshot = await repository.snapshot();
  expect(statusLabel({ visits: snapshot.visits, preference: snapshot.preferences[0] })).toBe('Visited · Want to return');

  await repository.edit('prt', { type: 'wish', wish: null });
  snapshot = await repository.snapshot();
  expect(snapshot.preferences[0]).toMatchObject({ wish: null, note: 'Ride the train to Porto' });
  const [visit] = snapshot.visits;
  await repository.edit('prt', { type: 'edit-visit', id: visit.id, date: { precision: 'day', value: '2024-02-29' }, memory: 'Updated' });
  expect((await repository.snapshot()).visits[0]).toMatchObject({
    id: visit.id, date: { precision: 'day', value: '2024-02-29' }, memory: 'Updated',
  });
  await repository.edit('prt', { type: 'remove-visit', id: visit.id });
  expect(travelMarks(await repository.snapshot()).has('prt')).toBe(false);
});

test('Undo and Restore reject a revision changed through another connection', async () => {
  const first = await repository.edit('prt', { type: 'wish', wish: 'want' });
  const secondConnection = new JournalRepository(repository.name);
  try {
    await secondConnection.edit('jpn', { type: 'note', note: 'Keep this newer edit' });
    await expect(repository.undo(first)).rejects.toBeInstanceOf(JournalConflict);
    await expect(repository.replace({ visits: [], preferences: [] }, first.revision)).rejects.toBeInstanceOf(JournalConflict);
    expect((await repository.snapshot()).preferences.map(({ placeId }) => placeId)).toEqual(['jpn', 'prt']);
  } finally {
    secondConnection.close();
  }
});

test('a quota failure rolls back the visit and cleared wish', async () => {
  await repository.edit('prt', { type: 'wish', wish: 'want', note: 'Local note' });
  const before = await repository.snapshot();
  const reject = () => { throw new DOMException('Test quota failure', 'QuotaExceededError'); };
  repository.metadata.hook('updating', reject);
  await expect(repository.edit('prt', {
    type: 'add-visit', date: null, memory: '', keepWish: false,
  })).rejects.toThrow('Test quota failure');
  expect(await repository.snapshot()).toEqual(before);
});

test('an aborted restore leaves earlier records and metadata unchanged after clear', async () => {
  await repository.edit('prt', { type: 'note', note: 'Keep original' });
  await repository.markExport('2026-12-16T00:00:00.000Z');
  const before = await repository.snapshot();
  const abort = () => { throw new DOMException('Interrupted import', 'AbortError'); };
  repository.preferences.hook('creating', abort);
  await expect(repository.replace({
    visits: [], preferences: [{ placeId: 'xyz', note: 'New note', wish: null, savedAt: null }],
  }, before.revision)).rejects.toThrow('Interrupted import');
  expect(await repository.snapshot()).toEqual(before);
});

test('schema v2 opens a v1 database and preserves its visit and preference', async () => {
  const old = new Dexie(repository.name);
  old.version(1).stores({ visits: 'id, placeId', preferences: 'placeId' });
  const now = '2026-12-16T00:00:00.000Z';
  await old.table('visits').add({ id: crypto.randomUUID(), placeId: 'fji', date: null, memory: 'A bay', createdAt: now, updatedAt: now });
  await old.table('preferences').add({ placeId: 'fji', note: 'Island note', wish: 'dream', savedAt: now });
  old.close();
  const current = await repository.snapshot();
  expect(repository.verno).toBe(2);
  expect(current.visits[0].memory).toBe('A bay');
  expect(current.preferences[0].note).toBe('Island note');
  expect(current.lastExportAt).toBeNull();
});

test('validation rejects impossible dates, bad formats and duplicate records', () => {
  expect(validVisitDate({ precision: 'day', value: '2023-02-29' })).toBe(false);
  expect(validVisitDate({ precision: 'year', value: '0000' })).toBe(false);
  const backup = makeBackup({ visits: [], preferences: [] }, new Date().toISOString());
  expect(() => parseBackup('{')).toThrow('valid JSON');
  expect(() => parseBackup(JSON.stringify({ ...backup, schemaVersion: 99 }))).toThrow('backup version');
  const preference = { placeId: 'old-city', note: '<strong>plain text</strong>', wish: null, savedAt: null };
  const valid = { ...backup, preferences: [preference] };
  expect(parseBackup(JSON.stringify(valid))).toEqual(valid);
  expect(() => parseBackup(JSON.stringify({ ...valid, preferences: [preference, preference] }))).toThrow('duplicate');
});

test('an unresolved place survives restore and a subsequent export', async () => {
  const backup = makeBackup({
    visits: [], preferences: [{ placeId: 'city-retired', note: 'Keep this place', wish: null, savedAt: null }],
  }, new Date().toISOString());
  await repository.replace(parseBackup(JSON.stringify(backup)), (await repository.snapshot()).revision);
  expect(makeBackup(await repository.snapshot(), backup.exportedAt)).toEqual(backup);
});
