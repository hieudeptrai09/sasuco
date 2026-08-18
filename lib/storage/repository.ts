import type { BaseEntity } from "@/lib/types";
import { generateId, nowIso } from "@/lib/utils/id";
import { onChange, safeGet, safeSet } from "./local-storage";

export interface Repository<T extends BaseEntity> {
  readonly key: string;
  all(): T[];
  find(id: string): T | undefined;
  where(pred: (item: T) => boolean): T[];
  findOne(pred: (item: T) => boolean): T | undefined;
  create(data: Omit<T, keyof BaseEntity>): T;
  createMany(items: Omit<T, keyof BaseEntity>[]): T[];
  update(id: string, patch: Partial<Omit<T, keyof BaseEntity>>): T;
  updateWhere(
    pred: (item: T) => boolean,
    patch: Partial<Omit<T, keyof BaseEntity>>,
  ): T[];
  remove(id: string): void;
  removeWhere(pred: (item: T) => boolean): number;
  bulkWrite(items: T[]): void;
  count(pred?: (item: T) => boolean): number;
  subscribe(cb: () => void): () => void;
}

export function createRepository<T extends BaseEntity>(
  key: string,
): Repository<T> {
  const read = (): T[] => safeGet<T[]>(key, []);
  const write = (items: T[]): void => safeSet(key, items);

  const stamp = (data: Omit<T, keyof BaseEntity>): T => {
    const ts = nowIso();
    return { ...data, id: generateId(), createdAt: ts, updatedAt: ts } as T;
  };

  return {
    key,

    all: read,

    find(id) {
      return read().find((item) => item.id === id);
    },

    where(pred) {
      return read().filter(pred);
    },

    findOne(pred) {
      return read().find(pred);
    },

    create(data) {
      const items = read();
      const created = stamp(data);
      items.push(created);
      write(items);
      return created;
    },

    createMany(list) {
      const items = read();
      const created = list.map(stamp);
      items.push(...created);
      write(items);
      return created;
    },

    update(id, patch) {
      const items = read();
      const idx = items.findIndex((item) => item.id === id);
      if (idx === -1) {
        throw new Error(`Không tìm thấy bản ghi có id "${id}" trong "${key}".`);
      }
      const updated = { ...items[idx], ...patch, updatedAt: nowIso() } as T;
      items[idx] = updated;
      write(items);
      return updated;
    },

    updateWhere(pred, patch) {
      const items = read();
      const touched: T[] = [];
      const ts = nowIso();
      for (let i = 0; i < items.length; i += 1) {
        if (pred(items[i])) {
          items[i] = { ...items[i], ...patch, updatedAt: ts } as T;
          touched.push(items[i]);
        }
      }
      if (touched.length > 0) write(items);
      return touched;
    },

    remove(id) {
      const items = read();
      const next = items.filter((item) => item.id !== id);
      if (next.length !== items.length) write(next);
    },

    removeWhere(pred) {
      const items = read();
      const next = items.filter((item) => !pred(item));
      const removed = items.length - next.length;
      if (removed > 0) write(next);
      return removed;
    },

    bulkWrite(items) {
      write(items);
    },

    count(pred) {
      const items = read();
      return pred ? items.filter(pred).length : items.length;
    },

    subscribe(cb) {
      return onChange(key, cb);
    },
  };
}
