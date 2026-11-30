// Validasi daftar sheet yang dikirim UI (dipakai IP & DP Masterplan dan IP & DP Task Management).
// Sheet = pemisah data, mis. "Industrial Performance" vs "Digital Production".
export const MAX_SHEET_ID = 999;

export function parseSheets(raw, t) {
  if (!Array.isArray(raw) || raw.length === 0) return { error: t('err.sheetsInvalid') };
  const seenId = new Set();
  const seenName = new Set();
  const sheets = [];
  for (let i = 0; i < raw.length; i++) {
    const id = Number(raw[i]?.id);
    const name = String(raw[i]?.name ?? '').trim();
    if (!Number.isInteger(id) || id < 1 || id > MAX_SHEET_ID) return { error: t('err.sheetsInvalid') };
    if (seenId.has(id)) return { error: t('err.sheetsInvalid') };
    if (name.length < 1 || name.length > 60) return { error: t('err.sheetName') };
    if (seenName.has(name.toLowerCase())) return { error: t('err.sheetDupName', { name }) };
    seenId.add(id);
    seenName.add(name.toLowerCase());
    sheets.push({ id, name, sort_order: i });
  }
  return { sheets, ids: seenId };
}
