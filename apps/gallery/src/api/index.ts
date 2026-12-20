// Typed client generated from openapi.yaml (`pnpm gen:api` → schema.d.ts).
// Your backend can be Go, Rust, FastAPI… anything that serves the spec.

import createClient from 'openapi-fetch';
import type { components, paths } from './schema';

export const api = createClient<paths>({ baseUrl: '/api' });

export type Schemas = components['schemas'];

type Result<T> = { data?: T; error?: unknown; response: Response };

/**
 * Turn openapi-fetch's { data, error } into "return data or throw", which is
 * what definePage().load and button() handlers expect: a throw marks the page
 * stale / shows an error notification.
 */
export async function must<T>(req: Promise<Result<T>>): Promise<T> {
  const { data, error, response } = await req;
  if (error !== undefined || !response.ok) {
    const msg = (error as { error?: string } | undefined)?.error ?? `${response.status} ${response.statusText}`;
    throw new Error(msg);
  }
  return data as T;
}
