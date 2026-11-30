import 'server-only';
import { query } from '@/lib/db';
import { PROFILE_SELECT, missingProfileFields, toProfileExtra } from '@/lib/profile-fields';

// Profil milik satu user (dipakai halaman Profile dan API-nya)
export async function getProfile(id) {
  const r = (await query(
    `select u.initials, u.full_name, u.email, u.role, u.last_login_at, ${PROFILE_SELECT} from core.users u where u.id = $1`, [id],
  )).rows[0];
  const extra = toProfileExtra(r);
  return {
    initials: r.initials, fullName: r.full_name, email: r.email, role: r.role,
    lastLoginAt: r.last_login_at ? r.last_login_at.toISOString() : null,
    ...extra,
    profileMissing: missingProfileFields(extra),
  };
}
