import { useState } from 'react';
import { Search, ArrowUpRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { searchFactRecords, type FactRecord } from '@/lib/tools/wikidata';
export function FactDatabaseSearch({ onSave }: { onSave?: (record: FactRecord) => void }) {
 const [query, setQuery] = useState(''); const [records, setRecords] = useState<FactRecord[]>([]);
 const [busy, setBusy] = useState(false); const [error, setError] = useState(''); const [searched, setSearched] = useState(false);
 return <section className="mb-8 border-b border-border pb-8"><h2 className="font-display text-xl font-bold">Search Wikidata</h2><p className="my-3 text-sm text-muted-foreground">Public, community-maintained factual records. A matching record is not a verified verdict on your claim.</p>
 <form className="space-y-2" onSubmit={async event => { event.preventDefault(); setBusy(true); setError(''); setRecords([]); try { setRecords(await searchFactRecords(query)); setSearched(true); } catch (err) { setError(err instanceof Error ? err.message : 'Unable to search.'); } finally { setBusy(false); } }}><Label htmlFor="database-topic">Topic or entity</Label><div className="flex gap-2"><Input id="database-topic" required minLength={2} maxLength={200} value={query} onChange={event => setQuery(event.target.value)} /><Button disabled={busy}><Search />{busy ? 'Searching…' : 'Search'}</Button></div></form>
 {error && <p role="alert" className="mt-3 text-destructive">{error}</p>}<div aria-live="polite">{searched && !busy && !error && !records.length && <p className="mt-4 text-muted-foreground">No matching records.</p>}{records.map(record => <article key={record.id} className="mt-4 border-t border-border pt-4"><h3 className="font-semibold">{record.label}</h3><p className="my-2 text-sm text-muted-foreground">{record.description ?? 'No description available.'}</p><div className="flex flex-wrap gap-2"><Button asChild variant="outline" size="sm"><a href={`https://www.wikidata.org/wiki/${record.id}`} target="_blank" rel="noopener noreferrer">Statements & sources<ArrowUpRight /></a></Button>{onSave && <Button variant="ghost" size="sm" onClick={() => onSave(record)}>Add to my facts</Button>}</div></article>)}</div></section>;
}
