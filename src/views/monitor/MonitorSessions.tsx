import { useState, useEffect } from 'react';
import { api } from '../../api';
import { CheckCircle, XCircle, CheckSquare, Calendar } from 'lucide-react';

interface Session {
  id: number;
  student_name: string;
  student_email: string;
  subject: string;
  topic: string;
  proposed_date: string;
  proposed_time: string;
  modality: string;
  location: string;
  status: string;
  rejection_reason: string;
  cancellation_reason: string;
  notes: string;
}

export default function MonitorSessions() {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('');

  const load = async () => {
    try { setSessions(await api.sessions.monitor(filter || undefined)); } catch {}
    setLoading(false);
  };

  useEffect(() => { load(); }, [filter]);

  const handleAccept = async (id: number) => {
    try { await api.sessions.accept(id); load(); } catch (err: any) { alert(err.message); }
  };

  const handleReject = async (id: number) => {
    const reason = prompt('Motivo del rechazo:');
    if (!reason) return;
    try { await api.sessions.reject(id, reason); load(); } catch (err: any) { alert(err.message); }
  };

  const handleComplete = async (id: number) => {
    const notes = prompt('Notas de la sesion (opcional):');
    try { await api.sessions.complete(id, notes || undefined); load(); } catch (err: any) { alert(err.message); }
  };

  const handleCancel = async (id: number) => {
    const reason = prompt('Motivo de cancelacion:');
    if (!reason) return;
    try { await api.sessions.cancel(id, reason); load(); } catch (err: any) { alert(err.message); }
  };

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
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-slate-800">Sesiones de Monitoria</h2>
        <select value={filter} onChange={e => setFilter(e.target.value)} className="px-3 py-1.5 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-amber-500">
          <option value="">Todas</option>
          <option value="Pendiente">Pendientes</option>
          <option value="Aceptada">Aceptadas</option>
          <option value="Realizada">Realizadas</option>
        </select>
      </div>

      {sessions.length === 0 ? (
        <div className="text-center py-12 text-slate-400">No hay sesiones</div>
      ) : (
        <div className="space-y-3">
          {sessions.map(s => (
            <div key={s.id} className="bg-white rounded-xl shadow-sm border border-slate-100 p-4 hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <Calendar size={16} className="text-amber-600" />
                    <h3 className="font-semibold text-slate-800">{s.topic}</h3>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${statusBadge(s.status)}`}>{s.status}</span>
                  </div>
                  <p className="text-sm text-slate-500">Materia: {s.subject} | Estudiante: {s.student_name}</p>
                  <p className="text-sm text-slate-500">Fecha: {s.proposed_date} | Hora: {s.proposed_time} | Modalidad: {s.modality}</p>
                  {s.location && <p className="text-sm text-slate-500">Lugar: {s.location}</p>}
                  {s.rejection_reason && <p className="text-sm text-red-600 mt-1">Rechazo: {s.rejection_reason}</p>}
                  {s.cancellation_reason && <p className="text-sm text-slate-500 mt-1">Cancelacion: {s.cancellation_reason}</p>}
                  {s.notes && <p className="text-sm text-slate-600 mt-1">Notas: {s.notes}</p>}
                </div>
                <div className="flex gap-2 ml-4">
                  {s.status === 'Pendiente' && (
                    <>
                      <button onClick={() => handleAccept(s.id)} className="p-2 bg-emerald-50 text-emerald-600 rounded-lg hover:bg-emerald-100 transition-colors" title="Aceptar">
                        <CheckCircle size={18} />
                      </button>
                      <button onClick={() => handleReject(s.id)} className="p-2 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition-colors" title="Rechazar">
                        <XCircle size={18} />
                      </button>
                    </>
                  )}
                  {s.status === 'Aceptada' && (
                    <>
                      <button onClick={() => handleComplete(s.id)} className="p-2 bg-emerald-50 text-emerald-600 rounded-lg hover:bg-emerald-100 transition-colors" title="Marcar como realizada">
                        <CheckSquare size={18} />
                      </button>
                      <button onClick={() => handleCancel(s.id)} className="p-2 bg-slate-50 text-slate-600 rounded-lg hover:bg-slate-100 transition-colors" title="Cancelar">
                        <XCircle size={18} />
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
