// Module registry. To add a module: add an entry here + a row in core.modules (db/schema.sql),
// then create the page in app/(app)/modules/<id>/ and the API in app/api/modules/<id>/.
//   adminOnly: true  -> only admins can see/open the module; it cannot be granted to regular users.
//   everyone:  true  -> every logged-in user can open it; it is not part of per-user access settings.
//   color: [from, to] -> gradient of the module tile on the home screen (launcher).
export const MODULES = [
  { id: 'ip-masterplan', name: 'Masterplan', href: '/modules/ip-masterplan', icon: 'Layers', color: ['#6366f1', '#4338ca'] },
  { id: 'ip-task-management', name: 'Task Management', href: '/modules/ip-task-management', icon: 'ListTodo', color: ['#0d9488', '#0f766e'] },
  { id: 'integrated-notebook', name: 'Notebook', href: '/modules/integrated-notebook', icon: 'NotebookPen', color: ['#e11d48', '#be123c'] },
  { id: 'profile', name: 'Profile', href: '/modules/profile', icon: 'UserCircle', everyone: true, color: ['#3b82f6', '#1d4ed8'] },
  { id: 'user-management', name: 'User Management', href: '/modules/user-management', icon: 'Users', adminOnly: true, color: ['#d97706', '#b45309'] },
];

export const MODULE_IDS = MODULES.map((m) => m.id);
// Modules that can be granted to users through access settings (admin-only and open-to-everyone modules excluded)
export const ASSIGNABLE_MODULES = MODULES.filter((m) => !m.adminOnly && !m.everyone);
export const ASSIGNABLE_IDS = ASSIGNABLE_MODULES.map((m) => m.id);
