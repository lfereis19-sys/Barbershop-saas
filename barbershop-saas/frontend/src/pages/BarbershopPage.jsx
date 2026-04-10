import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { barbershopAPI, barberAPI, appointmentAPI, reviewAPI } from '../services/api';
import { useAuthStore } from '../contexts/authStore';
import { MapPin, Phone, Star, Clock, ChevronLeft, ChevronRight, Check, Loader2, Scissors } from 'lucide-react';
import toast from 'react-hot-toast';
import LoadingSpinner from '../components/shared/LoadingSpinner';

const DAYS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

function getCalendarDays() {
  const days = [];
  const today = new Date();
  for (let i = 0; i < 30; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    days.push(d);
  }
  return days;
}

export default function BarbershopPage() {
  const { slug } = useParams();
  const { isAuthenticated, user } = useAuthStore();
  const [step, setStep] = useState(1); // 1=service, 2=barber, 3=datetime, 4=confirm
  const [selected, setSelected] = useState({ service: null, barber: null, date: null, slot: null });
  const [booking, setBooking] = useState(false);
  const [booked, setBooked] = useState(false);

  const { data: shopData, isLoading } = useQuery({
    queryKey: ['barbershop-public', slug],
    queryFn: () => barbershopAPI.getBySlug(slug).then(r => r.data.data),
  });

  const { data: slots } = useQuery({
    queryKey: ['slots', selected.barber?.id, selected.service?.id, selected.date],
    queryFn: () => appointmentAPI.getSlots({ barberId: selected.barber?.id, serviceId: selected.service?.id, date: selected.date }).then(r => r.data.data),
    enabled: !!selected.barber && !!selected.service && !!selected.date,
  });

  const { data: reviews } = useQuery({
    queryKey: ['reviews', shopData?.id],
    queryFn: () => reviewAPI.list(shopData?.id).then(r => r.data),
    enabled: !!shopData?.id,
  });

  if (isLoading) return <LoadingSpinner fullscreen />;
  if (!shopData) return <div className="min-h-screen flex items-center justify-center"><p className="text-gray-500">Barbearia não encontrada.</p></div>;

  const calDays = getCalendarDays();

  const handleBook = async () => {
    if (!isAuthenticated) { window.location.href = '/login'; return; }
    setBooking(true);
    try {
      await appointmentAPI.create({
        barbershopId: shopData.id,
        barberId: selected.barber.id,
        serviceId: selected.service.id,
        startDatetime: selected.slot,
        notes: '',
      });
      setBooked(true);
      toast.success('Agendamento confirmado!');
    } catch {} finally { setBooking(false); }
  };

  const formatSlot = (iso) => new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  const formatDate = (iso) => new Date(iso).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-dark-900 text-white">
        <div className="max-w-4xl mx-auto px-4 py-8">
          <Link to="/" className="flex items-center gap-2 mb-6 text-gray-400 hover:text-white text-sm transition-colors w-fit">
            <ChevronLeft size={16} />Voltar
          </Link>
          <div className="flex items-start gap-4">
            <div className="w-16 h-16 bg-yellow-500 rounded-2xl flex items-center justify-center flex-shrink-0">
              <Scissors size={28} className="text-dark-900" />
            </div>
            <div>
              <h1 className="text-2xl font-black">{shopData.name}</h1>
              {shopData.address_city && <p className="text-gray-400 flex items-center gap-1.5 mt-1"><MapPin size={14} />{shopData.address_street}, {shopData.address_number} — {shopData.address_city}/{shopData.address_state}</p>}
              <div className="flex items-center gap-4 mt-2">
                <span className="flex items-center gap-1 text-yellow-400"><Star size={14} fill="currentColor" /><span className="font-semibold">{Number(shopData.avg_rating).toFixed(1)}</span><span className="text-gray-500 text-sm">({shopData.total_reviews} avaliações)</span></span>
                {shopData.phone && <span className="text-gray-400 flex items-center gap-1 text-sm"><Phone size={13} />{shopData.phone}</span>}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-8">
        {booked ? (
          <div className="bg-white rounded-2xl p-10 text-center shadow-sm border border-gray-100">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4"><Check size={32} className="text-green-600" /></div>
            <h2 className="text-2xl font-black text-gray-900 mb-2">Agendamento confirmado!</h2>
            <p className="text-gray-500 mb-1">{selected.service.name} com {selected.barber.name}</p>
            <p className="text-gray-500 mb-6">{formatDate(selected.slot)} às {formatSlot(selected.slot)}</p>
            <div className="flex gap-3 justify-center">
              <button onClick={() => { setBooked(false); setStep(1); setSelected({ service: null, barber: null, date: null, slot: null }); }}
                className="px-5 py-2.5 border-2 border-gray-200 rounded-xl font-semibold text-sm hover:border-yellow-400 transition-all">Novo agendamento</button>
              <Link to="/dashboard/appointments" className="px-5 py-2.5 bg-yellow-500 hover:bg-yellow-400 text-dark-900 font-bold rounded-xl text-sm transition-all">Ver meus agendamentos</Link>
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            {/* Steps */}
            <div className="border-b border-gray-100 px-6 py-4">
              <div className="flex items-center gap-2">
                {['Serviço', 'Barbeiro', 'Data e hora', 'Confirmar'].map((label, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <div className={`flex items-center gap-1.5 text-sm font-medium ${step === i+1 ? 'text-yellow-600' : step > i+1 ? 'text-green-600' : 'text-gray-400'}`}>
                      <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${step === i+1 ? 'bg-yellow-500 text-dark-900' : step > i+1 ? 'bg-green-500 text-white' : 'bg-gray-200 text-gray-500'}`}>
                        {step > i+1 ? <Check size={12} /> : i+1}
                      </div>
                      <span className="hidden sm:block">{label}</span>
                    </div>
                    {i < 3 && <ChevronRight size={14} className="text-gray-300" />}
                  </div>
                ))}
              </div>
            </div>

            <div className="p-6">
              {/* Step 1: Service */}
              {step === 1 && (
                <div>
                  <h3 className="font-bold text-gray-900 mb-4">Escolha o serviço</h3>
                  <div className="grid sm:grid-cols-2 gap-3">
                    {shopData.services?.map(svc => (
                      <button key={svc.id} onClick={() => { setSelected({...selected, service: svc}); setStep(2); }}
                        className="flex items-center justify-between p-4 border-2 rounded-xl text-left transition-all hover:border-yellow-400 hover:bg-yellow-50 border-gray-200">
                        <div>
                          <p className="font-semibold text-gray-900">{svc.name}</p>
                          <p className="text-sm text-gray-500 flex items-center gap-1"><Clock size={12} />{svc.duration_minutes} min</p>
                        </div>
                        <p className="font-bold text-yellow-600">R$ {Number(svc.price).toFixed(2).replace('.', ',')}</p>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Step 2: Barber */}
              {step === 2 && (
                <div>
                  <button onClick={() => setStep(1)} className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 mb-4"><ChevronLeft size={15} />Voltar</button>
                  <h3 className="font-bold text-gray-900 mb-4">Escolha o barbeiro</h3>
                  <div className="grid sm:grid-cols-2 gap-3">
                    {shopData.barbers?.map(barber => (
                      <button key={barber.id} onClick={() => { setSelected({...selected, barber}); setStep(3); }}
                        className="flex items-center gap-3 p-4 border-2 rounded-xl text-left transition-all hover:border-yellow-400 hover:bg-yellow-50 border-gray-200">
                        <div className="w-12 h-12 bg-yellow-500 rounded-full flex items-center justify-center text-dark-900 font-bold text-lg flex-shrink-0">
                          {barber.name[0]}
                        </div>
                        <div>
                          <p className="font-semibold text-gray-900">{barber.name}</p>
                          <p className="text-sm text-yellow-600 flex items-center gap-1"><Star size={12} fill="currentColor" />{Number(barber.rating || 0).toFixed(1)}</p>
                          {barber.bio && <p className="text-xs text-gray-400 mt-0.5 line-clamp-1">{barber.bio}</p>}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Step 3: Date & Time */}
              {step === 3 && (
                <div>
                  <button onClick={() => setStep(2)} className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 mb-4"><ChevronLeft size={15} />Voltar</button>
                  <h3 className="font-bold text-gray-900 mb-4">Escolha a data</h3>
                  <div className="flex gap-2 overflow-x-auto pb-2 mb-6">
                    {calDays.map(day => {
                      const dateStr = day.toISOString().split('T')[0];
                      const isSelected = selected.date === dateStr;
                      return (
                        <button key={dateStr} onClick={() => setSelected({...selected, date: dateStr, slot: null})}
                          className={`flex-shrink-0 flex flex-col items-center p-3 rounded-xl border-2 transition-all w-14 ${isSelected ? 'border-yellow-400 bg-yellow-50' : 'border-gray-200 hover:border-yellow-300'}`}>
                          <span className="text-xs text-gray-500">{DAYS[day.getDay()]}</span>
                          <span className={`text-lg font-bold ${isSelected ? 'text-yellow-600' : 'text-gray-800'}`}>{day.getDate()}</span>
                          <span className="text-xs text-gray-400">{day.toLocaleDateString('pt-BR', { month: 'short' })}</span>
                        </button>
                      );
                    })}
                  </div>
                  {selected.date && (
                    <div>
                      <h4 className="font-semibold text-gray-700 mb-3">Horários disponíveis</h4>
                      {!slots ? <div className="flex justify-center py-6"><LoadingSpinner /></div> :
                        slots.length === 0 ? <p className="text-gray-400 text-sm text-center py-6">Nenhum horário disponível nesta data.</p> : (
                          <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                            {slots.map(slot => (
                              <button key={slot} onClick={() => { setSelected({...selected, slot}); setStep(4); }}
                                className={`py-2 rounded-xl text-sm font-medium border-2 transition-all ${selected.slot === slot ? 'border-yellow-400 bg-yellow-50 text-yellow-700' : 'border-gray-200 hover:border-yellow-300 text-gray-700'}`}>
                                {formatSlot(slot)}
                              </button>
                            ))}
                          </div>
                        )
                      }
                    </div>
                  )}
                </div>
              )}

              {/* Step 4: Confirm */}
              {step === 4 && (
                <div>
                  <button onClick={() => setStep(3)} className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 mb-4"><ChevronLeft size={15} />Voltar</button>
                  <h3 className="font-bold text-gray-900 mb-6">Confirmar agendamento</h3>
                  <div className="bg-gray-50 rounded-xl p-5 space-y-3 mb-6">
                    {[
                      ['Serviço', selected.service?.name],
                      ['Barbeiro', selected.barber?.name],
                      ['Data', selected.date ? formatDate(selected.slot) : ''],
                      ['Horário', selected.slot ? formatSlot(selected.slot) : ''],
                      ['Duração', `${selected.service?.duration_minutes} minutos`],
                      ['Valor', `R$ ${Number(selected.service?.price).toFixed(2).replace('.', ',')}`],
                    ].map(([label, value]) => (
                      <div key={label} className="flex justify-between text-sm">
                        <span className="text-gray-500">{label}</span>
                        <span className="font-semibold text-gray-900">{value}</span>
                      </div>
                    ))}
                  </div>
                  {!isAuthenticated && (
                    <p className="text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-xl p-3 mb-4">
                      Você precisa estar logado para confirmar. <Link to="/login" className="font-bold underline">Entrar agora</Link>
                    </p>
                  )}
                  <button onClick={handleBook} disabled={booking}
                    className="w-full bg-yellow-500 hover:bg-yellow-400 disabled:opacity-60 text-dark-900 font-bold py-3.5 rounded-xl transition-all flex items-center justify-center gap-2">
                    {booking ? <><Loader2 size={18} className="animate-spin" />Confirmando...</> : <><Check size={18} />Confirmar agendamento</>}
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Reviews */}
        {reviews?.data?.notifications?.length > 0 || (reviews?.data && Array.isArray(reviews.data)) ? (
          <div className="mt-8">
            <h2 className="text-xl font-bold text-gray-900 mb-4">Avaliações dos clientes</h2>
            <div className="space-y-4">
              {(reviews.data || []).slice(0, 5).map(review => (
                <div key={review.id} className="bg-white rounded-xl p-5 border border-gray-100">
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-9 h-9 bg-yellow-500 rounded-full flex items-center justify-center text-dark-900 font-bold text-sm">{review.client_name?.[0]}</div>
                    <div>
                      <p className="font-semibold text-gray-900 text-sm">{review.client_name}</p>
                      <div className="flex gap-0.5">{Array.from({length:5}).map((_,i)=><Star key={i} size={12} className={i<review.rating?'text-yellow-400 fill-yellow-400':'text-gray-200'} />)}</div>
                    </div>
                  </div>
                  {review.comment && <p className="text-sm text-gray-600">{review.comment}</p>}
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
