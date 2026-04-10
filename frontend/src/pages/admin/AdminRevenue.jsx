import { useQuery } from '@tanstack/react-query';
import { adminAPI } from '../../services/api';
import LoadingSpinner from '../../components/shared/LoadingSpinner';

export default function AdminRevenue() {
  const { data, isLoading } = useQuery({ queryKey: ['admin-revenue'], queryFn: () => adminAPI.getRevenue().then(r => r.data.data) });
  const totalRev = data?.daily_revenue?.reduce((s, d) => s + parseFloat(d.total), 0) || 0;

  return (
    <div className="space-y-6">
      <div><h1 className="text-2xl font-black text-white">Receitas</h1><p className="text-gray-400 text-sm mt-1">Análise financeira da plataforma</p></div>
      {isLoading ? <div className="flex justify-center py-16"><LoadingSpinner size="lg" /></div> : (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
            <div className="bg-dark-900 rounded-xl border border-dark-800 p-5 lg:col-span-2">
              <p className="text-gray-400 text-sm">Receita total (últimos 30 dias)</p>
              <p className="text-4xl font-black text-white mt-1">R$ {totalRev.toFixed(2).replace('.', ',')}</p>
            </div>
            {data?.plan_breakdown?.map(p => (
              <div key={p.plan} className="bg-dark-900 rounded-xl border border-dark-800 p-5">
                <p className="text-gray-400 text-sm capitalize">{p.plan}</p>
                <p className="text-2xl font-black text-white mt-1">{p.count} assinantes</p>
                <p className="text-sm text-yellow-400 mt-0.5">R$ {Number(p.revenue).toFixed(2).replace('.', ',')}</p>
              </div>
            ))}
          </div>

          <div className="grid lg:grid-cols-2 gap-6">
            <div className="bg-dark-900 rounded-xl border border-dark-800 p-5">
              <h2 className="font-bold text-white mb-4">Top 10 barbearias</h2>
              <div className="space-y-3">
                {data?.top_barbershops?.map((shop, i) => (
                  <div key={shop.name} className="flex items-center gap-3">
                    <span className="text-gray-500 text-sm w-5 text-right">{i+1}</span>
                    <div className="flex-1">
                      <div className="flex justify-between mb-1">
                        <span className="text-sm text-gray-300 truncate">{shop.name}</span>
                        <span className="text-sm font-bold text-yellow-400 flex-shrink-0 ml-2">R$ {Number(shop.revenue).toFixed(2).replace('.', ',')}</span>
                      </div>
                      <div className="h-1.5 bg-dark-800 rounded-full overflow-hidden">
                        <div className="h-full bg-yellow-500 rounded-full" style={{ width: `${Math.min((shop.revenue / (data.top_barbershops[0]?.revenue || 1)) * 100, 100)}%` }} />
                      </div>
                    </div>
                  </div>
                ))}
                {!data?.top_barbershops?.length && <p className="text-gray-500 text-sm">Nenhum dado disponível</p>}
              </div>
            </div>
            <div className="bg-dark-900 rounded-xl border border-dark-800 p-5">
              <h2 className="font-bold text-white mb-4">Receita diária</h2>
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {data?.daily_revenue?.slice(-15).reverse().map(d => (
                  <div key={d.date} className="flex justify-between text-sm">
                    <span className="text-gray-400">{new Date(d.date + 'T12:00:00').toLocaleDateString('pt-BR')}</span>
                    <span className="font-semibold text-white">R$ {Number(d.total).toFixed(2).replace('.', ',')}</span>
                  </div>
                ))}
                {!data?.daily_revenue?.length && <p className="text-gray-500 text-sm">Nenhum dado disponível</p>}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
