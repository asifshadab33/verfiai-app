import { readSessionCache, writeSessionCache } from './session-cache';
import { z } from 'zod';
const schema = z.array(z.object({ id: z.string().regex(/^Q\d+$/), label: z.string(), description: z.string().optional() }));
export type FactRecord = z.infer<typeof schema>[number];
export async function searchFactRecords(input: string): Promise<FactRecord[]> {
 const term = input.trim();
 if (term.length < 2 || term.length > 200) throw new Error('Enter a topic between 2 and 200 characters.');
 const key = `wikidata:v1:${term.toLowerCase()}`;
 const cached = schema.safeParse(readSessionCache(key));
 if (cached.success) return cached.data;
 const url = new URL('https://www.wikidata.org/w/api.php');
 url.search = new URLSearchParams({ action: 'wbsearchentities', search: term, language: 'en', uselang: 'en', format: 'json', limit: '8', origin: '*' }).toString();
 const response = await fetch(url, { credentials: 'omit', signal: AbortSignal.timeout(10000) });
 if (!response.ok) throw new Error('Wikidata is busy. Please try again shortly.');
 const body = await response.json();
 const result = schema.safeParse(body.search);
 if (!result.success) throw new Error('Wikidata returned an unreadable response. Please try again.');
 writeSessionCache(key, result.data); return result.data;
}
