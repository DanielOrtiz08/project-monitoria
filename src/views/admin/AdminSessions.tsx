import { useState, useEffect } from 'react';
import { api } from '../../api';
import { Calendar } from 'lucide-react';

interface Session {
  id: number;
  monitor_name: string;
  student_name: string;
  subject: string;
  topic: string;
  proposed_date: string;
  proposed_time: string;
  modality: string;
  location: string;
  status: string;
  notes: string;
  rejection_reason: string;
  cancellation_reason: string;
}

export default function AdminSessions() {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.sessions.all().then(setSessions).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const statusBadge = (s: string) => {
    const m: Record<string, string> = {
      Pendiente: 'bg-amber-100 text-amber-700',
      Aceptada: 'bg-sky-100 text-sky-700',
      Realizada: 'bg-emerald-100 text-emerald-700',
      Rechazada: 'bg-red-100 text-red-700',
      Cancelada: 'bg-slate-100 text-slate-600',
    };
    return m[s] || 'bg-slate-100 text-slate-600';
  };

  if (loading) return <div className="text-center py-12 text-slate-400">Cargando...</div>;

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold text-slate-800">Sesiones de Monitoria</h2>
      {sessions.length === 0 ? (
        <div className="text-center py-12 text-slate-400">No hay sesiones</div>
      ) : (
        <div className="space-y-3">
          {sessions.map(s => (
            <div key={s.id} className="bg-white rounded-xl shadow-sm border border-slate-100 p-4 hover:shadow-md transition-shadow">
              <div className="flex items-center gap-2 mb-1">
                <Calendar size={16} className="text-rose-600" />
                <h3 className="font-semibold text-slate-800">{s.topic}</h3>
                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${statusBadge(s.status)}`}>{s.status}</span>
              </div>
              <p className="text-sm text-slate-500">Materia: {s.subject} | Monitor: {s.monitor_name} | Estudiante: {s.student_name}</p>
              <p className="text-sm text-slate-500">Fecha: {s.proposed_date} | Hora: {s.proposed_time} | Modalidad: {s.modality}</p>
              {s.location && <p className="text-sm text-slate-500">Lugar: {s.location}</p>}
              {s.notes && <p className="text-sm text-slate-600 mt-1">Notas: {s.notes}</p>}
              {s.rejection_reason && <p className="text-sm text-red-600 mt-1">Rechazo: {s.rejection_reason}</p>}
              {s.cancellation_reason && <p className="text-sm text-slate-500 mt-1">Cancelacion: {s.cancellation_reason}</p>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
