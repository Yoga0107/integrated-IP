import Link from 'next/link';
import { Layers, Users } from 'lucide-react';
import { requirePage } from '@/lib/dal';
import { canAccessModule } from '@/lib/auth';
import { MODULES } from '@/lib/modules';

const ICONS = { Layers, Users };

export default async function Portal() {
  const user = await requirePage();
  const available = MODULES.filter((m) => canAccessModule(user, m.id));

  return (
    <div className="max-w-5xl mx-auto p-4 md:p-8">
      <h1 className="text-2xl font-bold text-slate-900">Halo, {user.fullName || user.email}</h1>
      <p className="text-slate-500 mt-1 mb-6">Pilih modul yang ingin dibuka.</p>
      {available.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-6 text-slate-600">
          Anda belum memiliki akses ke modul apa pun. Hubungi administrator untuk mengaturnya.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {available.map((m) => {
            const Icon = ICONS[m.icon] ?? Layers;
            return (
              <Link key={m.id} href={m.href} className="block bg-white border border-slate-200 rounded-xl p-5 hover:border-blue-400 hover:shadow-sm transition">
                <Icon size={28} className="text-blue-600 mb-3" />
                <h2 className="font-semibold text-slate-900">{m.name}</h2>
                <p className="text-sm text-slate-500 mt-1">{m.description}</p>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
