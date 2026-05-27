import { useState, useEffect, ReactNode } from 'react';
import { api } from '../../api';
import { FileText, BookOpen, Users, Calendar, Award, Star, TrendingUp } from 'lucide-react';

interface Stats {
  requests: { total: string; pendientes: string; aprobadas: string; rechazadas: string };
  plazas: { total: string; abiertas: string };
  monitors: { total: string };
  sessions: { total: string; pendientes: string; aceptadas: string; realizadas: string; avg_rating: string | null };
  applicants: { total: string; en_evaluacion: string; aceptadas: string };
  bySubject: { subject: string; total: string; realizadas: string; avg_rating: string | null }[];
}

export default function DocenteDashboard() {
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    api.users.docenteStats().then(setStats).catch(() => {});
  }, []);

  if (!stats) return <div className="text-center py-12 text-slate-400">Cargando estadisticas...</div>;

  const maxSessions = Math.max(...stats.bySubject.map(s => parseInt(s.total)), 1);

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-bold text-slate-800">Panel de Docente</h2>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card icon={<FileText size={20} />} label="Solicitudes" value={stats.requests.total} sub={`${stats.requests.pendientes} pend`} color="emerald" />
        <Card icon={<BookOpen size={20} />} label="Plazas" value={stats.plazas.total} sub={`${stats.plazas.abiertas} abiertas`} color="emerald" />
        <Card icon={<Award size={20} />} label="Monitores" value={stats.monitors.total} sub="Activos" color="emerald" />
        <Card icon={<Users size={20} />} label="Postulantes" value={stats.applicants.total} sub={`${stats.applicants.en_evaluacion} en eval`} color="emerald" />
      </div>

      {/* Sessions & Ratings */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Session Stats */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-5">
          <h3 className="text-sm font-semibold text-slate-700 mb-4 flex items-center gap-2"><Calendar size={16} className="text-emerald-600" /> Sesiones de Monitoria</h3>
          <div className="space-y-3">
            <StatBar label="Pendientes" value={parseInt(stats.sessions.pendientes)} max={parseInt(stats.sessions.total) || 1} color="bg-amber-400" />
            <StatBar label="Aceptadas" value={parseInt(stats.sessions.aceptadas)} max={parseInt(stats.sessions.total) || 1} color="bg-sky-400" />
            <StatBar label="Realizadas" value={parseInt(stats.sessions.realizadas)} max={parseInt(stats.sessions.total) || 1} color="bg-emerald-400" />
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-sm">
            <span className="text-slate-500">Total: {stats.sessions.total}</span>
            {stats.sessions.avg_rating && (
              <span className="flex items-center gap-1 text-amber-600">
                <Star size={14} className="fill-amber-400 text-amber-400" />
                Promedio: {parseFloat(stats.sessions.avg_rating).toFixed(1)}
              </span>
            )}
          </div>
        </div>

        {/* By Subject */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-5">
          <h3 className="text-sm font-semibold text-slate-700 mb-4 flex items-center gap-2"><TrendingUp size={16} className="text-emerald-600" /> Sesiones por Materia</h3>
          {stats.bySubject.length === 0 ? (
            <p className="text-sm text-slate-400">Sin datos</p>
          ) : (
            <div className="space-y-4">
              {stats.bySubject.map(s => (
                <div key={s.subject}>
                  <div className="flex items-center justify-between text-sm mb-1">
                    <span className="text-slate-700 font-medium">{s.subject}</span>
                    <span className="text-slate-500">{s.realizadas}/{s.total} realizadas</span>
                  </div>
                  <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-emerald-400 rounded-full transition-all" style={{ width: `${(parseInt(s.total) / maxSessions) * 100}%` }} />
                  </div>
                  {s.avg_rating && (
                    <div className="flex items-center gap-1 mt-1 text-xs text-amber-600">
                      <Star size={10} className="fill-amber-400 text-amber-400" />
                      {parseFloat(s.avg_rating).toFixed(1)}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Request Status Donut-like */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-5">
        <h3 className="text-sm font-semibold text-slate-700 mb-4">Estado de Solicitudes</h3>
        <div className="flex items-center gap-6 flex-wrap">
          <DonutItem label="Pendientes" value={parseInt(stats.requests.pendientes)} total={parseInt(stats.requests.total) || 1} color="bg-amber-400" />
          <DonutItem label="Aprobadas" value={parseInt(stats.requests.aprobadas)} total={parseInt(stats.requests.total) || 1} color="bg-emerald-400" />
          <DonutItem label="Rechazadas" value={parseInt(stats.requests.rechazadas)} total={parseInt(stats.requests.total) || 1} color="bg-red-400" />
        </div>
      </div>
    </div>
  );
}

function Card({ icon, label, value, sub, color }: { icon: ReactNode; label: string; value: string; sub: string; color: string }) {
  const colors: Record<string, string> = { emerald: 'bg-emerald-50 text-emerald-600' };
  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-4 hover:shadow-md transition-shadow">
      <div className="flex items-center gap-2 mb-1">
        <div className={`p-1.5 rounded-lg ${colors[color] || 'bg-slate-50 text-slate-600'}`}>{icon}</div>
        <span className="text-xs font-medium text-slate-500">{label}</span>
      </div>
      <p className="text-2xl font-bold text-slate-800">{value}</p>
      <p className="text-xs text-slate-400">{sub}</p>
    </div>
  );
}

function StatBar({ label, value, max, color }: { label: string; value: number; max: number; color: string }) {
  const pct = max > 0 ? (value / max) * 100 : 0;
  return (
    <div className="flex items-center gap-3">
      <span className="text-xs text-slate-600 w-20">{label}</span>
      <div className="flex-1 h-2.5 bg-slate-100 rounded-full overflow-hidden">
        <div className={`h-full ${color} rounded-full transition-all`} style={{ width: `${pct}%` }} />
      </div>
      <span className="text-xs font-medium text-slate-700 w-6 text-right">{value}</span>
    </div>
  );
}

function DonutItem({ label, value, total, color }: { label: string; value: number; total: number; color: string }) {
  const pct = total > 0 ? Math.round((value / total) * 100) : 0;
  return (
    <div className="text-center">
      <div className={`w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-2 ${color} text-white`}>
        <div>
          <p className="text-xl font-bold">{value}</p>
          <p className="text-[10px]">{pct}%</p>
        </div>
      </div>
      <p className="text-xs text-slate-600 font-medium">{label}</p>
    </div>
  );
}
