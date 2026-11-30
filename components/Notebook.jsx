'use client';

import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import { Plus, Trash2, Search, NotebookPen, Loader2, CheckCircle2, CloudLightning, Link2 } from 'lucide-react';
import { useT } from '@/components/I18nProvider';
import NotebookLinks from '@/components/NotebookLinks';

const API = '/api/modules/integrated-notebook/notes';
const SAVE_DELAY = 1000;

export default function Notebook() {
  const t = useT();
  const [notes, setNotes] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [saveStatus, setSaveStatus] = useState('saved'); // saved | saving | error
  const [search, setSearch] = useState('');

  const notesRef = useRef(notes); notesRef.current = notes;
  const timers = useRef(new Map());   // id -> timeout simpan tertunda
  const inflight = useRef(0);

  useEffect(() => {
    let cancelled = false;
    fetch(API, { cache: 'no-store' })
      .then((r) => { if (r.status === 401) { window.location.href = '/login'; return null; } if (!r.ok) throw new Error('load'); return r.json(); })
      .then((d) => {
        if (cancelled || !d) return;
        setNotes(d.notes); setActiveId(d.notes[0]?.id ?? null); setLoaded(true);
      })
      .catch(() => { if (!cancelled) setLoadError(true); });
    return () => { cancelled = true; };
  }, []);

  const saveNow = useCallback(async (id) => {
    const n = notesRef.current.find((x) => x.id === id);
    if (!n || n.isNew) return;
    inflight.current += 1; setSaveStatus('saving');
    try {
      const res = await fetch(`${API}/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title: n.title, content: n.content, links: n.links }) });
      if (res.status === 401) { window.location.href = '/login'; return; }
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.error || 'save');
      setNotes((prev) => prev.map((x) => (x.id === id ? { ...x, updatedAt: d.updatedAt, updatedBy: d.updatedBy } : x)));
      inflight.current -= 1;
      if (inflight.current === 0 && timers.current.size === 0) setSaveStatus('saved');
    } catch (e) { console.error(e); inflight.current -= 1; setSaveStatus('error'); }
  }, []);

  const schedule = useCallback((id) => {
    setSaveStatus('saving');
    clearTimeout(timers.current.get(id));
    timers.current.set(id, setTimeout(() => { timers.current.delete(id); saveNow(id); }, SAVE_DELAY));
  }, [saveNow]);

  // Simpan yang masih tertunda saat pengguna menutup/menyegarkan halaman
  useEffect(() => {
    const flush = () => { for (const [id, tm] of timers.current) { clearTimeout(tm); timers.current.delete(id); const n = notesRef.current.find((x) => x.id === id); if (n && !n.isNew) fetch(`${API}/${id}`, { method: 'PUT', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title: n.title, content: n.content, links: n.links }) }); } };
    window.addEventListener('beforeunload', flush);
    return () => window.removeEventListener('beforeunload', flush);
  }, []);

  const patchNote = (id, patch) => {
    setNotes((prev) => prev.map((x) => (x.id === id ? { ...x, ...patch } : x)));
    schedule(id);
  };

  const addNote = async () => {
    setSaveStatus('saving');
    try {
      const res = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title: '', content: '', links: [] }) });
      if (res.status === 401) { window.location.href = '/login'; return; }
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.error || 'create');
      setNotes((prev) => [d.note, ...prev]); setActiveId(d.note.id); setSearch('');
      setSaveStatus(timers.current.size ? 'saving' : 'saved');
    } catch (e) { console.error(e); setSaveStatus('error'); alert(e.message || t('nb.createFailed')); }
  };

  const deleteNote = async (id) => {
    const n = notes.find((x) => x.id === id); if (!n) return;
    if (!window.confirm(t('nb.confirmDelete', { name: n.title || t('nb.untitled') }))) return;
    clearTimeout(timers.current.get(id)); timers.current.delete(id);
    try {
      const res = await fetch(`${API}/${id}`, { method: 'DELETE' });
      if (!res.ok && res.status !== 404) throw new Error('delete');
      setNotes((prev) => { const rest = prev.filter((x) => x.id !== id); if (activeId === id) setActiveId(rest[0]?.id ?? null); return rest; });
    } catch (e) { console.error(e); alert(t('nb.deleteFailed')); }
  };

  const active = notes.find((x) => x.id === activeId) ?? null;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return notes;
    return notes.filter((n) => `${n.title} ${n.content} ${n.links.map((l) => l.label).join(' ')}`.toLowerCase().includes(q));
  }, [notes, search]);

  const fmt = (iso) => { try { return new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }); } catch { return ''; } };

  if (loadError) return <div className="h-full flex items-center justify-center p-6 text-slate-600">{t('nb.loadFailed')}</div>;
  if (!loaded) return <div className="h-full flex flex-col items-center justify-center text-slate-600"><Loader2 size={32} className="animate-spin text-blue-500 mb-3" />{t('nb.loading')}</div>;

  return (
    <div className="h-full bg-slate-50 p-2 md:p-4 flex flex-col overflow-hidden text-sm text-slate-800">
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 px-4 py-3 mb-3 flex flex-wrap items-center justify-between gap-3 flex-shrink-0">
        <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2"><NotebookPen className="text-rose-600" /> {t('module.integrated-notebook')}</h1>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-600">
            {saveStatus === 'saving' ? <><Loader2 size={14} className="animate-spin text-blue-500" /> {t('nb.saving')}</>
              : saveStatus === 'error' ? <><CloudLightning size={14} className="text-red-500" /> {t('nb.saveError')}</>
              : <><CheckCircle2 size={14} className="text-emerald-500" /> {t('nb.saved')}</>}
          </div>
          <button onClick={addNote} className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold shadow-sm"><Plus size={18} /> {t('nb.newNote')}</button>
        </div>
      </div>

      <div className="flex-1 min-h-0 flex flex-col md:flex-row gap-3">
        {/* Daftar catatan */}
        <aside className="md:w-72 md:flex-shrink-0 max-h-52 md:max-h-none flex flex-col bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="p-3 border-b border-slate-100 relative">
            <Search size={14} className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t('nb.search')} className="w-full pl-8 pr-3 py-2 border border-slate-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500 bg-white" />
          </div>
          <div className="flex-1 overflow-y-auto">
            {filtered.length === 0 ? (
              <p className="p-4 text-center text-slate-400 italic">{notes.length === 0 ? t('nb.empty') : t('nb.noMatch')}</p>
            ) : filtered.map((n) => (
              <button key={n.id} onClick={() => setActiveId(n.id)}
                className={`w-full text-left px-4 py-3 border-b border-slate-100 outline-none focus-visible:bg-slate-50 ${n.id === activeId ? 'bg-blue-50 border-l-4 border-l-blue-600' : 'hover:bg-slate-50'}`}>
                <div className="font-semibold text-slate-800 truncate">{n.title || t('nb.untitled')}</div>
                <div className="text-xs text-slate-500 truncate mt-0.5">{n.content.trim().split('\n')[0] || '—'}</div>
                <div className="flex items-center justify-between mt-1 text-[11px] text-slate-400">
                  <span>{fmt(n.updatedAt)}</span>
                  {n.links.length > 0 && <span className="flex items-center gap-1"><Link2 size={11} /> {n.links.length}</span>}
                </div>
              </button>
            ))}
          </div>
        </aside>

        {/* Editor */}
        <section className="flex-1 min-w-0 min-h-0 flex flex-col bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          {!active ? (
            <div className="flex-1 flex flex-col items-center justify-center text-slate-400 p-8"><NotebookPen size={40} className="mb-3" /><p>{t('nb.selectOrCreate')}</p></div>
          ) : (
            <>
              <div className="p-4 border-b border-slate-100 flex items-start gap-3">
                <input value={active.title} maxLength={200} onChange={(e) => patchNote(active.id, { title: e.target.value })} placeholder={t('nb.titlePh')}
                  className="flex-1 min-w-0 text-xl font-bold text-slate-900 outline-none placeholder:text-slate-300 bg-transparent" />
                <button onClick={() => deleteNote(active.id)} title={t('nb.delete')} aria-label={t('nb.delete')} className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50"><Trash2 size={18} /></button>
              </div>

              {/* Link berbagi: kartu CTA + placeholder */}
              <NotebookLinks key={active.id} links={active.links} onChange={(links) => patchNote(active.id, { links })} />

              <textarea value={active.content} maxLength={100000} onChange={(e) => patchNote(active.id, { content: e.target.value })} placeholder={t('nb.contentPh')}
                className="flex-1 min-h-[12rem] w-full resize-none p-4 outline-none text-sm leading-relaxed text-slate-800 bg-transparent placeholder:text-slate-300" />

              <div className="px-4 py-2 border-t border-slate-100 text-xs text-slate-400 flex justify-between">
                <span>{t('nb.lastEdit', { time: fmt(active.updatedAt), by: active.updatedBy || '—' })}</span>
                <span>{active.content.length.toLocaleString()} / 100.000</span>
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
