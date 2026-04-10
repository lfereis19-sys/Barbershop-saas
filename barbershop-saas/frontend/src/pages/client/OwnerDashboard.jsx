import { useQuery } from '@tanstack/react-query';
import { barbershopAPI } from '../../services/api';
import { Calendar, Users, DollarSign, TrendingUp, ExternalLink, AlertCircle } from 'lucide-react';
import StatCard from '../../components/shared/StatCard';
import StatusBadge from '../../components/shared/StatusBadge';
import LoadingSpinner from '../../components/shared/LoadingSpinner';
import { Link } from 'react-router-dom';

export default function OwnerDashboard() {
  const { data: shops, isLoading: shopsLoading } = useQuery({ queryKey: ['my-barbershops'], queryFn: () => barbershopAPI.getMy().then(r => r.data.data) });

  const shop = shops?.[0];

  const { data: dashboard, isLoading: dashLoading } = useQuery({
    queryKey: ['barbershop-dashboard', shop?.id],
    queryFn: () => barbershopAPI.getDashboard(shop?.id).then(r => r.data.data),
    enabled: !!shop?.id,
  });

  if (shopsLoading) return <div className="flex justify-center py-20"><LoadingSpinner size="lg" /></div>;

  if (!shop) {
    return (
      <div className="max-w-md mx-auto text-center py-20">
        <AlertCircle size={48} className="text-yellow-500 mx-auto mb-4" />
        <h2 className="text-xl font-bold text-gray-900 mb-2">Nenhuma barbearia cadastrada</h2>
        <p className="text-gray-500 mb-6">Cadastre sua barbearia para começar a receber agendamentos.</p>
        <Link to="/owner/settings" className="bg-yellow-500 hover:bg-yellow-400 text-dark-900 font-bold px-6 py-3 rounded-xl transition-all inline-block">Cadastrar barbearia</Link>
      </div>
    );
  }

  if (!shop.is_approved) {
    return (
      <div className="max-w-lg mx-auto text-center py-20">
        <div className="w-16 h-16 bg-yellow-100 rounded-full flex items-center justify-center mx-auto mb-4"><AlertCircle size={32} className="text-yellow-600" /></div>
        <h2 className="text-xl font-bold text-gray-900 mb-2">Aguardando aprovação</h2>
        <p className="text-gray-500">Sua barbearia <strong>{shop.name}</strong> está sendo analisada. Você receberá uma notificação quando for aprovada.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-black text-gray-900">{shop.name}</h1>
          <p className="text-gray-500 text-sm mt-1">Dashboard da barbearia</p>
        </div>
        <a href={`/barbearia/${shop.slug}`} target="_blank" rel="noreferrer"
          className="flex items-center gap-1.5 text-sm text-yellow-600 hover:text-yellow-700 font-medium bg-yellow-50 px-3 py-1.5 rounded-xl transition-all">
          <ExternalLink size={14} />Ver página pública
        </a>
      </div>

      {dashLoading ? <div className="flex justify-center py-10"><LoadingSpinner /></div> : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard title="Agendamentos hoje" value={dashboard?.today_appointments || 0} icon={Calendar} color="yellow" />
            <StatCard title="Receita da semana" value={`R$ ${Number(dashboard?.week_revenue || 0).toFixed(2).replace('.', ',')}`} icon={DollarSign} color="green" />
            <StatCard title="Total de clientes" value={dashboard?.total_clients || 0} icon={Users} color="blue" />
            <StatCard title="Plano ativo" value={shop.plan?.toUpperCase()} subtitle={`até ${new Date(shop.plan_expires_at).toLocaleDateString('pt-BR')}`} icon={TrendingUp} color="purple" />
          </div>

          {/* Month stats */}
          <div className="grid lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-xl border border-gray-100 p-5">
              <h2 className="font-bold text-gray-900 mb-4">Este mês por status</h2>
              <div className="space-y-3">
                {dashboard?.month_by_status?.map(s => (
                  <div key={s.status} className="flex items-center justify-between">
                    <StatusBadge status={s.status} />
                    <span className="font-bold text-gray-900">{s.count}</span>
                  </div>
                ))}
                {!dashboard?.month_by_status?.length && <p className="text-gray-400 text-sm">Nenhum agendamento neste mês</p>}
              </div>
            </div>

            <div className="bg-white rounded-xl border border-gray-100 p-5">
              <div className="flex justify-between mb-4">
                <h2 className="font-bold text-gray-900">Agendamentos recentes</h2>
                <Link to="/owner/appointments" className="text-xs text-yellow-600 hover:text-yellow-700 font-medium">Ver todos</Link>
              </div>
              <div className="space-y-3">
                {dashboard?.recent_appointments?.slice(0, 5).map(a => (
                  <div key={a.id} className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-yellow-50 rounded-full flex items-center justify-center text-yellow-600 font-bold text-sm">{a.client_name?.[0]}</div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">{a.client_name}</p>
                      <p className="text-xs text-gray-500">{a.service_name} · {a.barber_name}</p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <StatusBadge status={a.status} />
                      <p className="text-xs text-gray-400 mt-0.5">{new Date(a.start_datetime).toLocaleDateString('pt-BR')}</p>
                    </div>
                  </div>
                ))}
                {!dashboard?.recent_appointments?.length && <p className="text-gray-400 text-sm">Nenhum agendamento ainda</p>}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
