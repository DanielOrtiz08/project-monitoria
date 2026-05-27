import { useState, useEffect } from 'react';
import { api } from '../../api';
import { History, Calendar } from 'lucide-react';

interface Session {
  id: number;
  student_name: string;
  subject: string;
  topic: string;
  proposed_date: string;
  proposed_time: string;
  modality: string;
  location: string;
  notes: string;
  created_at: string;
}

export default function MonitorHistory() {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.sessions.history().then(setSessions).catch(() => {}).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="text-center py-12 text-slate-400">Cargando...</div>;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <History size={20} className="text-amber-600" />
        <h2 className="text-xl font-bold text-slate-800">Historial de Sesiones</h2>
      </div>
      {sessions.length === 0 ? (
        <div className="text-center py-12 text-slate-400">No hay sesiones realizadas</div>
      ) : (
        <div className="space-y-3">
          {sessions.map(s => (
            <div key={s.id} className="bg-white rounded-xl shadow-sm border border-slate-100 p-4 hover:shadow-md transition-shadow">
              <div className="flex items-center gap-2 mb-1">
                <Calendar size={16} className="text-emerald-600" />
                <h3 className="font-semibold text-slate-800">{s.topic}</h3>
                <span className="text-xs bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full font-medium">Realizada</span>
              </div>
              <p className="text-sm text-slate-500">Materia: {s.subject} | Estudiante: {s.student_name}</p>
              <p className="text-sm text-slate-500">Fecha: {s.proposed_date} | Hora: {s.proposed_time} | Modalidad: {s.modality}</p>
              {s.location && <p className="text-sm text-slate-500">Lugar: {s.location}</p>}
              {s.notes && <p className="text-sm text-slate-600 mt-1">Notas: {s.notes}</p>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
