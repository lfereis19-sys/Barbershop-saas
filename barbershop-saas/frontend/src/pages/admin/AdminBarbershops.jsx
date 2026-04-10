import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminAPI } from '../../services/api';
import { CheckCircle, XCircle, Clock, Search, ToggleLeft, ToggleRight, CreditCard } from 'lucide-react';
import LoadingSpinner from '../../components/shared/LoadingSpinner';
import Modal from '../../components/shared/Modal';
import toast from 'react-hot-toast';

export default function AdminBarbershops() {
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [planModal, setPlanModal] = useState(null);
  const [planForm, setPlanForm] = useState({ plan: 'pro', months: 1 });

  const { data, isLoading } = useQuery({
    queryKey: ['admin-barbershops', search, filter],
    queryFn: () => adminAPI.listBarbershops({ search, is_approved: filter === 'pending' ? 'false' : filter === 'approved' ? 'true' : undefined }).then(r => r.data),
  });

  const approveMut = useMutation({ mutationFn: (id) => adminAPI.approveBarbershop(id), onSuccess: () => { qc.invalidateQueries(['admin-barbershops']); toast.success('Barbearia aprovada!'); } });
  const toggleMut = useMutation({ mutationFn: (id) => adminAPI.toggleBarbershop(id), onSuccess: () => { qc.invalidateQueries(['admin-barbershops']); toast.success('Status alterado'); } });
  const planMut = useMutation({ mutationFn: ({ id, ...d }) => adminAPI.updatePlan(id, d), onSuccess: () => { qc.invalidateQueries(['admin-barbershops']); setPlanModal(null); toast.success('Plano atualizado'); } });

  return (
    <div className="space-y-6">
      <div><h1 className="text-2xl font-black text-white">Barbearias</h1><p className="text-gray-400 text-sm mt-1">Gerencie todas as barbearias da plataforma</p></div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Buscar barbearia ou dono..."
            className="w-full pl-9 pr-4 py-2.5 bg-dark-900 border border-dark-700 text-white rounded-xl focus:outline-none focus:ring-2 focus:ring-yellow-500 text-sm placeholder-gray-500" />
        </div>
        <div className="flex gap-2">
          {[['all','Todas'],['pending','Pendentes'],['approved','Aprovadas']].map(([v,l]) => (
            <button key={v} onClick={() => setFilter(v)}
              className={`px-3 py-2 rounded-xl text-sm font-medium transition-all ${filter === v ? 'bg-yellow-500 text-dark-900' : 'bg-dark-900 border border-dark-700 text-gray-400 hover:text-white'}`}>{l}</button>
          ))}
        </div>
      </div>

      {isLoading ? <div className="flex justify-center py-16"><LoadingSpinner size="lg" /></div> : (
        <div className="bg-dark-900 rounded-xl border border-dark-800 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="border-b border-dark-800">
              <tr className="text-gray-400 text-xs uppercase tracking-wider">
                {['Barbearia', 'Dono', 'Plano', 'Status', 'Ações'].map(h => (
                  <th key={h} className="px-4 py-3 text-left font-semibold">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-dark-800">
              {data?.data?.map(shop => (
                <tr key={shop.id} className="hover:bg-dark-800/50 transition-colors">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-white">{shop.name}</p>
                    <p className="text-xs text-gray-500">{shop.address_city}/{shop.address_state}</p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="text-gray-300">{shop.owner_name}</p>
                    <p className="text-xs text-gray-500">{shop.owner_email}</p>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`text-xs font-semibold px-2 py-1 rounded-full ${shop.plan === 'enterprise' ? 'bg-purple-500/20 text-purple-300' : shop.plan === 'pro' ? 'bg-blue-500/20 text-blue-300' : 'bg-gray-500/20 text-gray-300'}`}>
                      {shop.plan}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    {shop.is_approved ? (
                      <span className="flex items-center gap-1 text-xs text-green-400"><CheckCircle size={13} />Aprovada</span>
                    ) : (
                      <span className="flex items-center gap-1 text-xs text-orange-400"><Clock size={13} />Pendente</span>
                    )}
                    {!shop.is_active && <span className="flex items-center gap-1 text-xs text-red-400 mt-0.5"><XCircle size={13} />Inativa</span>}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1.5">
                      {!shop.is_approved && (
                        <button onClick={() => approveMut.mutate(shop.id)} className="px-2.5 py-1 bg-green-500/20 text-green-400 hover:bg-green-500/30 text-xs font-medium rounded-lg transition-all">Aprovar</button>
                      )}
                      <button onClick={() => toggleMut.mutate(shop.id)}
                        className={`p-1.5 rounded-lg transition-all ${shop.is_active ? 'text-green-400 hover:bg-green-500/10' : 'text-gray-500 hover:bg-gray-500/10'}`}>
                        {shop.is_active ? <ToggleRight size={18} /> : <ToggleLeft size={18} />}
                      </button>
                      <button onClick={() => { setPlanModal(shop); setPlanForm({ plan: shop.plan, months: 1 }); }}
                        className="p-1.5 text-yellow-400 hover:bg-yellow-500/10 rounded-lg transition-all"><CreditCard size={16} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!data?.data?.length && <p className="text-center text-gray-500 py-10">Nenhuma barbearia encontrada</p>}
        </div>
      )}

      <Modal isOpen={!!planModal} onClose={() => setPlanModal(null)} title={`Alterar plano — ${planModal?.name}`} size="sm">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Plano</label>
            <select value={planForm.plan} onChange={e => setPlanForm({...planForm, plan: e.target.value})}
              className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-yellow-400">
              {['basic','pro','enterprise'].map(p => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Meses de acesso</label>
            <input type="number" min="1" max="12" value={planForm.months} onChange={e => setPlanForm({...planForm, months: parseInt(e.target.value)})}
              className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-yellow-400" />
          </div>
          <button onClick={() => planMut.mutate({ id: planModal.id, ...planForm })}
            className="w-full bg-yellow-500 hover:bg-yellow-400 text-dark-900 font-bold py-2.5 rounded-xl transition-all">Salvar</button>
        </div>
      </Modal>
    </div>
  );
}
