import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../contexts/authStore';
import { Scissors, LayoutDashboard, Store, Users, TrendingUp, LogOut, Menu, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import toast from 'react-hot-toast';

const navItems = [
  { to: '/admin', icon: LayoutDashboard, label: 'Dashboard', end: true },
  { to: '/admin/barbershops', icon: Store, label: 'Barbearias' },
  { to: '/admin/users', icon: Users, label: 'Usuários' },
  { to: '/admin/revenue', icon: TrendingUp, label: 'Receitas' },
];

export default function AdminLayout() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const handleLogout = async () => { await logout(); toast.success('Até logo!'); navigate('/login'); };

  const NavContent = () => (
    <>
      <div className="px-6 py-5 border-b border-dark-800">
        <div className="flex items-center gap-3">
          <div className="bg-yellow-500 p-2 rounded-xl"><ShieldCheck size={20} className="text-dark-900" /></div>
          <div><p className="font-bold text-white">BarberPro</p><p className="text-xs text-gray-400">Admin Master</p></div>
        </div>
      </div>
      <nav className="flex-1 px-4 py-4 space-y-1">
        {navItems.map(({ to, icon: Icon, label, end }) => (
          <NavLink key={to} to={to} end={end} onClick={() => setOpen(false)}
            className={({ isActive }) => `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${isActive ? 'bg-yellow-500/20 text-yellow-400' : 'text-gray-400 hover:bg-dark-700 hover:text-white'}`}>
            <Icon size={18} />{label}
          </NavLink>
        ))}
      </nav>
      <div className="px-4 pb-4 border-t border-dark-800 pt-4">
        <div className="flex items-center gap-3 px-3 py-2 mb-2">
          <div className="w-8 h-8 bg-yellow-500 rounded-full flex items-center justify-center text-dark-900 font-bold text-sm">{user?.name?.[0]}</div>
          <div className="flex-1 min-w-0"><p className="text-sm font-medium text-white truncate">{user?.name}</p><p className="text-xs text-gray-400">Admin</p></div>
        </div>
        <button onClick={handleLogout} className="flex items-center gap-2 px-3 py-2 w-full text-sm text-gray-400 hover:text-red-400 hover:bg-red-500/10 rounded-xl transition-all">
          <LogOut size={16} />Sair
        </button>
      </div>
    </>
  );

  return (
    <div className="flex h-screen overflow-hidden bg-dark-950">
      <aside className="hidden lg:flex flex-col w-64 bg-dark-900 border-r border-dark-800 h-full">
        <NavContent />
      </aside>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/60" onClick={() => setOpen(false)} />
          <aside className="absolute left-0 top-0 bottom-0 w-64 bg-dark-900 flex flex-col shadow-2xl">
            <NavContent />
          </aside>
        </div>
      )}
      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="bg-dark-900 border-b border-dark-800 px-4 lg:px-6 py-3 flex items-center justify-between">
          <button className="lg:hidden p-2 rounded-lg hover:bg-dark-700 text-gray-400" onClick={() => setOpen(true)}><Menu size={20} /></button>
          <div className="hidden lg:flex items-center gap-2 text-gray-400 text-sm"><ShieldCheck size={16} className="text-yellow-500" /><span>Painel Administrativo</span></div>
          <div />
        </header>
        <main className="flex-1 overflow-y-auto p-4 lg:p-6 bg-dark-950">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
