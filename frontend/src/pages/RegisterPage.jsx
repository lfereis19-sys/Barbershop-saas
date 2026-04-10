import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../contexts/authStore';
import { Scissors, Eye, EyeOff, Loader2, CheckCircle } from 'lucide-react';
import { authAPI } from '../services/api';
import toast from 'react-hot-toast';

export default function RegisterPage() {
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', confirmPassword: '' });
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password !== form.confirmPassword) { toast.error('Senhas não conferem'); return; }
    setLoading(true);
    try {
      await authAPI.register({ name: form.name, email: form.email, phone: form.phone, password: form.password });
      toast.success('Conta criada! Faça login para continuar.');
      navigate('/login');
    } catch {} finally { setLoading(false); }
  };

  const passwordOk = form.password.length >= 8 && /[A-Z]/.test(form.password) && /[0-9]/.test(form.password);

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center gap-2 mb-4">
            <div className="bg-yellow-500 p-2 rounded-xl"><Scissors size={20} className="text-dark-900" /></div>
            <span className="text-2xl font-black text-dark-900">BarberPro</span>
          </Link>
          <h1 className="text-2xl font-bold text-gray-900">Criar sua conta</h1>
          <p className="text-gray-500 mt-1">30 dias grátis, sem cartão de crédito</p>
        </div>
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8">
          <form onSubmit={handleSubmit} className="space-y-4">
            {[
              { label: 'Nome completo', key: 'name', type: 'text', placeholder: 'Seu nome' },
              { label: 'E-mail', key: 'email', type: 'email', placeholder: 'seu@email.com' },
              { label: 'Telefone', key: 'phone', type: 'tel', placeholder: '(11) 99999-9999' },
            ].map(({ label, key, type, placeholder }) => (
              <div key={key}>
                <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
                <input type={type} value={form[key]} onChange={e => setForm({...form, [key]: e.target.value})}
                  required={key !== 'phone'}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-yellow-400 focus:border-transparent transition-all"
                  placeholder={placeholder} />
              </div>
            ))}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Senha</label>
              <div className="relative">
                <input type={show ? 'text' : 'password'} value={form.password}
                  onChange={e => setForm({...form, password: e.target.value})} required
                  className="w-full px-4 py-2.5 pr-11 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-yellow-400 focus:border-transparent transition-all"
                  placeholder="Mínimo 8 caracteres" />
                <button type="button" onClick={() => setShow(!show)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">
                  {show ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {form.password && (
                <div className="mt-1 space-y-1">
                  {[['8+ caracteres', form.password.length >= 8], ['Letra maiúscula', /[A-Z]/.test(form.password)], ['Número', /[0-9]/.test(form.password)]].map(([t, ok]) => (
                    <div key={t} className={`flex items-center gap-1.5 text-xs ${ok ? 'text-green-600' : 'text-gray-400'}`}>
                      <CheckCircle size={12} className={ok ? 'text-green-500' : 'text-gray-300'} />{t}
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Confirmar senha</label>
              <input type="password" value={form.confirmPassword}
                onChange={e => setForm({...form, confirmPassword: e.target.value})} required
                className={`w-full px-4 py-2.5 border rounded-xl focus:outline-none focus:ring-2 focus:ring-yellow-400 focus:border-transparent transition-all ${form.confirmPassword && form.confirmPassword !== form.password ? 'border-red-400' : 'border-gray-300'}`}
                placeholder="Repita a senha" />
            </div>
            <button type="submit" disabled={loading || !passwordOk}
              className="w-full bg-yellow-500 hover:bg-yellow-400 disabled:opacity-60 text-dark-900 font-bold py-3 rounded-xl transition-all flex items-center justify-center gap-2">
              {loading ? <><Loader2 size={18} className="animate-spin" />Criando conta...</> : 'Criar conta grátis'}
            </button>
          </form>
          <p className="text-center text-sm text-gray-500 mt-6">
            Já tem conta? <Link to="/login" className="text-yellow-600 font-semibold hover:text-yellow-700">Entrar</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
