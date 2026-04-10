import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../contexts/authStore';
import { Scissors, LayoutDashboard, Users, Package, Calendar, Settings, LogOut, Bell, Menu, X } from 'lucide-react';
import { useState } from 'react';
import toast from 'react-hot-toast';

const navItems = [
  { to: '/owner', icon: LayoutDashboard, label: 'Dashboard', end: true },
  { to: '/owner/appointments', icon: Calendar, label: 'Agendamentos' },
  { to: '/owner/barbers', icon: Users, label: 'Barbeiros' },
  { to: '/owner/services', icon: Package, label: 'Serviços' },
  { to: '/owner/settings', icon: Settings, label: 'Configurações' },
];

export default function OwnerLayout() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    toast.success('Até logo!');
    navigate('/login');
  };

  const NavContent = () => (
    <>
      <div className="px-6 py-5 border-b border-gray-100">
        <div className="flex items-center gap-3">
          <div className="bg-yellow-500 p-2 rounded-xl"><Scissors size={20} className="text-dark-900" /></div>
          <div><p className="font-bold text-gray-900">BarberPro</p><p className="text-xs text-gray-500">Painel do Dono</p></div>
        </div>
      </div>
      <nav className="flex-1 px-4 py-4 space-y-1">
        {navItems.map(({ to, icon: Icon, label, end }) => (
          <NavLink key={to} to={to} end={end} onClick={() => setOpen(false)}
            className={({ isActive }) => `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${isActive ? 'bg-yellow-50 text-yellow-700' : 'text-gray-600 hover:bg-gray-50'}`}>
            <Icon size={18} />{label}
          </NavLink>
        ))}
      </nav>
      <div className="px-4 pb-4 border-t border-gray-100 pt-4">
        <div className="flex items-center gap-3 px-3 py-2 mb-2">
          <div className="w-8 h-8 bg-yellow-500 rounded-full flex items-center justify-center text-dark-900 font-bold text-sm">{user?.name?.[0]}</div>
          <div className="flex-1 min-w-0"><p className="text-sm font-medium text-gray-900 truncate">{user?.name}</p><p className="text-xs text-gray-500 truncate">{user?.email}</p></div>
        </div>
        <button onClick={handleLogout} className="flex items-center gap-2 px-3 py-2 w-full text-sm text-gray-600 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all">
          <LogOut size={16} />Sair
        </button>
      </div>
    </>
  );

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex flex-col w-64 bg-white border-r border-gray-100 h-full">
        <NavContent />
      </aside>

      {/* Mobile Sidebar */}
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
          <aside className="absolute left-0 top-0 bottom-0 w-64 bg-white flex flex-col shadow-xl">
            <NavContent />
          </aside>
        </div>
      )}

      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="bg-white border-b border-gray-100 px-4 lg:px-6 py-3 flex items-center justify-between">
          <button className="lg:hidden p-2 rounded-lg hover:bg-gray-100" onClick={() => setOpen(true)}><Menu size={20} /></button>
          <div className="hidden lg:block" />
          <div className="flex items-center gap-2">
            <button className="p-2 rounded-lg hover:bg-gray-100 text-gray-600"><Bell size={20} /></button>
          </div>
        </header>
        <main className="flex-1 overflow-y-auto p-4 lg:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
