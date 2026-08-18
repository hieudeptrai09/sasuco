export type Result<T = void> =
  | { ok: true; data: T }
  | { ok: false; errors: string[] };

export function ok(): Result<void>;
export function ok<T>(data: T): Result<T>;
export function ok<T>(data?: T): Result<T | void> {
  return { ok: true, data: data as T };
}

export function fail<T = void>(...errors: (string | string[])[]): Result<T> {
  return { ok: false, errors: errors.flat() };
}

/** Gộp nhiều Result: lỗi được nối lại. */
export function combine(...results: Result<unknown>[]): Result<void> {
  const errors = results.flatMap((r) => (r.ok ? [] : r.errors));
  return errors.length > 0 ? fail(errors) : ok();
}
