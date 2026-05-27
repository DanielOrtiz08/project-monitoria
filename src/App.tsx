import { useState, ReactNode } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { NotificationProvider } from './contexts/NotificationContext';
import Login from './components/Login';
import Layout from './components/Layout';
import Profile from './components/Profile';
import AdminDashboard from './views/admin/AdminDashboard';
import AdminRequests from './views/admin/AdminRequests';
import AdminUsers from './views/admin/AdminUsers';
import AdminPlazas from './views/admin/AdminPlazas';
import AdminSessions from './views/admin/AdminSessions';
import AdminAudit from './views/admin/AdminAudit';
import DocenteDashboard from './views/docente/DocenteDashboard';
import DocenteRequests from './views/docente/DocenteRequests';
import DocenteApplicants from './views/docente/DocenteApplicants';
import DocenteMonitors from './views/docente/DocenteMonitors';
import EstudiantePlazas from './views/estudiante/EstudiantePlazas';
import EstudianteApplications from './views/estudiante/EstudianteApplications';
import EstudianteSessions from './views/estudiante/EstudianteSessions';
import MonitorDashboard from './views/monitor/MonitorDashboard';
import MonitorSessions from './views/monitor/MonitorSessions';
import MonitorHistory from './views/monitor/MonitorHistory';
import MonitorAssignments from './views/monitor/MonitorAssignments';
import { LayoutDashboard, FileText, Users, BookOpen, Calendar, ScrollText, Edit3, Send, Clock, History, Award, UserCircle } from 'lucide-react';

const roleLabels: Record<string, string> = {
  admin: 'Administrador',
  docente: 'Docente',
  estudiante: 'Estudiante',
  monitor: 'Monitor',
};

function AppContent() {
  const { user, loading, switchRole } = useAuth();
  const [activeView, setActiveView] = useState('');

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-slate-400">Cargando...</div>
      </div>
    );
  }

  if (!user) return <Login />;

  const availableRoles = user.roles?.length ? user.roles : [user.role];
  const needsRoleChoice = availableRoles.length > 1 && !sessionStorage.getItem('roleSelected');

  if (needsRoleChoice) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="bg-white border border-slate-100 shadow-sm rounded-xl p-6 w-full max-w-md">
          <h2 className="text-xl font-bold text-slate-800 mb-2">Elige como quieres ingresar</h2>
          <p className="text-sm text-slate-500 mb-5">Tu cuenta tiene mas de un rol activo.</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {availableRoles.map(role => (
              <button
                key={role}
                onClick={() => switchRole(role)}
                className="border border-slate-200 rounded-lg px-4 py-3 text-left hover:border-slate-400 hover:bg-slate-50 transition-colors"
              >
                <span className="block text-sm font-semibold text-slate-800">{roleLabels[role]}</span>
                <span className="text-xs text-slate-500">Entrar al panel</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const role = user.role;

  const defaultView = activeView || (
    role === 'admin' ? 'dashboard' :
    role === 'docente' ? 'dashboard' :
    role === 'estudiante' ? 'plazas' :
    'dashboard'
  );

  const navConfig: Record<string, { label: string; key: string; icon: ReactNode }[]> = {
    admin: [
      { label: 'Dashboard', key: 'dashboard', icon: <LayoutDashboard size={16} /> },
      { label: 'Solicitudes', key: 'requests', icon: <FileText size={16} /> },
      { label: 'Plazas', key: 'plazas', icon: <BookOpen size={16} /> },
      { label: 'Usuarios', key: 'users', icon: <Users size={16} /> },
      { label: 'Sesiones', key: 'sessions', icon: <Calendar size={16} /> },
      { label: 'Auditoria', key: 'audit', icon: <ScrollText size={16} /> },
      { label: 'Perfil', key: 'profile', icon: <UserCircle size={16} /> },
    ],
    docente: [
      { label: 'Dashboard', key: 'dashboard', icon: <LayoutDashboard size={16} /> },
      { label: 'Solicitudes', key: 'requests', icon: <Edit3 size={16} /> },
      { label: 'Postulantes', key: 'applicants', icon: <Users size={16} /> },
      { label: 'Monitores', key: 'monitors', icon: <Award size={16} /> },
      { label: 'Perfil', key: 'profile', icon: <UserCircle size={16} /> },
    ],
    estudiante: [
      { label: 'Plazas', key: 'plazas', icon: <BookOpen size={16} /> },
      { label: 'Postulaciones', key: 'applications', icon: <Send size={16} /> },
      { label: 'Sesiones', key: 'sessions', icon: <Calendar size={16} /> },
      { label: 'Perfil', key: 'profile', icon: <UserCircle size={16} /> },
    ],
    monitor: [
      { label: 'Dashboard', key: 'dashboard', icon: <LayoutDashboard size={16} /> },
      { label: 'Sesiones', key: 'sessions', icon: <Clock size={16} /> },
      { label: 'Asignaciones', key: 'assignments', icon: <Award size={16} /> },
      { label: 'Historial', key: 'history', icon: <History size={16} /> },
      { label: 'Perfil', key: 'profile', icon: <UserCircle size={16} /> },
    ],
  };

  const viewMap: Record<string, ReactNode> = {
    dashboard: role === 'admin' ? <AdminDashboard /> : role === 'docente' ? <DocenteDashboard /> : <MonitorDashboard />,
    requests: role === 'admin' ? <AdminRequests /> : <DocenteRequests />,
    plazas: role === 'estudiante' ? <EstudiantePlazas /> : <AdminPlazas />,
    users: <AdminUsers />,
    sessions: role === 'admin' ? <AdminSessions /> : role === 'monitor' ? <MonitorSessions /> : <EstudianteSessions />,
    audit: <AdminAudit />,
    applicants: <DocenteApplicants />,
    monitors: <DocenteMonitors />,
    applications: <EstudianteApplications />,
    assignments: <MonitorAssignments />,
    history: <MonitorHistory />,
    profile: <Profile />,
  };

  const handleNav = (key: string) => setActiveView(key);
  const currentView = defaultView;

  return (
    <Layout navItems={navConfig[role] || []} activeKey={currentView} onNav={handleNav}>
      {viewMap[currentView] || <div>Vista no encontrada</div>}
    </Layout>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <NotificationProvider>
        <AppContent />
      </NotificationProvider>
    </AuthProvider>
  );
}
