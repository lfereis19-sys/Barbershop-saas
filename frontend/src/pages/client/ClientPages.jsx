import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { appointmentAPI, reviewAPI, authAPI } from '../../services/api';
import { useAuthStore } from '../../contexts/authStore';
import { Calendar, Star, MapPin, Loader2, MessageSquare } from 'lucide-react';
import StatusBadge from '../../components/shared/StatusBadge';
import Modal from '../../components/shared/Modal';
import LoadingSpinner from '../../components/shared/LoadingSpinner';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';

export function ClientDashboard() {
  const { user } = useAuthStore();
  const { data, isLoading } = useQuery({
    queryKey: ['my-appointments-upcoming'],
    queryFn: () => appointmentAPI.getMy({ status: 'confirmed', limit: 5 }).then(r => r.data),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-gray-900">Olá, {user?.name?.split(' ')[0]}! 👋</h1>
        <p className="text-gray-500 mt-1">Seus próximos agendamentos</p>
      </div>
      {isLoading ? <div className="flex justify-center py-10"><LoadingSpinner /></div> : (
        <div className="space-y-3">
          {data?.data?.length ? data.data.map(a => (
            <div key={a.id} className="bg-white rounded-xl border border-gray-100 p-4 flex items-center gap-4">
              <div className="text-center w-14 flex-shrink-0">
                <p className="text-xs text-gray-400">{new Date(a.start_datetime).toLocaleDateString('pt-BR', { day:'2-digit', month:'short' })}</p>
                <p className="text-lg font-black text-gray-900">{new Date(a.start_datetime).toLocaleTimeString('pt-BR', { hour:'2-digit', minute:'2-digit' })}</p>
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-bold text-gray-900">{a.service_name}</p>
                <p className="text-sm text-gray-500">com {a.barber_name} · {a.barbershop_name}</p>
              </div>
              <div className="text-right flex-shrink-0">
                <StatusBadge status={a.status} />
                <p className="text-xs text-yellow-600 mt-1 font-semibold">R$ {Number(a.price).toFixed(2).replace('.', ',')}</p>
              </div>
            </div>
          )) : (
            <div className="text-center py-16 bg-white rounded-xl border border-gray-100">
              <Calendar size={40} className="mx-auto mb-3 text-gray-300" />
              <p className="text-gray-500 mb-4">Você não tem agendamentos próximos</p>
              <Link to="/" className="bg-yellow-500 hover:bg-yellow-400 text-dark-900 font-bold px-5 py-2.5 rounded-xl text-sm transition-all inline-block">Agendar agora</Link>
            </div>
          )}
          {data?.data?.length > 0 && (
            <Link to="/dashboard/appointments" className="block text-center text-sm text-yellow-600 font-medium hover:text-yellow-700 py-2">Ver todos os agendamentos →</Link>
          )}
        </div>
      )}
    </div>
  );
}

export function ClientAppointments() {
  const qc = useQueryClient();
  const [statusFilter, setStatusFilter] = useState('');
  const [reviewModal, setReviewModal] = useState(null);
  const [reviewForm, setReviewForm] = useState({ rating: 5, comment: '' });

  const { data, isLoading } = useQuery({
    queryKey: ['my-appointments', statusFilter],
    queryFn: () => appointmentAPI.getMy({ status: statusFilter || undefined }).then(r => r.data),
  });

  const cancelMut = useMutation({
    mutationFn: ({ id, reason }) => appointmentAPI.cancel(id, reason),
    onSuccess: () => { qc.invalidateQueries(['my-appointments']); toast.success('Agendamento cancelado'); },
  });

  const reviewMut = useMutation({
    mutationFn: (data) => reviewAPI.create(data),
    onSuccess: () => { qc.invalidateQueries(['my-appointments']); setReviewModal(null); toast.success('Avaliação enviada! Obrigado.'); },
  });

  return (
    <div className="space-y-6">
      <div><h1 className="text-2xl font-black text-gray-900">Meus agendamentos</h1></div>
      <div className="flex gap-2 flex-wrap">
        {[['','Todos'],['confirmed','Confirmados'],['completed','Concluídos'],['cancelled','Cancelados']].map(([v,l]) => (
          <button key={v} onClick={() => setStatusFilter(v)}
            className={`px-3 py-1.5 rounded-xl text-sm font-medium transition-all ${statusFilter === v ? 'bg-yellow-500 text-dark-900' : 'bg-white border border-gray-200 text-gray-600 hover:border-yellow-300'}`}>{l}</button>
        ))}
      </div>
      {isLoading ? <div className="flex justify-center py-10"><LoadingSpinner /></div> : (
        <div className="space-y-3">
          {data?.data?.map(a => (
            <div key={a.id} className="bg-white rounded-xl border border-gray-100 p-4">
              <div className="flex items-start gap-4">
                <div className="text-center w-14 flex-shrink-0">
                  <p className="text-xs text-gray-400">{new Date(a.start_datetime).toLocaleDateString('pt-BR', { day:'2-digit', month:'short' })}</p>
                  <p className="text-lg font-black text-gray-900">{new Date(a.start_datetime).toLocaleTimeString('pt-BR', { hour:'2-digit', minute:'2-digit' })}</p>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-bold text-gray-900">{a.service_name}</p>
                      <p className="text-sm text-gray-500">com {a.barber_name}</p>
                      <p className="text-sm text-gray-400 flex items-center gap-1 mt-0.5"><MapPin size={12} />{a.barbershop_name}</p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <StatusBadge status={a.status} />
                      <p className="text-sm font-bold text-yellow-600 mt-1">R$ {Number(a.price).toFixed(2).replace('.', ',')}</p>
                    </div>
                  </div>
                  <div className="flex gap-2 mt-3">
                    {a.status === 'confirmed' && (
                      <button onClick={() => cancelMut.mutate({ id: a.id, reason: 'Cancelado pelo cliente' })}
                        className="text-xs text-red-600 hover:bg-red-50 border border-red-200 px-2.5 py-1 rounded-lg transition-all">Cancelar</button>
                    )}
                    {a.status === 'completed' && !a.review_id && (
                      <button onClick={() => { setReviewModal(a); setReviewForm({ rating: 5, comment: '' }); }}
                        className="flex items-center gap-1 text-xs text-yellow-600 hover:bg-yellow-50 border border-yellow-200 px-2.5 py-1 rounded-lg transition-all">
                        <Star size={12} />Avaliar
                      </button>
                    )}
                    {a.review_id && <span className="text-xs text-green-600 flex items-center gap-1"><Star size={12} />Avaliado</span>}
                  </div>
                </div>
              </div>
            </div>
          ))}
          {!data?.data?.length && <div className="text-center py-16 bg-white rounded-xl border border-gray-100 text-gray-400"><Calendar size={40} className="mx-auto mb-3 opacity-30" /><p>Nenhum agendamento encontrado</p></div>}
        </div>
      )}

      <Modal isOpen={!!reviewModal} onClose={() => setReviewModal(null)} title="Avaliar atendimento" size="sm">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Nota</label>
            <div className="flex gap-2">
              {[1,2,3,4,5].map(r => (
                <button key={r} onClick={() => setReviewForm({...reviewForm, rating: r})}
                  className={`text-2xl transition-transform hover:scale-110 ${reviewForm.rating >= r ? 'opacity-100' : 'opacity-30'}`}>⭐</button>
              ))}
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Comentário (opcional)</label>
            <textarea value={reviewForm.comment} onChange={e => setReviewForm({...reviewForm, comment: e.target.value})} rows={3}
              className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-yellow-400" placeholder="Como foi o atendimento?" />
          </div>
          <button onClick={() => reviewMut.mutate({ appointmentId: reviewModal?.id, ...reviewForm })} disabled={reviewMut.isPending}
            className="w-full bg-yellow-500 hover:bg-yellow-400 disabled:opacity-60 text-dark-900 font-bold py-2.5 rounded-xl transition-all flex items-center justify-center gap-2">
            {reviewMut.isPending ? <><Loader2 size={16} className="animate-spin" />Enviando...</> : 'Enviar avaliação'}
          </button>
        </div>
      </Modal>
    </div>
  );
}

export function ClientProfile() {
  const { user, updateUser } = useAuthStore();
  const [form, setForm] = useState({ name: user?.name || '', phone: user?.phone || '' });
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirmNew: '' });
  const [loading, setLoading] = useState(false);
  const [pwLoading, setPwLoading] = useState(false);

  const handleSave = async () => {
    setLoading(true);
    try {
      const { data } = await authAPI.updateProfile(form);
      updateUser(data.data);
      toast.success('Perfil atualizado!');
    } catch {} finally { setLoading(false); }
  };

  const handlePwChange = async () => {
    if (pwForm.newPassword !== pwForm.confirmNew) { toast.error('Senhas não conferem'); return; }
    setPwLoading(true);
    try {
      await authAPI.changePassword({ currentPassword: pwForm.currentPassword, password: pwForm.newPassword });
      setPwForm({ currentPassword: '', newPassword: '', confirmNew: '' });
      toast.success('Senha alterada!');
    } catch {} finally { setPwLoading(false); }
  };

  return (
    <div className="space-y-6 max-w-xl">
      <div><h1 className="text-2xl font-black text-gray-900">Meu perfil</h1></div>
      <div className="bg-white rounded-xl border border-gray-100 p-6 space-y-4">
        <h2 className="font-bold text-gray-900">Informações pessoais</h2>
        <div><label className="block text-sm font-medium text-gray-700 mb-1">Nome</label><input value={form.name} onChange={e => setForm({...form, name: e.target.value})} className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-yellow-400" /></div>
        <div><label className="block text-sm font-medium text-gray-700 mb-1">E-mail</label><input value={user?.email} disabled className="w-full px-4 py-2.5 border border-gray-200 rounded-xl bg-gray-50 text-gray-400" /></div>
        <div><label className="block text-sm font-medium text-gray-700 mb-1">Telefone</label><input value={form.phone} onChange={e => setForm({...form, phone: e.target.value})} className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-yellow-400" placeholder="(11) 99999-9999" /></div>
        <button onClick={handleSave} disabled={loading} className="bg-yellow-500 hover:bg-yellow-400 disabled:opacity-60 text-dark-900 font-bold px-5 py-2.5 rounded-xl transition-all flex items-center gap-2">
          {loading ? <><Loader2 size={15} className="animate-spin" />Salvando...</> : 'Salvar'}
        </button>
      </div>
      <div className="bg-white rounded-xl border border-gray-100 p-6 space-y-4">
        <h2 className="font-bold text-gray-900">Alterar senha</h2>
        {[['Senha atual','currentPassword'],['Nova senha','newPassword'],['Confirmar nova senha','confirmNew']].map(([label,key]) => (
          <div key={key}><label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
            <input type="password" value={pwForm[key]} onChange={e => setPwForm({...pwForm, [key]: e.target.value})} className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-yellow-400" placeholder="••••••••" /></div>
        ))}
        <button onClick={handlePwChange} disabled={pwLoading} className="bg-dark-900 hover:bg-dark-800 disabled:opacity-60 text-white font-bold px-5 py-2.5 rounded-xl transition-all flex items-center gap-2">
          {pwLoading ? <><Loader2 size={15} className="animate-spin" />Alterando...</> : 'Alterar senha'}
        </button>
      </div>
    </div>
  );
}
