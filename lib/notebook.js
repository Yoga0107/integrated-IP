export const MAX_TITLE = 200;
export const MAX_CONTENT = 100000;
export const MAX_LINKS = 30;

// Hanya http/https (menolak javascript:, data:, dst). Tanpa skema -> https:// otomatis.
export function normalizeUrl(raw) {
  let u = String(raw ?? '').trim();
  if (!u || u.length > 2000) return null;
  if (!/^[a-z][a-z0-9+.-]*:/i.test(u)) u = `https://${u}`;
  try {
    const parsed = new URL(u);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    return parsed.href;
  } catch { return null; }
}

export function parseLinks(raw, t) {
  if (raw == null) return { links: [] };
  if (!Array.isArray(raw) || raw.length > MAX_LINKS) return { error: t('err.linksInvalid') };
  const links = [];
  for (let i = 0; i < raw.length; i++) {
    const url = normalizeUrl(raw[i]?.url);
    if (!url) return { error: t('err.badUrl', { value: String(raw[i]?.url ?? '').slice(0, 80) }) };
    let label = String(raw[i]?.label ?? '').trim().slice(0, 60);
    if (!label) label = new URL(url).hostname.slice(0, 60);
    links.push({ label, url, sort_order: i });
  }
  return { links };
}

export function parseNote(body, t) {
  const title = String(body?.title ?? '').slice(0, MAX_TITLE);
  const content = String(body?.content ?? '');
  if (content.length > MAX_CONTENT) return { error: t('err.noteTooLong') };
  const { links, error } = parseLinks(body?.links, t);
  if (error) return { error };
  return { title, content, links };
}

// Query & pemetaan baris -> bentuk yang dipakai UI (dipisah dari route karena route Next.js tidak boleh mengekspor selain handler)
export const NOTE_SELECT = `
  select n.id, n.title, n.content, n.updated_at, u.initials as updated_by,
         coalesce((select json_agg(json_build_object('label', l.label, 'url', l.url) order by l.sort_order, l.id)
                     from inb.note_links l where l.note_id = n.id), '[]'::json) as links
    from inb.notes n left join core.users u on u.id = n.updated_by`;

export const toNote = (r) => ({
  id: String(r.id), title: r.title, content: r.content, links: r.links,
  updatedAt: r.updated_at, updatedBy: r.updated_by ?? '',
});
