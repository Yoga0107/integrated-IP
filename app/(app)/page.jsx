import Link from 'next/link';
import { Layers, ListTodo, Users } from 'lucide-react';
import { requirePage } from '@/lib/dal';
import { canAccessModule } from '@/lib/auth';
import { MODULES } from '@/lib/modules';
import { getT } from '@/lib/i18n/server';

const ICONS = { Layers, ListTodo, Users };

export default async function Portal() {
  const user = await requirePage();
  const t = await getT();
  const available = MODULES.filter((m) => canAccessModule(user, m.id));

  return (
    <div className="max-w-5xl mx-auto p-4 md:p-8">
      <h1 className="text-2xl font-bold text-slate-900 mb-6">{t('home.hello', { name: user.fullName || user.email })}</h1>
      {available.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-6 text-slate-600">{t('home.noModules')}</div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {available.map((m) => {
            const Icon = ICONS[m.icon] ?? Layers;
            return (
              <Link key={m.id} href={m.href} className="flex items-center gap-3 bg-white border border-slate-200 rounded-xl p-5 hover:border-blue-400 hover:shadow-sm transition">
                <Icon size={26} className="text-blue-600" />
                <h2 className="font-semibold text-slate-900">{t(`module.${m.id}`)}</h2>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
