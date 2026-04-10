import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminAPI } from '../../services/api';
import { Search, ToggleLeft, ToggleRight, ShieldCheck } from 'lucide-react';
import LoadingSpinner from '../../components/shared/LoadingSpinner';
import toast from 'react-hot-toast';

export function AdminUsers() {
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [role, setRole] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['admin-users', search, role],
    queryFn: () => adminAPI.listUsers({ search, role: role || undefined }).then(r => r.data),
  });

  const toggleMut = useMutation({ mutationFn: (id) => adminAPI.toggleUser(id), onSuccess: () => { qc.invalidateQueries(['admin-users']); toast.success('Status alterado'); } });

  const ROLE_LABELS = { admin_master: 'Admin', barbershop_owner: 'Dono', barber: 'Barbeiro', client: 'Cliente' };
  const ROLE_COLORS = { admin_master: 'bg-purple-500/20 text-purple-300', barbershop_owner: 'bg-yellow-500/20 text-yellow-300', barber: 'bg-blue-500/20 text-blue-300', client: 'bg-gray-500/20 text-gray-300' };

  return (
    <div className="space-y-6">
      <div><h1 className="text-2xl font-black text-white">Usuários</h1><p className="text-gray-400 text-sm mt-1">Gerencie os usuários da plataforma</p></div>
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Buscar por nome ou e-mail..."
            className="w-full pl-9 pr-4 py-2.5 bg-dark-900 border border-dark-700 text-white rounded-xl focus:outline-none focus:ring-2 focus:ring-yellow-500 text-sm placeholder-gray-500" />
        </div>
        <select value={role} onChange={e => setRole(e.target.value)}
          className="px-4 py-2.5 bg-dark-900 border border-dark-700 text-white rounded-xl focus:outline-none focus:ring-2 focus:ring-yellow-500 text-sm">
          <option value="">Todos os papéis</option>
          {Object.entries(ROLE_LABELS).map(([v,l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      </div>
      {isLoading ? <div className="flex justify-center py-16"><LoadingSpinner size="lg" /></div> : (
        <div className="bg-dark-900 rounded-xl border border-dark-800 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="border-b border-dark-800">
              <tr className="text-gray-400 text-xs uppercase tracking-wider">
                {['Usuário', 'Papel', 'Verificado', 'Último acesso', 'Ativo'].map(h => <th key={h} className="px-4 py-3 text-left font-semibold">{h}</th>)}
              </tr>
            </thead>
            <tbody className="divide-y divide-dark-800">
              {data?.data?.map(user => (
                <tr key={user.id} className="hover:bg-dark-800/50 transition-colors">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 bg-yellow-500/20 rounded-full flex items-center justify-center text-yellow-400 font-bold text-sm">{user.name[0]}</div>
                      <div><p className="font-medium text-white">{user.name}</p><p className="text-xs text-gray-500">{user.email}</p></div>
                    </div>
                  </td>
                  <td className="px-4 py-3"><span className={`text-xs font-semibold px-2 py-1 rounded-full ${ROLE_COLORS[user.role]}`}>{ROLE_LABELS[user.role]}</span></td>
                  <td className="px-4 py-3">{user.email_verified ? <ShieldCheck size={16} className="text-green-400" /> : <span className="text-xs text-gray-500">Não</span>}</td>
                  <td className="px-4 py-3 text-xs text-gray-400">{user.last_login ? new Date(user.last_login).toLocaleDateString('pt-BR') : 'Nunca'}</td>
                  <td className="px-4 py-3">
                    <button onClick={() => toggleMut.mutate(user.id)} className={`${user.is_active ? 'text-green-400 hover:bg-green-500/10' : 'text-gray-500 hover:bg-gray-500/10'} p-1 rounded-lg transition-all`}>
                      {user.is_active ? <ToggleRight size={20} /> : <ToggleLeft size={20} />}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!data?.data?.length && <p className="text-center text-gray-500 py-10">Nenhum usuário encontrado</p>}
        </div>
      )}
    </div>
  );
}

export function AdminRevenue() {
  const { data, isLoading } = useQuery({ queryKey: ['admin-revenue'], queryFn: () => adminAPI.getRevenue().then(r => r.data.data) });
  const totalRev = data?.daily_revenue?.reduce((s, d) => s + parseFloat(d.total), 0) || 0;

  return (
    <div className="space-y-6">
      <div><h1 className="text-2xl font-black text-white">Receitas</h1><p className="text-gray-400 text-sm mt-1">Análise financeira da plataforma</p></div>
      {isLoading ? <div className="flex justify-center py-16"><LoadingSpinner size="lg" /></div> : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="bg-dark-900 rounded-xl border border-dark-800 p-5 col-span-2 lg:col-span-1">
              <p className="text-gray-400 text-sm">Total (período)</p>
              <p className="text-3xl font-black text-white mt-1">R$ {totalRev.toFixed(2).replace('.', ',')}</p>
            </div>
            {data?.plan_breakdown?.map(p => (
              <div key={p.plan} className="bg-dark-900 rounded-xl border border-dark-800 p-5">
                <p className="text-gray-400 text-sm capitalize">{p.plan}</p>
                <p className="text-2xl font-black text-white mt-1">{p.count} assinantes</p>
                <p className="text-sm text-yellow-400">R$ {Number(p.revenue).toFixed(2).replace('.', ',')}</p>
              </div>
            ))}
          </div>

          <div className="bg-dark-900 rounded-xl border border-dark-800 p-5">
            <h2 className="font-bold text-white mb-4">Top 10 barbearias por receita</h2>
            <div className="space-y-3">
              {data?.top_barbershops?.map((shop, i) => (
                <div key={shop.name} className="flex items-center gap-3">
                  <span className="text-gray-500 text-sm w-5">{i+1}</span>
                  <div className="flex-1">
                    <div className="flex justify-between mb-1">
                      <span className="text-sm text-gray-300">{shop.name}</span>
                      <span className="text-sm font-semibold text-yellow-400">R$ {Number(shop.revenue).toFixed(2).replace('.', ',')}</span>
                    </div>
                    <div className="h-1.5 bg-dark-800 rounded-full overflow-hidden">
                      <div className="h-full bg-yellow-500 rounded-full transition-all" style={{ width: `${Math.min((shop.revenue / (data.top_barbershops[0]?.revenue || 1)) * 100, 100)}%` }} />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default AdminUsers;
