import { PROFILE_SELECT, missingProfileFields, toProfileExtra } from '@/lib/profile-fields';

// Query dasar user + modul yang boleh diakses (tanpa password_hash)
export const USER_SELECT = `
  select u.id, u.initials, u.full_name, u.email, u.role, u.must_change_password, u.disabled,
         u.last_login_at, u.created_at, (u.password_hash is not null) as can_login, ${PROFILE_SELECT},
         array(select a.module_id from core.user_module_access a where a.user_id = u.id order by a.module_id) as modules
    from core.users u`;

export const toUser = (r) => ({
  id: r.id,
  initials: r.initials,
  fullName: r.full_name,
  email: r.email,
  canLogin: r.can_login,
  role: r.role,
  modules: r.modules ?? [],
  mustChangePassword: r.must_change_password,
  disabled: r.disabled,
  lastSignInAt: r.last_login_at,
  createdAt: r.created_at,
  ...toProfileExtra(r),
  // Hanya user yang bisa login yang perlu melengkapi profil (PIC-only tidak pernah masuk)
  profileMissing: r.can_login ? missingProfileFields(toProfileExtra(r)) : [],
});

export const INITIALS_HELP = 'err.initials'; // kunci terjemahan
export const normInitials = (v) => {
  const s = String(v ?? '').trim().toUpperCase();
  return /^[A-Z0-9]{2,6}$/.test(s) ? s : null;
};
export const normEmail = (v) => {
  const s = String(v ?? '').trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s) ? s : null;
};
export const uniqueError = (e) => {
  if (e?.code !== '23505') return null;
  if (e.constraint === 'users_initials_key') return 'err.initialsTaken';
  if (e.constraint === 'users_email_key') return 'err.emailTaken';
  return 'err.exists';
};
