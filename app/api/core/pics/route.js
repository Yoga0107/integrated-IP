import { NextResponse } from 'next/server';
import { authorize } from '@/lib/dal';
import { query } from '@/lib/db';

export const dynamic = 'force-dynamic';

// Master PIC bersama untuk SEMUA modul (user login mana pun). Tidak membuka email/data sensitif.
export async function GET() {
  const { error } = await authorize();
  if (error) return error;
  try {
    const { rows } = await query('select initials, full_name, disabled from core.users order by initials');
    return NextResponse.json(rows.map((r) => ({ initials: r.initials, fullName: r.full_name, disabled: r.disabled })));
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: 'Gagal membaca master PIC.' }, { status: 500 });
  }
}
