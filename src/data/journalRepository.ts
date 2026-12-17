import Dexie, { liveQuery } from 'dexie';
import type { EntityTable } from 'dexie';
import { applyEdit } from '../domain/journal';
import type { Edit, JournalRecords, JournalSnapshot, PlaceJournal, Preference, Visit } from '../domain/journal';

interface Metadata {
  id: 'journal';
  revision: string;
  lastExportAt: string | null;
}

export interface UndoReceipt {
  placeId: string;
  previous: PlaceJournal;
  revision: string;
}

const initialMetadata: Metadata = { id: 'journal', revision: 'initial', lastExportAt: null };

export class JournalConflict extends Error {}

export class JournalRepository extends Dexie {
  visits!: EntityTable<Visit, 'id'>;
  preferences!: EntityTable<Preference, 'placeId'>;
  metadata!: EntityTable<Metadata, 'id'>;

  constructor(name = 'atlas-journal') {
    super(name);
    this.version(1).stores({ visits: 'id, placeId', preferences: 'placeId' });
    this.version(2).stores({ metadata: 'id' }).upgrade((tx) =>
      tx.table<Metadata>('metadata').put(initialMetadata));
  }

  private async readMetadata() {
    return await this.metadata.get('journal') ?? initialMetadata;
  }

  private async readPlace(placeId: string): Promise<PlaceJournal> {
    return {
      visits: await this.visits.where('placeId').equals(placeId).toArray(),
      preference: await this.preferences.get(placeId),
    };
  }

  private async writePlace(placeId: string, before: PlaceJournal, after: PlaceJournal) {
    const nextIds = new Set(after.visits.map(({ id }) => id));
    const beforeById = new Map(before.visits.map((visit) => [visit.id, visit]));
    const removed = before.visits.filter(({ id }) => !nextIds.has(id)).map(({ id }) => id);
    const edited = after.visits.filter((visit) => beforeById.get(visit.id) !== visit);
    if (removed.length) await this.visits.bulkDelete(removed);
    if (edited.length) await this.visits.bulkPut(edited);
    if (after.preference) await this.preferences.put(after.preference);
    else if (before.preference) await this.preferences.delete(placeId);
  }

  snapshot(): Promise<JournalSnapshot> {
    return this.transaction('r', this.visits, this.preferences, this.metadata, async () => {
      const { revision, lastExportAt } = await this.readMetadata();
      return { visits: await this.visits.toArray(), preferences: await this.preferences.toArray(), revision, lastExportAt };
    });
  }

  observe() {
    return liveQuery(() => this.snapshot());
  }

  edit(placeId: string, change: Edit): Promise<UndoReceipt> {
    return this.transaction('rw', this.visits, this.preferences, this.metadata, async () => {
      const previous = await this.readPlace(placeId);
      const next = applyEdit(previous, placeId, change, new Date().toISOString(), () => crypto.randomUUID());
      await this.writePlace(placeId, previous, next);
      const revision = crypto.randomUUID();
      await this.metadata.put({ ...await this.readMetadata(), revision });
      return { placeId, previous, revision };
    });
  }

  undo({ placeId, previous, revision }: UndoReceipt) {
    return this.transaction('rw', this.visits, this.preferences, this.metadata, async () => {
      const metadata = await this.readMetadata();
      if (metadata.revision !== revision) throw new JournalConflict('The journal changed after that edit.');
      await this.writePlace(placeId, await this.readPlace(placeId), previous);
      await this.metadata.put({ ...metadata, revision: crypto.randomUUID() });
    });
  }

  replace(records: JournalRecords, expectedRevision: string) {
    return this.transaction('rw', this.visits, this.preferences, this.metadata, async () => {
      const metadata = await this.readMetadata();
      if (metadata.revision !== expectedRevision) throw new JournalConflict('The journal changed after the preview.');
      await this.visits.clear();
      await this.preferences.clear();
      await this.visits.bulkAdd(records.visits);
      await this.preferences.bulkAdd(records.preferences);
      await this.metadata.put({ ...metadata, revision: crypto.randomUUID() });
    });
  }

  markExport(lastExportAt: string) {
    return this.transaction('rw', this.metadata, async () => {
      await this.metadata.put({ ...await this.readMetadata(), lastExportAt });
    });
  }
}
