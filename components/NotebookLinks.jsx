'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Plus, X, Pencil, Copy, Check, ExternalLink, Video, HardDrive, FileText, Users, Link2, Undo2 } from 'lucide-react';
import { useT } from '@/components/I18nProvider';

const MAX_LINKS = 30;

// Jenis link yang dikenali: ikon, warna kartu, warna tombol CTA, dan contoh URL untuk placeholder
const KINDS = {
  meet:     { name: 'Google Meet',          Icon: Video,     tile: 'bg-emerald-600', soft: 'bg-emerald-50 text-emerald-600', card: 'border-emerald-200 bg-emerald-50/60', cta: 'bg-emerald-600 hover:bg-emerald-700', eg: 'https://meet.google.com/abc-defg-hij' },
  zoom:     { name: 'Zoom',                 Icon: Video,     tile: 'bg-sky-600',     soft: 'bg-sky-50 text-sky-600',         card: 'border-sky-200 bg-sky-50/60',         cta: 'bg-sky-600 hover:bg-sky-700',         eg: 'https://zoom.us/j/123456789' },
  teams:    { name: 'Microsoft Teams',      Icon: Users,     tile: 'bg-indigo-600',  soft: 'bg-indigo-50 text-indigo-600',   card: 'border-indigo-200 bg-indigo-50/60',   cta: 'bg-indigo-600 hover:bg-indigo-700',   eg: 'https://teams.microsoft.com/l/meetup-join/...' },
  drive:    { name: 'Google Drive',         Icon: HardDrive, tile: 'bg-amber-500',   soft: 'bg-amber-50 text-amber-600',     card: 'border-amber-200 bg-amber-50/60',     cta: 'bg-amber-500 hover:bg-amber-600',     eg: 'https://drive.google.com/drive/folders/...' },
  docs:     { name: 'Google Docs',          Icon: FileText,  tile: 'bg-blue-600',    soft: 'bg-blue-50 text-blue-600',       card: 'border-blue-200 bg-blue-50/60',       cta: 'bg-blue-600 hover:bg-blue-700',       eg: 'https://docs.google.com/document/d/...' },
  onedrive: { name: 'SharePoint / OneDrive', Icon: HardDrive, tile: 'bg-sky-700',    soft: 'bg-sky-50 text-sky-700',         card: 'border-sky-200 bg-sky-50/60',         cta: 'bg-sky-700 hover:bg-sky-800',         eg: 'https://company.sharepoint.com/...' },
  link:     { name: 'Link',                 Icon: Link2,     tile: 'bg-slate-600',   soft: 'bg-slate-100 text-slate-500',    card: 'border-slate-200 bg-slate-50',        cta: 'bg-slate-700 hover:bg-slate-800',     eg: 'https://...' },
};
const PRESETS = ['meet', 'drive', 'docs']; // slot placeholder yang selalu ditawarkan bila belum ada

export function normalizeUrl(raw) {
  let u = String(raw || '').trim();
  if (!u) return null;
  if (!/^[a-z][a-z0-9+.-]*:/i.test(u)) u = `https://${u}`;
  try { const p = new URL(u); return p.protocol === 'https:' || p.protocol === 'http:' ? p.href : null; } catch { return null; }
}

export function detectLink(url) {
  let host = '';
  try { host = new URL(url).hostname.toLowerCase(); } catch {}
  const is = (...d) => d.some((x) => host === x || host.endsWith(`.${x}`));
  let kind = 'link';
  if (host === 'meet.google.com') kind = 'meet';
  else if (is('zoom.us', 'zoom.com')) kind = 'zoom';
  else if (is('teams.microsoft.com', 'teams.live.com')) kind = 'teams';
  else if (host === 'drive.google.com') kind = 'drive';
  else if (host === 'docs.google.com') kind = 'docs';
  else if (is('sharepoint.com', 'onedrive.live.com', '1drv.ms')) kind = 'onedrive';
  const host2 = host.replace(/^www\./, '');
  return { kind, host: host2, ...KINDS[kind], name: kind === 'link' ? (host2 || 'Link') : KINDS[kind].name };
}

async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch {}
  try {
    const ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select(); const ok = document.execCommand('copy'); ta.remove(); return ok;
  } catch { return false; }
}

// ---- Kartu link: ikon + judul + tombol CTA (buka) + salin/ubah/hapus ----
function LinkCard({ link, onEdit, onRemove }) {
  const t = useT();
  const d = detectLink(link.url);
  const [copied, setCopied] = useState(false);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  const copy = async () => { if (await copyText(link.url)) { setCopied(true); clearTimeout(timer.current); timer.current = setTimeout(() => setCopied(false), 1600); } };
  const iconBtn = 'p-1.5 rounded-md text-slate-400 hover:text-slate-700 hover:bg-white/80 outline-none focus-visible:ring-2 focus-visible:ring-blue-500';
  return (
    <div className={`rounded-xl border p-3 flex flex-col gap-3 transition-shadow hover:shadow-md ${d.card}`}>
      <div className="flex items-start gap-3">
        <span className={`flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg text-white shadow-sm ${d.tile}`}><d.Icon size={20} /></span>
        <div className="min-w-0 flex-1">
          <div className="font-semibold text-slate-900 truncate" title={link.label}>{link.label}</div>
          <div className="text-xs text-slate-500 truncate" title={link.url}>{d.host}</div>
        </div>
        <div className="flex items-center -mr-1 -mt-1">
          <button onClick={copy} title={copied ? t('nb.copied') : t('nb.copy')} aria-label={t('nb.copy')} className={iconBtn}>
            {copied ? <Check size={15} className="text-emerald-600" /> : <Copy size={15} />}
          </button>
          <button onClick={onEdit} title={t('nb.edit')} aria-label={t('nb.edit')} className={iconBtn}><Pencil size={15} /></button>
          <button onClick={onRemove} title={t('nb.removeLink')} aria-label={t('nb.removeLink')} className={`${iconBtn} hover:!text-red-600`}><X size={16} /></button>
        </div>
      </div>
      <a href={link.url} target="_blank" rel="noopener noreferrer"
        className={`inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-white shadow-sm transition-colors outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-blue-500 ${d.cta}`}>
        {t(`nb.cta.${d.kind}`)} <ExternalLink size={14} />
      </a>
    </div>
  );
}

// ---- Placeholder: slot kosong yang bisa diklik untuk menambah link ----
function PlaceholderCard({ kind, onClick }) {
  const t = useT();
  const k = KINDS[kind];
  return (
    <button onClick={onClick}
      className="group rounded-xl border-2 border-dashed border-slate-300 hover:border-blue-400 hover:bg-blue-50/40 p-3 flex items-center gap-3 text-left transition-colors outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
      <span className={`flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg ${k.soft}`}><k.Icon size={20} /></span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold text-slate-700 group-hover:text-blue-700 truncate">{t(`nb.add.${kind}`)}</span>
        <span className="block text-xs text-slate-400 truncate">{t('nb.add.sub')}</span>
      </span>
      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-100 text-slate-400 group-hover:bg-blue-600 group-hover:text-white transition-colors"><Plus size={16} /></span>
    </button>
  );
}

// ---- Editor inline (tambah / ubah): tempel URL, nama tombol otomatis terisi ----
function LinkEditor({ kind, initial, otherUrls, onSave, onCancel }) {
  const t = useT();
  const [url, setUrl] = useState(initial?.url ?? '');
  const [label, setLabel] = useState(initial?.label ?? '');
  const [error, setError] = useState('');
  const norm = normalizeUrl(url);
  const detected = norm ? detectLink(norm) : null;
  const shown = detected ?? { ...KINDS[kind], name: KINDS[kind].name };
  const mismatch = !initial && PRESETS.includes(kind) && detected && detected.kind !== kind;

  const save = () => {
    if (!norm) { setError(t('nb.badUrl')); return; }
    if (otherUrls.includes(norm)) { setError(t('nb.dupLink')); return; }
    onSave({ label: label.trim().slice(0, 60) || shown.name.slice(0, 60), url: norm });
  };
  const onKey = (e) => { if (e.key === 'Enter') { e.preventDefault(); save(); } else if (e.key === 'Escape') onCancel(); };

  return (
    <div className="col-span-full rounded-xl border-2 border-blue-300 bg-white p-4 shadow-md">
      <div className="flex items-center gap-3 mb-3">
        <span className={`flex h-9 w-9 items-center justify-center rounded-lg text-white ${shown.tile}`}><shown.Icon size={18} /></span>
        <div className="font-semibold text-slate-800">{initial ? t('nb.editLink') : t(`nb.add.${kind}`)}</div>
      </div>
      <div className="grid gap-3 md:grid-cols-[2fr_1fr]">
        <label className="block">
          <span className="block text-xs font-semibold text-slate-500 mb-1">{t('nb.urlLabel')}</span>
          <input autoFocus value={url} onChange={(e) => { setUrl(e.target.value); setError(''); }} onKeyDown={onKey} placeholder={KINDS[kind].eg}
            className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500 bg-white" />
        </label>
        <label className="block">
          <span className="block text-xs font-semibold text-slate-500 mb-1">{t('nb.labelLabel')}</span>
          <input value={label} maxLength={60} onChange={(e) => setLabel(e.target.value)} onKeyDown={onKey} placeholder={shown.name}
            className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500 bg-white" />
        </label>
      </div>
      {error && <p className="text-xs text-red-600 mt-2">{error}</p>}
      {!error && mismatch && <p className="text-xs text-amber-600 mt-2">{t('nb.mismatch', { name: KINDS[kind].name })}</p>}
      <div className="flex items-center justify-end gap-2 mt-3">
        <button onClick={onCancel} className="px-3 py-2 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-100">{t('nb.cancel')}</button>
        <button onClick={save} className="px-4 py-2 rounded-lg text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 shadow-sm">{initial ? t('nb.saveLink') : t('nb.addLink')}</button>
      </div>
    </div>
  );
}

// Bagian "Link berbagi" pada sebuah catatan. links: [{label, url}], onChange(linksBaru)
export default function NotebookLinks({ links, onChange }) {
  const t = useT();
  const [editor, setEditor] = useState(null);   // null | { type: 'add', kind } | { type: 'edit', index }
  const [undo, setUndo] = useState(null);       // { link, index }
  const undoTimer = useRef(null);
  useEffect(() => () => clearTimeout(undoTimer.current), []);

  const full = links.length >= MAX_LINKS;
  const kindsPresent = new Set(links.map((l) => detectLink(l.url).kind));
  const missingPresets = PRESETS.filter((k) => !kindsPresent.has(k));

  const remove = (index) => {
    const link = links[index];
    onChange(links.filter((_, i) => i !== index));
    setEditor(null); setUndo({ link, index });
    clearTimeout(undoTimer.current); undoTimer.current = setTimeout(() => setUndo(null), 6000);
  };
  const restore = () => {
    if (!undo) return;
    const next = [...links]; next.splice(Math.min(undo.index, next.length), 0, undo.link);
    onChange(next); setUndo(null); clearTimeout(undoTimer.current);
  };
  const save = (link) => {
    if (editor?.type === 'edit') onChange(links.map((l, i) => (i === editor.index ? link : l)));
    else onChange([...links, link]);
    setEditor(null);
  };
  const cancel = () => setEditor(null);

  const slot = (kind) => (editor?.type === 'add' && editor.kind === kind
    ? <LinkEditor key={`add-${kind}`} kind={kind} otherUrls={links.map((l) => l.url)} onSave={save} onCancel={cancel} />
    : <PlaceholderCard key={`ph-${kind}`} kind={kind} onClick={() => setEditor({ type: 'add', kind })} />);

  return (
    <div className="px-4 py-4 border-b border-slate-100 bg-slate-50/60">
      <div className="flex items-baseline justify-between mb-3">
        <h2 className="text-sm font-bold text-slate-700 flex items-center gap-2"><Link2 size={15} className="text-slate-400" /> {t('nb.links')}</h2>
        <span className="text-xs text-slate-400">{t('nb.linksHint')}</span>
      </div>

      <div className="grid gap-3 grid-cols-1 sm:grid-cols-2 xl:grid-cols-3">
        {links.map((l, i) => (editor?.type === 'edit' && editor.index === i
          ? <LinkEditor key={`edit-${i}`} kind={detectLink(l.url).kind} initial={l} otherUrls={links.filter((_, j) => j !== i).map((x) => x.url)} onSave={save} onCancel={cancel} />
          : <LinkCard key={`${l.url}-${i}`} link={l} onEdit={() => setEditor({ type: 'edit', index: i })} onRemove={() => remove(i)} />))}
        {!full && missingPresets.map(slot)}
        {!full && slot('link')}
      </div>
      {full && <p className="text-xs text-amber-600 mt-2">{t('nb.tooManyLinks', { n: MAX_LINKS })}</p>}

      {undo && (
        <div role="status" className="mt-3 flex items-center justify-between gap-3 rounded-lg bg-slate-800 px-4 py-2 text-sm text-white">
          <span className="truncate">{t('nb.linkRemoved', { name: undo.link.label })}</span>
          <button onClick={restore} className="flex items-center gap-1.5 font-semibold text-blue-300 hover:text-blue-200"><Undo2 size={14} /> {t('nb.undo')}</button>
        </div>
      )}
    </div>
  );
}
