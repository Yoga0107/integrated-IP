// Registri modul. Untuk menambah modul baru: tambahkan entri di sini + baris di core.modules (db/schema.sql),
// buat halaman di app/(app)/modules/<id>/ dan API di app/api/modules/<id>/.
//   adminOnly: true  -> hanya admin yang melihat & membuka modul; tidak bisa diberikan ke user biasa.
export const MODULES = [
  {
    id: 'ip-masterplan',
    name: 'IP Masterplan',
    description: 'Perencanaan dan pemantauan aktivitas Plan vs Actual per bulan.',
    href: '/modules/ip-masterplan',
    icon: 'Layers',
  },
  {
    id: 'user-management',
    name: 'Manajemen User',
    description: 'Kelola master orang (inisial/PIC), akun login, role, dan akses modul.',
    href: '/modules/user-management',
    icon: 'Users',
    adminOnly: true,
  },
];

export const MODULE_IDS = MODULES.map((m) => m.id);
// Modul yang boleh diberikan ke user lewat pengaturan akses (admin-only tidak termasuk)
export const ASSIGNABLE_MODULES = MODULES.filter((m) => !m.adminOnly);
export const ASSIGNABLE_IDS = ASSIGNABLE_MODULES.map((m) => m.id);
