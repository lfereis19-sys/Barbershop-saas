import { Link } from 'react-router-dom';
import { Scissors, Star, Calendar, Shield, TrendingUp, Users, CheckCircle, ChevronRight, MapPin, Clock } from 'lucide-react';

const features = [
  { icon: Calendar, title: 'Agendamento Online 24/7', desc: 'Clientes agendam a qualquer hora pelo celular ou computador, sem ligações.' },
  { icon: Users, title: 'Gestão de Barbeiros', desc: 'Controle horários, serviços e agenda de cada barbeiro da sua equipe.' },
  { icon: TrendingUp, title: 'Relatórios e Métricas', desc: 'Acompanhe receita, agendamentos e crescimento do seu negócio em tempo real.' },
  { icon: Shield, title: 'Seguro e Confiável', desc: 'Dados protegidos com criptografia de ponta. Disponibilidade 99.9%.' },
];

const plans = [
  { name: 'Basic', price: 49.90, barbers: 2, services: 10, popular: false, features: ['2 barbeiros', '10 serviços', 'Agendamento online', 'Relatórios básicos', 'Suporte por e-mail'] },
  { name: 'Pro', price: 99.90, barbers: 8, services: 50, popular: true, features: ['8 barbeiros', '50 serviços', 'Agendamento online', 'Relatórios avançados', 'Notificações automáticas', 'Suporte prioritário'] },
  { name: 'Enterprise', price: 199.90, barbers: '∞', services: '∞', popular: false, features: ['Barbeiros ilimitados', 'Serviços ilimitados', 'Multi-unidades', 'API personalizada', 'Gerente de conta dedicado'] },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white">
      {/* Nav */}
      <header className="sticky top-0 z-50 bg-white/95 backdrop-blur border-b border-gray-100">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-yellow-500 p-1.5 rounded-xl"><Scissors size={18} className="text-dark-900" /></div>
            <span className="text-xl font-black text-dark-900">BarberPro</span>
          </div>
          <nav className="hidden md:flex items-center gap-6 text-sm text-gray-600">
            <a href="#features" className="hover:text-gray-900 transition-colors">Recursos</a>
            <a href="#pricing" className="hover:text-gray-900 transition-colors">Preços</a>
            <Link to="/barbearia/barbearia-classica-demo" className="hover:text-gray-900 transition-colors">Demo</Link>
          </nav>
          <div className="flex items-center gap-3">
            <Link to="/login" className="text-sm font-medium text-gray-700 hover:text-gray-900 transition-colors">Entrar</Link>
            <Link to="/register" className="bg-yellow-500 hover:bg-yellow-400 text-dark-900 font-semibold text-sm px-4 py-2 rounded-xl transition-all">
              Começar grátis
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="bg-dark-900 text-white relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-yellow-500/20 via-transparent to-transparent" />
        <div className="max-w-6xl mx-auto px-4 py-24 lg:py-32 relative">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 bg-yellow-500/10 border border-yellow-500/20 rounded-full px-4 py-1.5 mb-6">
              <Star size={14} className="text-yellow-400" />
              <span className="text-sm text-yellow-300 font-medium">Plataforma #1 para barbearias</span>
            </div>
            <h1 className="text-4xl lg:text-6xl font-black leading-tight mb-6">
              Sua barbearia <span className="text-yellow-400">sempre lotada</span>, você no controle
            </h1>
            <p className="text-gray-400 text-lg lg:text-xl mb-8 leading-relaxed">
              Sistema completo de agendamento online para barbearias. Gerencie sua equipe, serviços e clientes em um só lugar.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link to="/register" className="bg-yellow-500 hover:bg-yellow-400 text-dark-900 font-bold px-6 py-3 rounded-xl transition-all flex items-center gap-2">
                Testar 30 dias grátis <ChevronRight size={18} />
              </Link>
              <Link to="/barbearia/barbearia-classica-demo" className="border border-gray-700 hover:border-gray-500 text-white font-semibold px-6 py-3 rounded-xl transition-all">
                Ver demonstração
              </Link>
            </div>
            <div className="flex items-center gap-6 mt-8 text-sm text-gray-500">
              {['Sem cartão de crédito', 'Cancele quando quiser', 'Suporte incluso'].map(t => (
                <span key={t} className="flex items-center gap-1.5"><CheckCircle size={14} className="text-yellow-500" />{t}</span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="border-b border-gray-100 bg-white">
        <div className="max-w-6xl mx-auto px-4 py-12 grid grid-cols-2 lg:grid-cols-4 gap-8 text-center">
          {[['1.200+', 'Barbearias ativas'], ['85.000+', 'Agendamentos/mês'], ['4.8★', 'Avaliação média'], ['99.9%', 'Disponibilidade']].map(([v, l]) => (
            <div key={l}><p className="text-3xl font-black text-dark-900">{v}</p><p className="text-sm text-gray-500 mt-1">{l}</p></div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section id="features" className="max-w-6xl mx-auto px-4 py-20">
        <div className="text-center mb-12">
          <h2 className="text-3xl lg:text-4xl font-black text-dark-900 mb-4">Tudo que sua barbearia precisa</h2>
          <p className="text-gray-500 text-lg max-w-xl mx-auto">Do agendamento ao financeiro, uma plataforma completa para modernizar seu negócio.</p>
        </div>
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map(({ icon: Icon, title, desc }) => (
            <div key={title} className="p-6 rounded-2xl border border-gray-100 hover:border-yellow-200 hover:shadow-md transition-all group">
              <div className="w-12 h-12 bg-yellow-50 rounded-xl flex items-center justify-center mb-4 group-hover:bg-yellow-100 transition-colors">
                <Icon size={22} className="text-yellow-600" />
              </div>
              <h3 className="font-bold text-dark-900 mb-2">{title}</h3>
              <p className="text-sm text-gray-500 leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="bg-gray-50 py-20">
        <div className="max-w-6xl mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl lg:text-4xl font-black text-dark-900 mb-4">Como funciona</h2>
          </div>
          <div className="grid md:grid-cols-3 gap-8">
            {[
              { n: '1', t: 'Cadastre sua barbearia', d: 'Crie sua conta, configure sua equipe e serviços em minutos.' },
              { n: '2', t: 'Compartilhe seu link', d: 'Envie o link da sua barbearia para seus clientes por WhatsApp ou redes sociais.' },
              { n: '3', t: 'Receba os agendamentos', d: 'Clientes agendam online e você recebe notificações em tempo real.' },
            ].map(({ n, t, d }) => (
              <div key={n} className="text-center">
                <div className="w-12 h-12 bg-yellow-500 rounded-full flex items-center justify-center text-dark-900 font-black text-xl mx-auto mb-4">{n}</div>
                <h3 className="font-bold text-dark-900 text-lg mb-2">{t}</h3>
                <p className="text-gray-500">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="max-w-6xl mx-auto px-4 py-20">
        <div className="text-center mb-12">
          <h2 className="text-3xl lg:text-4xl font-black text-dark-900 mb-4">Planos para todo tamanho</h2>
          <p className="text-gray-500">Sem taxa de instalação. Cancele a qualquer momento.</p>
        </div>
        <div className="grid md:grid-cols-3 gap-6 max-w-4xl mx-auto">
          {plans.map(plan => (
            <div key={plan.name} className={`rounded-2xl p-6 border-2 relative ${plan.popular ? 'border-yellow-400 shadow-lg shadow-yellow-100' : 'border-gray-100'}`}>
              {plan.popular && <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-yellow-400 text-dark-900 text-xs font-bold px-4 py-1 rounded-full">MAIS POPULAR</div>}
              <h3 className="font-black text-xl text-dark-900">{plan.name}</h3>
              <div className="my-4"><span className="text-4xl font-black text-dark-900">R${plan.price.toFixed(2).replace('.', ',')}</span><span className="text-gray-500">/mês</span></div>
              <ul className="space-y-2 mb-6">
                {plan.features.map(f => <li key={f} className="flex items-center gap-2 text-sm text-gray-700"><CheckCircle size={15} className="text-yellow-500 flex-shrink-0" />{f}</li>)}
              </ul>
              <Link to="/register" className={`block text-center py-3 rounded-xl font-semibold text-sm transition-all ${plan.popular ? 'bg-yellow-500 hover:bg-yellow-400 text-dark-900' : 'border-2 border-gray-200 hover:border-yellow-400 text-dark-900'}`}>
                Começar agora
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="bg-dark-900 text-white py-20">
        <div className="max-w-3xl mx-auto px-4 text-center">
          <h2 className="text-3xl lg:text-4xl font-black mb-4">Pronto para modernizar sua barbearia?</h2>
          <p className="text-gray-400 text-lg mb-8">Junte-se a mais de 1.200 barbearias que já usam o BarberPro.</p>
          <Link to="/register" className="inline-flex items-center gap-2 bg-yellow-500 hover:bg-yellow-400 text-dark-900 font-bold px-8 py-4 rounded-xl text-lg transition-all">
            Criar conta grátis <ChevronRight size={20} />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-gray-100 py-8">
        <div className="max-w-6xl mx-auto px-4 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="bg-yellow-500 p-1.5 rounded-lg"><Scissors size={14} className="text-dark-900" /></div>
            <span className="font-bold text-dark-900">BarberPro</span>
          </div>
          <p className="text-sm text-gray-500">© 2025 BarberPro. Todos os direitos reservados.</p>
        </div>
      </footer>
    </div>
  );
}
