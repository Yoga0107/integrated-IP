import Link from 'next/link';
import { Layers, ListTodo, NotebookPen, UserCircle, Users } from 'lucide-react';
import { requirePage } from '@/lib/dal';
import { canAccessModule } from '@/lib/auth';
import { MODULES } from '@/lib/modules';
import { getT } from '@/lib/i18n/server';
import ProfileNudge from '@/components/ProfileNudge';

const ICONS = { Layers, ListTodo, NotebookPen, UserCircle, Users };

export default async function Portal() {
  const user = await requirePage();
  const t = await getT();
  const available = MODULES.filter((m) => canAccessModule(user, m.id));

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 md:py-12">
      <h1 className={`text-2xl font-bold text-slate-900 text-center ${user.profileMissing.length ? 'mb-6' : 'mb-10'}`}>{t('home.hello', { name: user.fullName || user.email })}</h1>
      <ProfileNudge missing={user.profileMissing} />
      {available.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-6 text-slate-600 text-center">{t('home.noModules')}</div>
      ) : (
        <nav className="grid grid-cols-[repeat(auto-fill,minmax(7.5rem,1fr))] gap-x-4 gap-y-8 justify-items-center">
          {available.map((m) => {
            const Icon = ICONS[m.icon] ?? Layers;
            return (
              <Link key={m.id} href={m.href}
                className="group flex w-28 flex-col items-center gap-3 rounded-2xl p-2 outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
                <span
                  className="flex h-20 w-20 items-center justify-center rounded-[1.4rem] shadow-md ring-1 ring-black/5 transition duration-200 group-hover:-translate-y-1 group-hover:shadow-xl group-active:scale-95"
                  style={{ background: `linear-gradient(145deg, ${m.color[0]}, ${m.color[1]})` }}>
                  <Icon size={38} strokeWidth={1.75} className="text-white drop-shadow-sm" />
                </span>
                <span className="text-center text-sm font-medium leading-tight text-slate-700 group-hover:text-slate-900">{t(`module.${m.id}`)}</span>
              </Link>
            );
          })}
        </nav>
      )}
    </div>
  );
}
