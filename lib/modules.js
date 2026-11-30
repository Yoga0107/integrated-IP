// Module registry. To add a module: add an entry here + a row in core.modules (db/schema.sql),
// then create the page in app/(app)/modules/<id>/ and the API in app/api/modules/<id>/.
//   adminOnly: true  -> only admins can see/open the module; it cannot be granted to regular users.
export const MODULES = [
  { id: 'ip-masterplan', name: 'IP Masterplan', href: '/modules/ip-masterplan', icon: 'Layers' },
  { id: 'ip-task-management', name: 'IP Task Management', href: '/modules/ip-task-management', icon: 'ListTodo' },
  { id: 'user-management', name: 'User Management', href: '/modules/user-management', icon: 'Users', adminOnly: true },
];

export const MODULE_IDS = MODULES.map((m) => m.id);
// Modules that can be granted to users through access settings (admin-only modules excluded)
export const ASSIGNABLE_MODULES = MODULES.filter((m) => !m.adminOnly);
export const ASSIGNABLE_IDS = ASSIGNABLE_MODULES.map((m) => m.id);
