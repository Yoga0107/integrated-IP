'use client';

import React from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { useT } from '@/components/I18nProvider';

const MAX_SHEET_ID = 999;

// ID sheet berikutnya: maks+1; jika sudah 999, pakai nomor kosong terkecil. null bila penuh.
export function nextSheetId(sheets) {
  const used = new Set(sheets.map((s) => s.id));
  const max = sheets.length ? Math.max(...sheets.map((s) => s.id)) : 0;
  for (let n = max + 1; n <= MAX_SHEET_ID; n++) if (!used.has(n)) return n;
  for (let n = 1; n <= MAX_SHEET_ID; n++) if (!used.has(n)) return n;
  return null;
}

// Tab sheet (mis. "Industrial Performance" | "Digital Production" | ...) dipakai bersama oleh
// IP & DP Masterplan dan IP & DP Task Management. Komponen ini hanya UI + validasi nama;
// perubahan data dilakukan oleh pemanggil lewat onAdd / onRename / onDelete.
//   counts: { [sheetId]: jumlah item } untuk konfirmasi hapus & badge
export default function SheetTabs({ sheets, activeId, counts = {}, onSelect, onAdd, onRename, onDelete }) {
  const t = useT();
  const nameTaken = (name, exceptId) => sheets.some((s) => s.id !== exceptId && s.name.trim().toLowerCase() === name.toLowerCase());

  const askName = (initial, exceptId) => {
    const input = window.prompt(t('sheet.promptName'), initial);
    if (input == null) return null;
    const name = input.trim().slice(0, 60);
    if (!name) return null;
    if (nameTaken(name, exceptId)) { alert(t('sheet.dupName')); return null; }
    return name;
  };

  const handleAdd = () => {
    const name = askName(t('sheet.defaultName', { n: sheets.length + 1 }), null);
    if (name) onAdd(name);
  };
  const handleRename = (s) => {
    const name = askName(s.name, s.id);
    if (name && name !== s.name) onRename(s.id, name);
  };
  const handleDelete = (s) => {
    if (sheets.length <= 1) { alert(t('sheet.lastOne')); return; }
    if (window.confirm(t('sheet.confirmDelete', { name: s.name, n: counts[s.id] ?? 0 }))) onDelete(s.id);
  };

  return (
    <div role="tablist" className="flex items-end gap-1 overflow-x-auto flex-shrink-0 border-b border-slate-200 px-1">
      {sheets.map((s) => {
        const active = s.id === activeId;
        return (
          <div key={s.id}
            className={`group flex items-center gap-1 pl-3 pr-1.5 py-2 rounded-t-lg border border-b-0 text-sm whitespace-nowrap transition-colors -mb-px ${active ? 'bg-white border-slate-200 text-blue-700 font-semibold' : 'bg-slate-100 border-transparent text-slate-600 hover:bg-slate-200 cursor-pointer'}`}
            onClick={() => !active && onSelect(s.id)}>
            <button role="tab" aria-selected={active} onClick={() => onSelect(s.id)} className="outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded px-1">
              {s.name}
              <span className={`ml-2 text-xs font-normal ${active ? 'text-blue-400' : 'text-slate-400'}`} title={t('sheet.items', { n: counts[s.id] ?? 0 })}>{counts[s.id] ?? 0}</span>
            </button>
            {active && (
              <span className="flex items-center">
                <button onClick={() => handleRename(s)} title={t('sheet.rename')} aria-label={t('sheet.rename')} className="p-1 rounded text-slate-400 hover:text-blue-600 hover:bg-blue-50"><Pencil size={13} /></button>
                {sheets.length > 1 && <button onClick={() => handleDelete(s)} title={t('sheet.delete')} aria-label={t('sheet.delete')} className="p-1 rounded text-slate-400 hover:text-red-600 hover:bg-red-50"><Trash2 size={13} /></button>}
              </span>
            )}
          </div>
        );
      })}
      <button onClick={handleAdd} title={t('sheet.add')} aria-label={t('sheet.add')} className="mb-1 ml-1 flex items-center justify-center w-7 h-7 rounded-md text-slate-500 hover:text-blue-600 hover:bg-slate-100"><Plus size={16} /></button>
    </div>
  );
}
