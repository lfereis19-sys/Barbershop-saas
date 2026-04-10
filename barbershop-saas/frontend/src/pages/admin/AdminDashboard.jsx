import { useQuery } from '@tanstack/react-query';
import { adminAPI } from '../../services/api';
import { Store, Users, TrendingUp, Clock, CheckCircle, XCircle } from 'lucide-react';
import StatCard from '../../components/shared/StatCard';
import LoadingSpinner from '../../components/shared/LoadingSpinner';
import { Link } from 'react-router-dom';

export default function AdminDashboard() {
  const { data, isLoading } = useQuery({ queryKey: ['admin-dashboard'], queryFn: () => adminAPI.getDashboard().then(r => r.data.data) });

  if (isLoading) return <div className="flex justify-center py-20"><LoadingSpinner size="lg" /></div>;

  const totalUsers = data?.users_by_role?.reduce((s, r) => s + parseInt(r.count), 0) || 0;
  const totalShops = data?.barbershops?.reduce((s, r) => s + parseInt(r.count), 0) || 0;
  const approvedShops = data?.barbershops?.find(b => b.is_approved)?.count || 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-white">Dashboard</h1>
        <p className="text-gray-400 text-sm mt-1">Visão geral da plataforma</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-dark-900 rounded-xl border border-dark-800 p-5">
          <div className="flex items-center gap-3 mb-3"><div className="p-2 bg-yellow-500/10 rounded-xl"><Store size={18} className="text-yellow-400" /></div></div>
          <p className="text-2xl font-black text-white">{totalShops}</p>
          <p className="text-sm text-gray-400 mt-0.5">Barbearias</p>
          <p className="text-xs text-gray-500 mt-1">{approvedShops} aprovadas</p>
        </div>
        <div className="bg-dark-900 rounded-xl border border-dark-800 p-5">
          <div className="flex items-center gap-3 mb-3"><div className="p-2 bg-blue-500/10 rounded-xl"><Users size={18} className="text-blue-400" /></div></div>
          <p className="text-2xl font-black text-white">{totalUsers}</p>
          <p className="text-sm text-gray-400 mt-0.5">Usuários</p>
        </div>
        <div className="bg-dark-900 rounded-xl border border-dark-800 p-5">
          <div className="flex items-center gap-3 mb-3"><div className="p-2 bg-orange-500/10 rounded-xl"><Clock size={18} className="text-orange-400" /></div></div>
          <p className="text-2xl font-black text-white">{data?.pending_approval || 0}</p>
          <p className="text-sm text-gray-400 mt-0.5">Aguardando aprovação</p>
        </div>
        <div className="bg-dark-900 rounded-xl border border-dark-800 p-5">
          <div className="flex items-center gap-3 mb-3"><div className="p-2 bg-green-500/10 rounded-xl"><TrendingUp size={18} className="text-green-400" /></div></div>
          <p className="text-2xl font-black text-white">R$ {Number(data?.month_revenue || 0).toFixed(2).replace('.', ',')}</p>
          <p className="text-sm text-gray-400 mt-0.5">Receita este mês</p>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Plans */}
        <div className="bg-dark-900 rounded-xl border border-dark-800 p-5">
          <h2 className="font-bold text-white mb-4">Assinaturas por plano</h2>
          <div className="space-y-3">
            {data?.subscriptions?.map(s => (
              <div key={s.plan} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className={`w-2 h-2 rounded-full ${s.plan === 'enterprise' ? 'bg-purple-400' : s.plan === 'pro' ? 'bg-blue-400' : 'bg-gray-400'}`} />
                  <span className="text-sm text-gray-300 capitalize">{s.plan}</span>
                </div>
                <span className="font-bold text-white">{s.count}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Recent barbershops */}
        <div className="bg-dark-900 rounded-xl border border-dark-800 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-white">Barbearias recentes</h2>
            <Link to="/admin/barbershops" className="text-xs text-yellow-400 hover:text-yellow-300">Ver todas</Link>
          </div>
          <div className="space-y-3">
            {data?.recent_barbershops?.map(shop => (
              <div key={shop.id} className="flex items-center gap-3">
                <div className="w-9 h-9 bg-yellow-500/20 rounded-xl flex items-center justify-center text-yellow-400 font-bold text-sm flex-shrink-0">{shop.name[0]}</div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-white truncate">{shop.name}</p>
                  <p className="text-xs text-gray-500 truncate">{shop.owner_name}</p>
                </div>
                <div>{shop.is_approved ? <CheckCircle size={16} className="text-green-400" /> : <Clock size={16} className="text-orange-400" />}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
