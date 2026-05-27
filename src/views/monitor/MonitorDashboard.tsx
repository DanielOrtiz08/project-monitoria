import { useState, useEffect } from 'react';
import { api } from '../../api';
import { Calendar, Star, Users, TrendingUp, MessageSquare, CheckCircle, XCircle } from 'lucide-react';

interface Stats {
  sessions: { total: string; pendientes: string; aceptadas: string; realizadas: string; canceladas: string };
  ratings: { avg_rating: string | null; total_ratings: string; five_stars: string; four_stars: string; three_stars: string; two_stars: string; one_star: string };
  attendance: { attended: string; not_attended: string };
  bySubject: { subject: string; total: string; avg_rating: string | null }[];
  recentRatings: { rating: number; rating_comment: string; topic: string; proposed_date: string; student_name: string }[];
}

export default function MonitorDashboard() {
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    api.users.monitorStats().then(setStats).catch(() => {});
  }, []);

  if (!stats) return <div className="text-center py-12 text-slate-400">Cargando estadisticas...</div>;

  const totalRatings = parseInt(stats.ratings.total_ratings) || 0;
  const avgRating = stats.ratings.avg_rating ? parseFloat(stats.ratings.avg_rating) : 0;
  const totalAttended = parseInt(stats.attendance.attended) || 0;
  const totalAbsent = parseInt(stats.attendance.not_attended) || 0;
  const totalAttendance = totalAttended + totalAbsent;
  const attendanceRate = totalAttendance > 0 ? Math.round((totalAttended / totalAttendance) * 100) : 0;

  const starDistribution = [
    { stars: 5, count: parseInt(stats.ratings.five_stars) || 0 },
    { stars: 4, count: parseInt(stats.ratings.four_stars) || 0 },
    { stars: 3, count: parseInt(stats.ratings.three_stars) || 0 },
    { stars: 2, count: parseInt(stats.ratings.two_stars) || 0 },
    { stars: 1, count: parseInt(stats.ratings.one_star) || 0 },
  ];
  const maxStarCount = Math.max(...starDistribution.map(s => s.count), 1);

  const maxSessions = Math.max(...stats.bySubject.map(s => parseInt(s.total)), 1);

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-bold text-slate-800">Panel de Monitor</h2>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <SummaryCard icon={<Calendar size={20} />} label="Sesiones Totales" value={stats.sessions.total} accent="amber" />
        <SummaryCard icon={<Star size={20} />} label="Calificacion" value={avgRating > 0 ? avgRating.toFixed(1) : '-'} accent="amber" sub={totalRatings > 0 ? `${totalRatings} calif.` : 'Sin calif.'} />
        <SummaryCard icon={<CheckCircle size={20} />} label="Asistencia" value={`${attendanceRate}%`} accent="amber" sub={`${totalAttended} de ${totalAttendance}`} />
        <SummaryCard icon={<TrendingUp size={20} />} label="Realizadas" value={stats.sessions.realizadas} accent="amber" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Rating Overview */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-5">
          <h3 className="text-sm font-semibold text-slate-700 mb-4 flex items-center gap-2"><Star size={16} className="text-amber-500" /> Calificaciones Recibidas</h3>
          {totalRatings === 0 ? (
            <p className="text-sm text-slate-400 text-center py-4">Aun no tienes calificaciones</p>
          ) : (
            <div className="flex items-start gap-6">
              {/* Average */}
              <div className="text-center">
                <p className="text-4xl font-bold text-slate-800">{avgRating.toFixed(1)}</p>
                <div className="flex items-center justify-center gap-0.5 mt-1">
                  {[1,2,3,4,5].map(i => (
                    <Star key={i} size={14} className={i <= Math.round(avgRating) ? 'fill-amber-400 text-amber-400' : 'text-slate-200'} />
                  ))}
                </div>
                <p className="text-xs text-slate-500 mt-1">{totalRatings} calificaciones</p>
              </div>
              {/* Distribution */}
              <div className="flex-1 space-y-1.5">
                {starDistribution.map(s => (
                  <div key={s.stars} className="flex items-center gap-2">
                    <span className="text-xs text-slate-500 w-3">{s.stars}</span>
                    <Star size={10} className="fill-amber-400 text-amber-400" />
                    <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full bg-amber-400 rounded-full" style={{ width: `${(s.count / maxStarCount) * 100}%` }} />
                    </div>
                    <span className="text-xs text-slate-600 w-5 text-right">{s.count}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Attendance */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-5">
          <h3 className="text-sm font-semibold text-slate-700 mb-4 flex items-center gap-2"><Users size={16} className="text-amber-500" /> Asistencia de Estudiantes</h3>
          {totalAttendance === 0 ? (
            <p className="text-sm text-slate-400 text-center py-4">Sin datos de asistencia</p>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-around">
                <div className="text-center">
                  <div className="w-20 h-20 rounded-full bg-emerald-50 flex items-center justify-center">
                    <div>
                      <p className="text-xl font-bold text-emerald-700">{totalAttended}</p>
                      <p className="text-[10px] text-emerald-600">{attendanceRate}%</p>
                    </div>
                  </div>
                  <p className="text-xs text-slate-600 mt-2 flex items-center gap-1"><CheckCircle size={12} className="text-emerald-500" /> Asistieron</p>
                </div>
                <div className="text-center">
                  <div className="w-20 h-20 rounded-full bg-red-50 flex items-center justify-center">
                    <div>
                      <p className="text-xl font-bold text-red-700">{totalAbsent}</p>
                      <p className="text-[10px] text-red-600">{totalAttendance > 0 ? 100 - attendanceRate : 0}%</p>
                    </div>
                  </div>
                  <p className="text-xs text-slate-600 mt-2 flex items-center gap-1"><XCircle size={12} className="text-red-500" /> No asistieron</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* By Subject */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-5">
        <h3 className="text-sm font-semibold text-slate-700 mb-4">Sesiones por Materia</h3>
        {stats.bySubject.length === 0 ? (
          <p className="text-sm text-slate-400">Sin datos</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {stats.bySubject.map(s => (
              <div key={s.subject}>
                <div className="flex items-center justify-between text-sm mb-1">
                  <span className="text-slate-700 font-medium">{s.subject}</span>
                  <span className="text-slate-500">{s.total} sesiones</span>
                </div>
                <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-amber-400 rounded-full" style={{ width: `${(parseInt(s.total) / maxSessions) * 100}%` }} />
                </div>
                {s.avg_rating && (
                  <div className="flex items-center gap-1 mt-1 text-xs text-amber-600">
                    <Star size={10} className="fill-amber-400 text-amber-400" />
                    Promedio: {parseFloat(s.avg_rating).toFixed(1)}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Recent Ratings */}
      {stats.recentRatings.length > 0 && (
        <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-5">
          <h3 className="text-sm font-semibold text-slate-700 mb-4 flex items-center gap-2"><MessageSquare size={16} className="text-amber-500" /> Calificaciones Recientes</h3>
          <div className="space-y-3">
            {stats.recentRatings.map((r, i) => (
              <div key={i} className="flex items-start gap-3 p-3 bg-slate-50 rounded-lg">
                <div className="flex items-center gap-0.5 shrink-0">
                  {[1,2,3,4,5].map(s => (
                    <Star key={s} size={12} className={s <= r.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'} />
                  ))}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-slate-700 font-medium">{r.topic}</p>
                  <p className="text-xs text-slate-500">Por {r.student_name} - {r.proposed_date}</p>
                  {r.rating_comment && <p className="text-xs text-slate-600 mt-1 italic">"{r.rating_comment}"</p>}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Session Status */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-5">
        <h3 className="text-sm font-semibold text-slate-700 mb-4">Estado de Sesiones</h3>
        <div className="flex items-center gap-6 flex-wrap">
          <StatusCircle label="Pendientes" value={parseInt(stats.sessions.pendientes)} total={parseInt(stats.sessions.total) || 1} color="bg-amber-400" />
          <StatusCircle label="Aceptadas" value={parseInt(stats.sessions.aceptadas)} total={parseInt(stats.sessions.total) || 1} color="bg-sky-400" />
          <StatusCircle label="Realizadas" value={parseInt(stats.sessions.realizadas)} total={parseInt(stats.sessions.total) || 1} color="bg-emerald-400" />
          <StatusCircle label="Canceladas" value={parseInt(stats.sessions.canceladas)} total={parseInt(stats.sessions.total) || 1} color="bg-red-400" />
        </div>
      </div>
    </div>
  );
}

function SummaryCard({ icon, label, value, accent, sub }: { icon: ReactNode; label: string; value: string; accent: string; sub?: string }) {
  const colors: Record<string, string> = { amber: 'bg-amber-50 text-amber-600' };
  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-4 hover:shadow-md transition-shadow">
      <div className="flex items-center gap-2 mb-1">
        <div className={`p-1.5 rounded-lg ${colors[accent] || 'bg-slate-50 text-slate-600'}`}>{icon}</div>
        <span className="text-xs font-medium text-slate-500">{label}</span>
      </div>
      <p className="text-2xl font-bold text-slate-800">{value}</p>
      {sub && <p className="text-xs text-slate-400">{sub}</p>}
    </div>
  );
}

function StatusCircle({ label, value, total, color }: { label: string; value: number; total: number; color: string }) {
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

import { ReactNode } from 'react';
