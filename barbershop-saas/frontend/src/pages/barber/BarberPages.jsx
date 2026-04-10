import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { appointmentAPI, barberAPI } from '../../services/api';
import { Calendar, Clock, Check, X, Loader2 } from 'lucide-react';
import StatusBadge from '../../components/shared/StatusBadge';
import StatCard from '../../components/shared/StatCard';
import LoadingSpinner from '../../components/shared/LoadingSpinner';
import toast from 'react-hot-toast';

const DAYS = ['Domingo','Segunda','Terça','Quarta','Quinta','Sexta','Sábado'];

export function BarberDashboard() {
  const today = new Date().toISOString().split('T')[0];
  const { data: appts, isLoading } = useQuery({
    queryKey: ['barber-today'],
    queryFn: () => appointmentAPI.getBarber({ date: today }).then(r => r.data.data),
  });
  const { data: profile } = useQuery({ queryKey: ['barber-profile'], queryFn: () => barberAPI.getProfile().then(r => r.data.data) });
  const qc = useQueryClient();
  const statusMut = useMutation({ mutationFn: ({ id, status }) => appointmentAPI.updateStatus(id, status), onSuccess: () => { qc.invalidateQueries(['barber-today']); toast.success('Status atualizado'); } });

  const total = appts?.length || 0;
  const done = appts?.filter(a => a.status === 'completed').length || 0;

  return (
    <div className="space-y-6">
      <div><h1 className="text-2xl font-black text-gray-900">Meu dia</h1><p className="text-gray-500 text-sm">{new Date().toLocaleDateString('pt-BR', { weekday:'long', day:'numeric', month:'long' })}</p></div>
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        <StatCard title="Agendamentos hoje" value={total} icon={Calendar} color="yellow" />
        <StatCard title="Concluídos" value={done} icon={Check} color="green" />
        <StatCard title="Avaliação" value={`${Number(profile?.rating || 0).toFixed(1)} ⭐`} icon={Calendar} color="blue" subtitle={`${profile?.total_ratings || 0} avaliações`} />
      </div>
      {isLoading ? <div className="flex justify-center py-10"><LoadingSpinner /></div> : (
        <div className="space-y-3">
          <h2 className="font-bold text-gray-900">Agenda de hoje</h2>
          {appts?.length ? appts.map(a => (
            <div key={a.id} className="bg-white rounded-xl border border-gray-100 p-4 flex items-center gap-4">
              <div className="text-center w-14 flex-shrink-0">
                <p className="text-lg font-black text-gray-900">{new Date(a.start_datetime).toLocaleTimeString('pt-BR', { hour:'2-digit', minute:'2-digit' })}</p>
                <p className="text-xs text-gray-400">{a.duration_minutes} min</p>
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-bold text-gray-900 truncate">{a.client_name}</p>
                <p className="text-sm text-gray-500">{a.service_name}</p>
                {a.client_phone && <p className="text-xs text-gray-400">{a.client_phone}</p>}
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                <StatusBadge status={a.status} />
                {a.status === 'confirmed' && (
                  <button onClick={() => statusMut.mutate({ id: a.id, status: 'in_progress' })} className="p-1.5 bg-blue-50 text-blue-600 hover:bg-blue-100 rounded-lg transition-all" title="Iniciar">
                    <Clock size={16} />
                  </button>
                )}
                {a.status === 'in_progress' && (
                  <button onClick={() => statusMut.mutate({ id: a.id, status: 'completed' })} className="p-1.5 bg-green-50 text-green-600 hover:bg-green-100 rounded-lg transition-all" title="Concluir">
                    <Check size={16} />
                  </button>
                )}
              </div>
            </div>
          )) : <div className="text-center py-16 bg-white rounded-xl border border-gray-100 text-gray-400"><Calendar size={40} className="mx-auto mb-3 opacity-30" /><p>Nenhum agendamento para hoje</p></div>}
        </div>
      )}
    </div>
  );
}

export function BarberSchedule() {
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const { data: appts, isLoading } = useQuery({
    queryKey: ['barber-schedule', selectedDate],
    queryFn: () => appointmentAPI.getBarber({ date: selectedDate }).then(r => r.data.data),
  });

  return (
    <div className="space-y-6">
      <div><h1 className="text-2xl font-black text-gray-900">Agenda</h1></div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Selecionar data</label>
        <input type="date" value={selectedDate} onChange={e => setSelectedDate(e.target.value)} className="px-4 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-yellow-400" />
      </div>
      {isLoading ? <div className="flex justify-center py-10"><LoadingSpinner /></div> : (
        <div className="space-y-3">
          {appts?.length ? appts.map(a => (
            <div key={a.id} className="bg-white rounded-xl border border-gray-100 p-4 flex items-center gap-4">
              <div className="text-center w-16 flex-shrink-0">
                <p className="font-black text-gray-900">{new Date(a.start_datetime).toLocaleTimeString('pt-BR', { hour:'2-digit', minute:'2-digit' })}</p>
                <p className="text-xs text-gray-400">→ {new Date(a.end_datetime).toLocaleTimeString('pt-BR', { hour:'2-digit', minute:'2-digit' })}</p>
              </div>
              <div className="flex-1">
                <p className="font-bold text-gray-900">{a.client_name}</p>
                <p className="text-sm text-gray-500">{a.service_name} · R$ {Number(a.price).toFixed(2).replace('.', ',')}</p>
              </div>
              <StatusBadge status={a.status} />
            </div>
          )) : <div className="text-center py-16 bg-white rounded-xl border border-gray-100 text-gray-400"><Calendar size={40} className="mx-auto mb-3 opacity-30" /><p>Sem agendamentos nesta data</p></div>}
        </div>
      )}
    </div>
  );
}

export function BarberWorkingHours() {
  const qc = useQueryClient();
  const { data: hours, isLoading } = useQuery({ queryKey: ['working-hours'], queryFn: () => barberAPI.getWorkingHours().then(r => r.data.data) });
  const [localHours, setLocalHours] = useState(null);

  if (hours && !localHours) {
    const base = Array.from({ length: 7 }, (_, i) => {
      const existing = hours.find(h => h.day_of_week === i);
      return existing || { day_of_week: i, start_time: '09:00', end_time: '18:00', is_day_off: i === 0 };
    });
    setLocalHours(base);
  }

  const updateMut = useMutation({
    mutationFn: (hours) => barberAPI.updateWorkingHours(hours),
    onSuccess: () => { qc.invalidateQueries(['working-hours']); toast.success('Horários salvos!'); },
  });

  const update = (day, field, value) => {
    setLocalHours(prev => prev.map(h => h.day_of_week === day ? { ...h, [field]: value } : h));
  };

  if (isLoading || !localHours) return <div className="flex justify-center py-20"><LoadingSpinner /></div>;

  return (
    <div className="space-y-6 max-w-xl">
      <div><h1 className="text-2xl font-black text-gray-900">Meus horários</h1><p className="text-gray-500 text-sm mt-1">Configure seus horários de trabalho</p></div>
      <div className="bg-white rounded-xl border border-gray-100 p-6 space-y-3">
        {localHours.map(h => (
          <div key={h.day_of_week} className={`flex items-center gap-3 py-2 border-b border-gray-50 last:border-0 ${h.is_day_off ? 'opacity-60' : ''}`}>
            <div className="w-24 flex-shrink-0">
              <p className="font-medium text-gray-900 text-sm">{DAYS[h.day_of_week]}</p>
            </div>
            <label className="flex items-center gap-1.5 cursor-pointer flex-shrink-0">
              <input type="checkbox" checked={!h.is_day_off} onChange={e => update(h.day_of_week, 'is_day_off', !e.target.checked)} className="w-4 h-4 accent-yellow-500" />
              <span className="text-xs text-gray-500">{h.is_day_off ? 'Folga' : 'Trabalhando'}</span>
            </label>
            {!h.is_day_off && (
              <div className="flex items-center gap-2 flex-1">
                <input type="time" value={h.start_time} onChange={e => update(h.day_of_week, 'start_time', e.target.value)}
                  className="px-2 py-1 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-yellow-400 flex-1" />
                <span className="text-gray-400 text-xs">até</span>
                <input type="time" value={h.end_time} onChange={e => update(h.day_of_week, 'end_time', e.target.value)}
                  className="px-2 py-1 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-yellow-400 flex-1" />
              </div>
            )}
          </div>
        ))}
        <button onClick={() => updateMut.mutate(localHours)} disabled={updateMut.isPending}
          className="w-full mt-4 bg-yellow-500 hover:bg-yellow-400 disabled:opacity-60 text-dark-900 font-bold py-2.5 rounded-xl transition-all flex items-center justify-center gap-2">
          {updateMut.isPending ? <><Loader2 size={16} className="animate-spin" />Salvando...</> : 'Salvar horários'}
        </button>
      </div>
    </div>
  );
}
