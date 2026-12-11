import { lazy, Suspense, useCallback, useEffect, useState, type FormEvent } from 'react';
import { getCharacter } from '../data/characters';
import { useEventConfig } from '../hooks/useEventConfig';
import {
  extractCardId,
  getStats,
  mostPopular,
  saveEventConfig,
  setCardModeration,
  watchRecentCards,
  type AdminStats,
  type Moderation,
} from '../services/analyticsService';
import type { CardDoc } from '../services/cardRepository';
import { getFirebase } from '../services/firebase';

const AdminChart = lazy(() => import('./AdminChart'));
// 11 count queries (= 11 reads) per refresh; "Refresh stats" is there for anything sooner.
const STATS_REFRESH_MS = 5 * 60_000;

function Tile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-3xl border-[3px] border-ink bg-white/90 p-4">
      <p className="text-sm font-semibold text-ink/70">{label}</p>
      <p className="font-display text-3xl font-semibold" data-testid={`stat-${label}`}>{value}</p>
    </div>
  );
}

export function AdminPanel() {
  const { db } = getFirebase();
  const event = useEventConfig();
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [recent, setRecent] = useState<CardDoc[]>([]);
  const [msg, setMsg] = useState<string | null>(null);
  const [quick, setQuick] = useState('');
  const cfg = event.status === 'ready' && event.source === 'firestore' ? event.config : null;
  const [form, setForm] = useState({ eventName: '', eventYear: String(new Date().getFullYear()) });
  const [formTouched, setFormTouched] = useState(false);
  const shownForm = formTouched || !cfg ? form : { eventName: cfg.eventName, eventYear: String(cfg.eventYear) };

  const refresh = useCallback(() => {
    getStats(db).then(setStats, () => setMsg('Couldn’t load stats. Check your connection.'));
  }, [db]);

  useEffect(() => {
    refresh();
    const t = window.setInterval(refresh, STATS_REFRESH_MS);
    return () => window.clearInterval(t);
  }, [refresh]);

  useEffect(() => watchRecentCards(db, 20, setRecent, () => setMsg('Live card feed stopped. Refresh the page.')), [db]);

  const act = async (label: string, fn: () => Promise<void>) => {
    try {
      await fn();
      setMsg(label);
    } catch (e) {
      setMsg(e instanceof Error && e.message && !e.message.includes('PERMISSION') ? e.message : 'That change was refused.');
    }
  };
  const moderate = (card: CardDoc, patch: Moderation, label: string) => act(label, () => setCardModeration(db, card.cardId, patch));

  const saveConfig = (e: FormEvent) => {
    e.preventDefault();
    void act('Event settings saved.', async () => {
      await saveEventConfig(db, { eventName: shownForm.eventName, eventYear: Number(shownForm.eventYear), galleryEnabled: cfg?.galleryEnabled ?? false });
      setFormTouched(false);
    });
  };

  const toggleGallery = () => {
    if (!cfg) return setMsg('Save the event name and year first.');
    void act(cfg.galleryEnabled ? 'Gallery switched off.' : 'Gallery switched on.', () => saveEventConfig(db, { ...cfg, galleryEnabled: !cfg.galleryEnabled }));
  };

  const quickHide = (e: FormEvent) => {
    e.preventDefault();
    const id = extractCardId(quick);
    if (!id) return setMsg('Paste a card ID or a /card/… link.');
    void act(`Card ${id} hidden from the gallery.`, async () => {
      await setCardModeration(db, id, { galleryStatus: 'hidden' });
      setQuick('');
    });
  };

  const popular = stats ? mostPopular(stats.perCharacter) : null;
  const optInRate = stats && stats.totalCards ? `${Math.round((stats.optIn / stats.totalCards) * 100)}%` : '–';

  return (
    <div className="flex flex-col gap-6 pt-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="title-3d text-4xl">Organiser dashboard</h1>
        <button type="button" className="btn-soft" onClick={refresh}>Refresh stats</button>
      </div>
      {msg && <p role="status" className="rounded-2xl border-2 border-ink bg-sun/60 px-4 py-2 font-semibold">{msg}</p>}

      <section className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Tile label="Participants" value={stats ? stats.participants.toLocaleString('en-IN') : '…'} />
        <Tile label="Cards" value={stats ? stats.totalCards.toLocaleString('en-IN') : '…'} />
        <Tile label="Gallery opt-in" value={stats ? optInRate : '…'} />
        <Tile label="Most popular" value={popular ? getCharacter(popular).name : '–'} />
      </section>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <section className="rounded-3xl border-[3px] border-ink bg-white/90 p-4">
          <h2 className="mb-2 font-display text-xl font-semibold">Cards per toy</h2>
          {stats ? (
            <Suspense fallback={<p>Loading chart…</p>}>
              <AdminChart perCharacter={stats.perCharacter} />
            </Suspense>
          ) : (
            <p>Loading…</p>
          )}
        </section>

        <section className="flex flex-col gap-4 rounded-3xl border-[3px] border-ink bg-white/90 p-4">
          <h2 className="font-display text-xl font-semibold">Event settings</h2>
          <form onSubmit={saveConfig} className="grid grid-cols-[1fr_6rem] gap-2">
            <label className="flex flex-col text-sm font-semibold">
              Event name
              <input value={shownForm.eventName} maxLength={60} required onChange={(e) => { setFormTouched(true); setForm({ ...shownForm, eventName: e.target.value }); }} className="h-11 rounded-xl border-[3px] border-ink px-2 font-normal" />
            </label>
            <label className="flex flex-col text-sm font-semibold">
              Year
              <input inputMode="numeric" value={shownForm.eventYear} required onChange={(e) => { setFormTouched(true); setForm({ ...shownForm, eventYear: e.target.value }); }} className="h-11 rounded-xl border-[3px] border-ink px-2 font-normal" />
            </label>
            <button type="submit" className="btn-soft col-span-2">Save event settings</button>
          </form>
          <p className="text-sm text-ink/70">Changing the name or year only affects new cards.</p>
          <button type="button" onClick={toggleGallery} className="btn-soft" aria-pressed={cfg?.galleryEnabled ?? false}>
            Gallery: {cfg?.galleryEnabled ? 'ON — tap to switch off' : 'OFF — tap to switch on'}
          </button>
          <form onSubmit={quickHide} className="flex flex-col gap-2">
            <label className="text-sm font-semibold" htmlFor="quick-hide">Hide a card fast (ID or link)</label>
            <div className="flex gap-2">
              <input id="quick-hide" value={quick} onChange={(e) => setQuick(e.target.value)} placeholder="…/card/AbCdEfGh12" className="h-11 min-w-0 flex-1 rounded-xl border-[3px] border-ink px-2" />
              <button type="submit" className="btn-soft bg-toyred! text-white">Hide</button>
            </div>
          </form>
        </section>
      </div>

      <section className="rounded-3xl border-[3px] border-ink bg-white/90 p-4">
        <h2 className="mb-3 font-display text-xl font-semibold">Latest cards (live)</h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b-2 border-ink">
                <th className="py-2">Name</th><th>Toy</th><th>Rarity</th><th>Made</th><th>Gallery</th><th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {recent.map((c) => (
                <tr key={c.cardId} className="border-b border-beige">
                  <td className="py-2 font-semibold"><a className="underline" href={`/card/${c.cardId}`} target="_blank" rel="noreferrer">{c.displayName}</a></td>
                  <td>{getCharacter(c.characterId).name}</td>
                  <td>{c.rarity}</td>
                  <td>{c.createdAt ? c.createdAt.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '…'}</td>
                  <td>{c.galleryStatus}{c.featured ? ' ★' : ''}</td>
                  <td className="space-x-2 py-1 text-right whitespace-nowrap">
                    {c.galleryOptIn ? (
                      <>
                        <button type="button" className="btn-soft min-h-9 px-3 text-sm" onClick={() => moderate(c, { galleryStatus: c.galleryStatus === 'hidden' ? 'approved' : 'hidden' }, c.galleryStatus === 'hidden' ? 'Card unhidden.' : 'Card hidden.')}>
                          {c.galleryStatus === 'hidden' ? 'Unhide' : 'Hide'}
                        </button>
                        <button type="button" className="btn-soft min-h-9 px-3 text-sm" onClick={() => moderate(c, { featured: !c.featured }, c.featured ? 'Removed from spotlight.' : 'Added to spotlight.')}>
                          {c.featured ? 'Unfeature' : 'Feature'}
                        </button>
                      </>
                    ) : (
                      <span className="text-ink/60">Private card</span>
                    )}
                  </td>
                </tr>
              ))}
              {!recent.length && (
                <tr><td colSpan={6} className="py-4 text-center text-ink/70">No cards yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
