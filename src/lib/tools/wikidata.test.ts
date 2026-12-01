// @vitest-environment happy-dom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { searchFactRecords } from './wikidata';
beforeEach(() => sessionStorage.clear());
afterEach(() => vi.unstubAllGlobals());
it('queries the public fact database and reuses bounded session results', async () => {
 const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify({ search: [{ id: 'Q2', label: 'Earth', description: 'planet' }] })));
 vi.stubGlobal('fetch', fetcher);
 expect(await searchFactRecords('Earth')).toEqual([{ id: 'Q2', label: 'Earth', description: 'planet' }]);
 await searchFactRecords('earth'); expect(fetcher).toHaveBeenCalledTimes(1);
 expect(String(fetcher.mock.calls[0]?.[0])).toContain('www.wikidata.org');
});
it('does not cache busy responses', async () => {
 const fetcher = vi.fn().mockResolvedValue(new Response('', { status: 429 })); vi.stubGlobal('fetch', fetcher);
 await expect(searchFactRecords('Earth')).rejects.toThrow('busy'); await expect(searchFactRecords('Earth')).rejects.toThrow('busy'); expect(fetcher).toHaveBeenCalledTimes(2);
});
it('rejects invalid record identifiers rather than constructing unsafe links', async () => {
 vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ search: [{ id: 'javascript:bad', label: 'Bad' }] }))));
 await expect(searchFactRecords('Earth')).rejects.toThrow('unreadable');
});
