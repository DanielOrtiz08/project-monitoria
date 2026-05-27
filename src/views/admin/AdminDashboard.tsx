import { useState, useEffect, ReactNode } from 'react';
import { api } from '../../api';
import { Users, FileText, Calendar, CheckCircle, Clock, TrendingUp, BookOpen } from 'lucide-react';

interface Stats {
  users: { total: string; docentes: string; estudiantes: string; monitores: string };
  requests: { total: string; pendientes: string; aprobadas: string; rechazadas: string };
  plazas: { total: string; abiertas: string };
  applications: { total: string; en_evaluacion: string; aceptadas: string; rechazadas: string };
  sessions: { total: string; pendientes: string; aceptadas: string; realizadas: string };
  monitors: { total: string };
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    api.users.stats().then(setStats).catch(() => {});
  }, []);

  if (!stats) return <div className="text-center py-12 text-slate-400">Cargando estadisticas...</div>;

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-bold text-slate-800">Panel de Administracion</h2>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={<Users size={20} />} label="Usuarios" value={stats.users.total} color="rose" details={`${stats.users.docentes} doc, ${stats.users.estudiantes} est, ${stats.users.monitores} mon`} />
        <StatCard icon={<FileText size={20} />} label="Solicitudes" value={stats.requests.total} color="rose" details={`${stats.requests.pendientes} pend, ${stats.requests.aprobadas} aprob, ${stats.requests.rechazadas} rech`} />
        <StatCard icon={<BookOpen size={20} />} label="Plazas Abiertas" value={stats.plazas.abiertas} color="rose" details={`de ${stats.plazas.total} total`} />
        <StatCard icon={<TrendingUp size={20} />} label="Monitores Activos" value={stats.monitors.total} color="rose" details="Asignaciones activas" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <StatCard icon={<CheckCircle size={20} />} label="Postulaciones" value={stats.applications.total} color="emerald" details={`${stats.applications.aceptadas} acept, ${stats.applications.rechazadas} rech`} />
        <StatCard icon={<Calendar size={20} />} label="Sesiones" value={stats.sessions.total} color="sky" details={`${stats.sessions.realizadas} realizadas, ${stats.sessions.pendientes} pend`} />
        <StatCard icon={<Clock size={20} />} label="En Evaluacion" value={stats.applications.en_evaluacion} color="amber" details="Postulaciones pendientes" />
      </div>
    </div>
  );
}

const colorMap: Record<string, string> = {
  rose: 'bg-rose-50 text-rose-600',
  emerald: 'bg-emerald-50 text-emerald-600',
  sky: 'bg-sky-50 text-sky-600',
  amber: 'bg-amber-50 text-amber-600',
};

function StatCard({ icon, label, value, color, details }: { icon: ReactNode; label: string; value: string; color: string; details: string }) {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-4 hover:shadow-md transition-shadow">
      <div className="flex items-center gap-3 mb-2">
        <div className={`p-2 rounded-lg ${colorMap[color] || 'bg-slate-50 text-slate-600'}`}>{icon}</div>
        <span className="text-sm font-medium text-slate-500">{label}</span>
      </div>
      <p className="text-2xl font-bold text-slate-800">{value}</p>
      <p className="text-xs text-slate-400 mt-1">{details}</p>
    </div>
  );
}
