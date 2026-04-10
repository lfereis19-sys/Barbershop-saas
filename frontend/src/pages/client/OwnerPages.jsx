import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { barbershopAPI, barberAPI, serviceAPI, appointmentAPI } from '../../services/api';
import { Plus, UserPlus, Loader2, Package, Calendar, Filter } from 'lucide-react';
import Modal from '../../components/shared/Modal';
import StatusBadge from '../../components/shared/StatusBadge';
import LoadingSpinner from '../../components/shared/LoadingSpinner';
import toast from 'react-hot-toast';

function useShop() {
  const { data } = useQuery({ queryKey: ['my-barbershops'], queryFn: () => barbershopAPI.getMy().then(r => r.data.data) });
  return data?.[0];
}

// ---- BARBERS ----
export function OwnerBarbers() {
  const qc = useQueryClient();
  const shop = useShop();
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({ name: '', email: '' });

  const { data: barbers, isLoading } = useQuery({
    queryKey: ['barbers', shop?.id],
    queryFn: () => barberAPI.listByBarbershop(shop?.id).then(r => r.data.data),
    enabled: !!shop?.id,
  });

  const inviteMut = useMutation({
    mutationFn: (data) => barberAPI.invite(shop?.id, data),
    onSuccess: () => { qc.invalidateQueries(['barbers']); setModal(false); setForm({ name:'', email:'' }); toast.success('Barbeiro convidado!'); },
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div><h1 className="text-2xl font-black text-gray-900">Barbeiros</h1><p className="text-gray-500 text-sm mt-1">Gerencie a equipe da sua barbearia</p></div>
        <button onClick={() => setModal(true)} className="flex items-center gap-2 bg-yellow-500 hover:bg-yellow-400 text-dark-900 font-bold px-4 py-2.5 rounded-xl transition-all text-sm">
          <UserPlus size={16} />Convidar barbeiro
        </button>
      </div>
      {isLoading ? <div className="flex justify-center py-10"><LoadingSpinner /></div> : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {barbers?.map(barber => (
            <div key={barber.id} className="bg-white rounded-xl border border-gray-100 p-5">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-12 h-12 bg-yellow-500 rounded-full flex items-center justify-center text-dark-900 font-black text-lg">{barber.name[0]}</div>
                <div><p className="font-bold text-gray-900">{barber.name}</p><p className="text-sm text-yellow-600">⭐ {Number(barber.rating || 0).toFixed(1)} ({barber.total_ratings} avaliações)</p></div>
              </div>
              {barber.bio && <p className="text-sm text-gray-500 mb-3">{barber.bio}</p>}
              {barber.specialties?.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {barber.specialties.map(s => <span key={s} className="text-xs bg-yellow-50 text-yellow-700 px-2 py-0.5 rounded-full">{s}</span>)}
                </div>
              )}
            </div>
          ))}
          {!barbers?.length && (
            <div className="col-span-3 text-center py-16 text-gray-400">
              <UserPlus size={40} className="mx-auto mb-3 opacity-30" /><p>Nenhum barbeiro cadastrado</p>
            </div>
          )}
        </div>
      )}
      <Modal isOpen={modal} onClose={() => setModal(false)} title="Convidar barbeiro" size="sm">
        <div className="space-y-4">
          {[['Nome', 'name', 'text', 'Nome do barbeiro'], ['E-mail', 'email', 'email', 'email@barbeiro.com']].map(([label, key, type, ph]) => (
            <div key={key}>
              <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
              <input type={type} value={form[key]} onChange={e => setForm({...form, [key]: e.target.value})} placeholder={ph}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-yellow-400" />
            </div>
          ))}
          <button onClick={() => inviteMut.mutate(form)} disabled={inviteMut.isPending || !form.email}
            className="w-full bg-yellow-500 hover:bg-yellow-400 disabled:opacity-60 text-dark-900 font-bold py-2.5 rounded-xl transition-all flex items-center justify-center gap-2">
            {inviteMut.isPending ? <><Loader2 size={16} className="animate-spin" />Enviando...</> : 'Enviar convite'}
          </button>
        </div>
      </Modal>
    </div>
  );
}

// ---- SERVICES ----
export function OwnerServices() {
  const qc = useQueryClient();
  const shop = useShop();
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: '', description: '', duration_minutes: 30, price: '', category: 'haircut' });

  const { data: services, isLoading } = useQuery({
    queryKey: ['services', shop?.id],
    queryFn: () => serviceAPI.list(shop?.id).then(r => r.data.data),
    enabled: !!shop?.id,
  });

  const createMut = useMutation({
    mutationFn: (data) => serviceAPI.create(shop?.id, data),
    onSuccess: () => { qc.invalidateQueries(['services']); setModal(false); toast.success('Serviço criado!'); },
  });
  const updateMut = useMutation({
    mutationFn: ({ id, ...data }) => serviceAPI.update(id, data),
    onSuccess: () => { qc.invalidateQueries(['services']); setModal(false); setEditing(null); toast.success('Serviço atualizado!'); },
  });

  const openEdit = (svc) => { setEditing(svc); setForm({ name: svc.name, description: svc.description || '', duration_minutes: svc.duration_minutes, price: svc.price, category: svc.category }); setModal(true); };
  const openCreate = () => { setEditing(null); setForm({ name: '', description: '', duration_minutes: 30, price: '', category: 'haircut' }); setModal(true); };

  const CATEGORIES = { haircut: 'Corte', beard: 'Barba', combo: 'Combo', treatment: 'Tratamento', other: 'Outro' };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div><h1 className="text-2xl font-black text-gray-900">Serviços</h1><p className="text-gray-500 text-sm mt-1">Gerencie os serviços oferecidos</p></div>
        <button onClick={openCreate} className="flex items-center gap-2 bg-yellow-500 hover:bg-yellow-400 text-dark-900 font-bold px-4 py-2.5 rounded-xl transition-all text-sm">
          <Plus size={16} />Novo serviço
        </button>
      </div>
      {isLoading ? <div className="flex justify-center py-10"><LoadingSpinner /></div> : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {services?.map(svc => (
            <button key={svc.id} onClick={() => openEdit(svc)} className="bg-white rounded-xl border border-gray-100 p-5 text-left hover:border-yellow-300 hover:shadow-md transition-all group">
              <div className="flex items-start justify-between mb-2">
                <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">{CATEGORIES[svc.category] || svc.category}</span>
                <Package size={16} className="text-gray-300 group-hover:text-yellow-400 transition-colors" />
              </div>
              <h3 className="font-bold text-gray-900 mb-1">{svc.name}</h3>
              {svc.description && <p className="text-xs text-gray-500 mb-3 line-clamp-2">{svc.description}</p>}
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-500">⏱ {svc.duration_minutes} min</span>
                <span className="font-bold text-yellow-600">R$ {Number(svc.price).toFixed(2).replace('.', ',')}</span>
              </div>
            </button>
          ))}
          {!services?.length && <div className="col-span-3 text-center py-16 text-gray-400"><Package size={40} className="mx-auto mb-3 opacity-30" /><p>Nenhum serviço cadastrado</p></div>}
        </div>
      )}
      <Modal isOpen={modal} onClose={() => setModal(false)} title={editing ? 'Editar serviço' : 'Novo serviço'} size="md">
        <div className="space-y-4">
          <div><label className="block text-sm font-medium text-gray-700 mb-1">Nome</label><input value={form.name} onChange={e => setForm({...form, name: e.target.value})} className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-yellow-400" placeholder="Ex: Corte masculino" /></div>
          <div><label className="block text-sm font-medium text-gray-700 mb-1">Descrição</label><textarea value={form.description} onChange={e => setForm({...form, description: e.target.value})} className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-yellow-400" rows={2} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="block text-sm font-medium text-gray-700 mb-1">Duração (min)</label><input type="number" value={form.duration_minutes} onChange={e => setForm({...form, duration_minutes: parseInt(e.target.value)})} className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-yellow-400" min="5" step="5" /></div>
            <div><label className="block text-sm font-medium text-gray-700 mb-1">Preço (R$)</label><input type="number" value={form.price} onChange={e => setForm({...form, price: e.target.value})} className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-yellow-400" step="0.01" min="0" /></div>
          </div>
          <div><label className="block text-sm font-medium text-gray-700 mb-1">Categoria</label>
            <select value={form.category} onChange={e => setForm({...form, category: e.target.value})} className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-yellow-400">
              {Object.entries(CATEGORIES).map(([v,l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </div>
          <button onClick={() => editing ? updateMut.mutate({ id: editing.id, ...form }) : createMut.mutate(form)}
            disabled={createMut.isPending || updateMut.isPending || !form.name || !form.price}
            className="w-full bg-yellow-500 hover:bg-yellow-400 disabled:opacity-60 text-dark-900 font-bold py-2.5 rounded-xl transition-all flex items-center justify-center gap-2">
            {(createMut.isPending || updateMut.isPending) ? <><Loader2 size={16} className="animate-spin" />Salvando...</> : 'Salvar serviço'}
          </button>
        </div>
      </Modal>
    </div>
  );
}

// ---- APPOINTMENTS ----
export function OwnerAppointments() {
  const shop = useShop();
  const [dateFilter, setDateFilter] = useState(new Date().toISOString().split('T')[0]);
  const [statusFilter, setStatusFilter] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['owner-appointments', shop?.id, dateFilter, statusFilter],
    queryFn: () => appointmentAPI.getBarbershop(shop?.id, { date: dateFilter, status: statusFilter || undefined }).then(r => r.data),
    enabled: !!shop?.id,
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div><h1 className="text-2xl font-black text-gray-900">Agendamentos</h1><p className="text-gray-500 text-sm mt-1">Gerencie os agendamentos da barbearia</p></div>
      </div>
      <div className="flex flex-wrap gap-3">
        <input type="date" value={dateFilter} onChange={e => setDateFilter(e.target.value)} className="px-4 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-yellow-400 text-sm" />
        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="px-4 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-yellow-400 text-sm">
          <option value="">Todos os status</option>
          {[['confirmed','Confirmado'],['completed','Concluído'],['cancelled','Cancelado'],['no_show','Não compareceu']].map(([v,l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      </div>
      {isLoading ? <div className="flex justify-center py-10"><LoadingSpinner /></div> : (
        <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
          {!data?.data?.length ? (
            <div className="text-center py-16 text-gray-400"><Calendar size={40} className="mx-auto mb-3 opacity-30" /><p>Nenhum agendamento para este filtro</p></div>
          ) : (
            <div className="divide-y divide-gray-50">
              {data?.data?.map(a => (
                <div key={a.id} className="px-5 py-4 flex items-center gap-4">
                  <div className="text-center w-14 flex-shrink-0">
                    <p className="text-xs text-gray-400">{new Date(a.start_datetime).toLocaleDateString('pt-BR', { day:'2-digit', month:'short' })}</p>
                    <p className="font-bold text-gray-900">{new Date(a.start_datetime).toLocaleTimeString('pt-BR', { hour:'2-digit', minute:'2-digit' })}</p>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-gray-900 truncate">{a.client_name}</p>
                    <p className="text-sm text-gray-500">{a.service_name} · {a.barber_name}</p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="font-bold text-gray-900">R$ {Number(a.price).toFixed(2).replace('.', ',')}</p>
                    <StatusBadge status={a.status} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ---- SETTINGS ----
export function OwnerSettings() {
  const qc = useQueryClient();
  const shop = useShop();
  const [form, setForm] = useState(null);
  const [loading, setLoading] = useState(false);

  if (shop && !form) {
    setForm({ name: shop.name, description: shop.description || '', phone: shop.phone || '', email: shop.email || '', address_street: shop.address_street || '', address_number: shop.address_number || '', address_neighborhood: shop.address_neighborhood || '', address_city: shop.address_city || '', address_state: shop.address_state || '', address_zip: shop.address_zip || '' });
  }

  const handleSave = async () => {
    if (!shop) return;
    setLoading(true);
    try {
      await barbershopAPI.update(shop.id, form);
      qc.invalidateQueries(['my-barbershops']);
      toast.success('Configurações salvas!');
    } catch {} finally { setLoading(false); }
  };

  if (!form) return <div className="flex justify-center py-20"><LoadingSpinner /></div>;

  const fields = [
    { label: 'Nome da barbearia', key: 'name' }, { label: 'Descrição', key: 'description', multiline: true },
    { label: 'Telefone', key: 'phone' }, { label: 'E-mail de contato', key: 'email' },
    { label: 'Rua', key: 'address_street' }, { label: 'Número', key: 'address_number' },
    { label: 'Bairro', key: 'address_neighborhood' }, { label: 'Cidade', key: 'address_city' },
    { label: 'Estado', key: 'address_state' }, { label: 'CEP', key: 'address_zip' },
  ];

  return (
    <div className="space-y-6 max-w-2xl">
      <div><h1 className="text-2xl font-black text-gray-900">Configurações</h1>
        {shop && <p className="text-gray-500 text-sm mt-1">Link público: <a href={`/barbearia/${shop.slug}`} target="_blank" className="text-yellow-600 hover:underline">/barbearia/{shop.slug}</a></p>}
      </div>
      <div className="bg-white rounded-xl border border-gray-100 p-6 space-y-4">
        <div className="grid sm:grid-cols-2 gap-4">
          {fields.map(({ label, key, multiline }) => (
            <div key={key} className={multiline ? 'sm:col-span-2' : ''}>
              <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
              {multiline ? (
                <textarea value={form[key]} onChange={e => setForm({...form, [key]: e.target.value})} rows={3}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-yellow-400" />
              ) : (
                <input value={form[key]} onChange={e => setForm({...form, [key]: e.target.value})}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-yellow-400" />
              )}
            </div>
          ))}
        </div>
        <button onClick={handleSave} disabled={loading}
          className="bg-yellow-500 hover:bg-yellow-400 disabled:opacity-60 text-dark-900 font-bold px-6 py-2.5 rounded-xl transition-all flex items-center gap-2">
          {loading ? <><Loader2 size={16} className="animate-spin" />Salvando...</> : 'Salvar configurações'}
        </button>
      </div>
    </div>
  );
}
