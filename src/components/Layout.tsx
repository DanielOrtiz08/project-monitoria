import { ReactNode, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNotifications } from '../contexts/NotificationContext';
import { Bell, LogOut, Menu, X } from 'lucide-react';

interface LayoutProps {
  children: ReactNode;
  navItems: { label: string; key: string; icon: ReactNode }[];
  activeKey: string;
  onNav: (key: string) => void;
}

const roleLabels: Record<string, string> = {
  admin: 'Administrador',
  docente: 'Docente',
  estudiante: 'Estudiante',
  monitor: 'Monitor',
};

const roleColors: Record<string, string> = {
  admin: 'bg-rose-600',
  docente: 'bg-emerald-600',
  estudiante: 'bg-sky-600',
  monitor: 'bg-amber-600',
};

const roleAccentColors: Record<string, string> = {
  admin: 'border-rose-600',
  docente: 'border-emerald-600',
  estudiante: 'border-sky-600',
  monitor: 'border-amber-600',
};

export default function Layout({ children, navItems, activeKey, onNav }: LayoutProps) {
  const { user, logout, switchRole } = useAuth();
  const { notifications, unreadCount, markRead, markAllRead } = useNotifications();
  const [showNotifs, setShowNotifs] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);

  if (!user) return null;
  const availableRoles = user.roles?.length ? user.roles : [user.role];

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className={`${roleColors[user.role]} text-white shadow-lg`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <button onClick={() => setMobileMenu(!mobileMenu)} className="lg:hidden p-1">
                {mobileMenu ? <X size={22} /> : <Menu size={22} />}
              </button>
              <h1 className="text-lg font-bold tracking-tight">Sistema de Monitorias</h1>
              <span className="text-xs font-medium bg-white/20 px-2 py-0.5 rounded-full">{roleLabels[user.role]}</span>
              {availableRoles.length > 1 && (
                <select
                  value={user.role}
                  onChange={e => switchRole(e.target.value as typeof user.role)}
                  className="text-xs bg-white/15 border border-white/25 rounded-md px-2 py-1 text-white outline-none"
                  title="Cambiar rol"
                >
                  {availableRoles.map(role => (
                    <option key={role} value={role} className="text-slate-800">{roleLabels[role]}</option>
                  ))}
                </select>
              )}
            </div>
            <div className="flex items-center gap-4">
              {/* Notifications */}
              <div className="relative">
                <button
                  onClick={() => setShowNotifs(!showNotifs)}
                  className="relative p-1 hover:bg-white/10 rounded transition-colors"
                >
                  <Bell size={20} />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] font-bold rounded-full w-4 h-4 flex items-center justify-center">
                      {unreadCount}
                    </span>
                  )}
                </button>
                {showNotifs && (
                  <div className="absolute right-0 mt-2 w-80 bg-white rounded-lg shadow-xl border border-slate-200 z-50 max-h-96 overflow-y-auto">
                    <div className="p-3 border-b border-slate-100 flex justify-between items-center">
                      <span className="text-sm font-semibold text-slate-700">Notificaciones</span>
                      {unreadCount > 0 && (
                        <button onClick={markAllRead} className="text-xs text-sky-600 hover:text-sky-800">Marcar todas</button>
                      )}
                    </div>
                    {notifications.length === 0 ? (
                      <p className="p-4 text-sm text-slate-400 text-center">Sin notificaciones</p>
                    ) : (
                      notifications.slice(0, 10).map(n => (
                        <div
                          key={n.id}
                          onClick={() => markRead(n.id)}
                          className={`p-3 border-b border-slate-50 cursor-pointer hover:bg-slate-50 transition-colors ${!n.is_read ? 'bg-sky-50' : ''}`}
                        >
                          <p className="text-sm font-medium text-slate-800">{n.title}</p>
                          <p className="text-xs text-slate-500 mt-0.5">{n.message}</p>
                          <p className="text-[10px] text-slate-400 mt-1">{new Date(n.created_at).toLocaleString('es')}</p>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
              <span className="text-sm hidden sm:block">{user.name}</span>
              <button onClick={logout} className="p-1 hover:bg-white/10 rounded transition-colors" title="Cerrar sesion">
                <LogOut size={20} />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Desktop nav */}
      <nav className="hidden lg:block bg-white border-b border-slate-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex gap-1">
            {navItems.map(item => (
              <button
                key={item.key}
                onClick={() => onNav(item.key)}
                className={`flex items-center gap-2 px-4 py-3 text-sm font-medium transition-colors border-b-2 ${
                  activeKey === item.key
                    ? `${roleAccentColors[user.role]} text-slate-900`
                    : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'
                }`}
              >
                {item.icon}
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </nav>

      {/* Mobile nav */}
      {mobileMenu && (
        <nav className="lg:hidden bg-white border-b border-slate-200 shadow-sm">
          <div className="px-4 py-2 space-y-1">
            {navItems.map(item => (
              <button
                key={item.key}
                onClick={() => { onNav(item.key); setMobileMenu(false); }}
                className={`flex items-center gap-2 w-full px-3 py-2 text-sm font-medium rounded-md transition-colors ${
                  activeKey === item.key
                    ? 'bg-slate-100 text-slate-900'
                    : 'text-slate-500 hover:bg-slate-50'
                }`}
              >
                {item.icon}
                {item.label}
              </button>
            ))}
          </div>
        </nav>
      )}

      {/* Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
        {children}
      </main>
    </div>
  );
}
