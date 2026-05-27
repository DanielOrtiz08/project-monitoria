import { useState, useEffect } from 'react';
import { api } from '../../api';
import { Calendar, Plus, XCircle, Star, CheckCircle, XCircle as NoAttend } from 'lucide-react';

interface Assignment {
  id: number;
  subject: string;
  academic_period: string;
  monitor_id: number;
  monitor_name: string;
  monitor_email: string;
}

interface Session {
  id: number;
  monitor_name: string;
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
  student_attended: boolean;
  rating: number | null;
  rating_comment: string;
}

export default function EstudianteSessions() {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ assignment_id: 0, monitor_id: 0, topic: '', proposed_date: '', proposed_time: '10:00', modality: 'Presencial', location: '' });
  const [ratingSession, setRatingSession] = useState<number | null>(null);
  const [ratingValue, setRatingValue] = useState(5);
  const [ratingComment, setRatingComment] = useState('');
  const [attendedValue, setAttendedValue] = useState(true);

  const load = async () => {
    try {
      const [sess, assign] = await Promise.all([api.sessions.student(), api.assignments.available()]);
      setSessions(sess);
      setAssignments(assign);
    } catch {}
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.sessions.create(form);
      setShowForm(false);
      setForm({ assignment_id: 0, monitor_id: 0, topic: '', proposed_date: '', proposed_time: '10:00', modality: 'Presencial', location: '' });
      load();
    } catch (err: any) { alert(err.message); }
  };

  const handleCancel = async (id: number) => {
    const reason = prompt('Motivo de cancelacion:');
    if (!reason) return;
    try { await api.sessions.cancel(id, reason); load(); } catch (err: any) { alert(err.message); }
  };

  const handleRate = async (id: number) => {
    try {
      await api.sessions.rate(id, { rating: ratingValue, rating_comment: ratingComment, student_attended: attendedValue });
      setRatingSession(null);
      setRatingComment('');
      load();
    } catch (err: any) { alert(err.message); }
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
        {assignments.length > 0 && (
          <button onClick={() => setShowForm(true)} className="flex items-center gap-1 bg-sky-600 text-white px-3 py-1.5 rounded-lg text-sm font-medium hover:bg-sky-700 transition-colors">
            <Plus size={16} /> Solicitar Sesion
          </button>
        )}
      </div>

      {sessions.length === 0 ? (
        <div className="text-center py-12 text-slate-400">No tiene sesiones</div>
      ) : (
        <div className="space-y-3">
          {sessions.map(s => (
            <div key={s.id} className="bg-white rounded-xl shadow-sm border border-slate-100 p-4 hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <Calendar size={16} className="text-sky-600" />
                    <h3 className="font-semibold text-slate-800">{s.topic}</h3>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${statusBadge(s.status)}`}>{s.status}</span>
                  </div>
                  <p className="text-sm text-slate-500">Materia: {s.subject} | Monitor: {s.monitor_name}</p>
                  <p className="text-sm text-slate-500">Fecha: {s.proposed_date} | Hora: {s.proposed_time} | Modalidad: {s.modality}</p>
                  {s.location && <p className="text-sm text-slate-500">Lugar: {s.location}</p>}
                  {s.rejection_reason && <p className="text-sm text-red-600 mt-1">Rechazo: {s.rejection_reason}</p>}
                  {s.cancellation_reason && <p className="text-sm text-slate-500 mt-1">Cancelacion: {s.cancellation_reason}</p>}
                  {s.notes && <p className="text-sm text-slate-600 mt-1">Notas: {s.notes}</p>}
                  {/* Rating display */}
                  {s.status === 'Realizada' && (
                    <div className="mt-2 flex items-center gap-3">
                      <div className="flex items-center gap-1">
                        {s.student_attended ? (
                          <span className="flex items-center gap-1 text-xs text-emerald-600"><CheckCircle size={12} /> Asistio</span>
                        ) : (
                          <span className="flex items-center gap-1 text-xs text-red-500"><NoAttend size={12} /> No asistio</span>
                        )}
                      </div>
                      {s.rating ? (
                        <div className="flex items-center gap-1">
                          {[1,2,3,4,5].map(i => (
                            <Star key={i} size={12} className={i <= s.rating! ? 'fill-amber-400 text-amber-400' : 'text-slate-200'} />
                          ))}
                          {s.rating_comment && <span className="text-xs text-slate-500 ml-1 italic">"{s.rating_comment}"</span>}
                        </div>
                      ) : (
                        <button onClick={() => { setRatingSession(s.id); setRatingValue(5); setRatingComment(''); setAttendedValue(true); }} className="flex items-center gap-1 text-xs text-sky-600 hover:text-sky-800 transition-colors">
                          <Star size={12} /> Calificar sesion
                        </button>
                      )}
                    </div>
                  )}
                </div>
                {['Pendiente', 'Aceptada'].includes(s.status) && (
                  <button onClick={() => handleCancel(s.id)} className="p-2 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition-colors ml-4" title="Cancelar sesion">
                    <XCircle size={18} />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Request Session Form */}
      {showForm && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4" onClick={() => setShowForm(false)}>
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6" onClick={e => e.stopPropagation()}>
            <h3 className="text-lg font-semibold text-slate-800 mb-4">Solicitar Sesion de Monitoria</h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Monitor/Materia *</label>
                <select
                  value={`${form.assignment_id}-${form.monitor_id}`}
                  onChange={e => {
                    const [aId, mId] = e.target.value.split('-').map(Number);
                    setForm({ ...form, assignment_id: aId, monitor_id: mId });
                  }}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-sky-500"
                  required
                >
                  <option value="0-0">Seleccionar...</option>
                  {assignments.map(a => (
                    <option key={a.id} value={`${a.id}-${a.monitor_id}`}>{a.subject} - {a.monitor_name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Tema a tratar *</label>
                <input value={form.topic} onChange={e => setForm({ ...form, topic: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-sky-500" required />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Fecha propuesta *</label>
                  <input type="date" value={form.proposed_date} onChange={e => setForm({ ...form, proposed_date: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-sky-500" required />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Hora</label>
                  <input type="time" value={form.proposed_time} onChange={e => setForm({ ...form, proposed_time: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-sky-500" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Modalidad</label>
                  <select value={form.modality} onChange={e => setForm({ ...form, modality: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-sky-500">
                    <option value="Presencial">Presencial</option>
                    <option value="Virtual">Virtual</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Lugar/Link</label>
                  <input value={form.location} onChange={e => setForm({ ...form, location: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-sky-500" />
                </div>
              </div>
              <div className="flex gap-2 pt-2">
                <button type="submit" className="flex-1 bg-sky-600 text-white py-2 rounded-lg text-sm font-medium hover:bg-sky-700 transition-colors">Solicitar</button>
                <button type="button" onClick={() => setShowForm(false)} className="flex-1 bg-slate-200 text-slate-700 py-2 rounded-lg text-sm font-medium hover:bg-slate-300 transition-colors">Cancelar</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Rate Session Modal */}
      {ratingSession && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4" onClick={() => setRatingSession(null)}>
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6" onClick={e => e.stopPropagation()}>
            <h3 className="text-lg font-semibold text-slate-800 mb-4">Calificar Sesion</h3>

            {/* Attendance */}
            <div className="mb-4">
              <label className="block text-sm font-medium text-slate-700 mb-2">Asististe a la sesion?</label>
              <div className="flex gap-3">
                <button
                  onClick={() => setAttendedValue(true)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium border transition-colors ${attendedValue ? 'bg-emerald-50 border-emerald-300 text-emerald-700' : 'bg-white border-slate-200 text-slate-600'}`}
                >
                  <CheckCircle size={16} /> Si, asisti
                </button>
                <button
                  onClick={() => setAttendedValue(false)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium border transition-colors ${!attendedValue ? 'bg-red-50 border-red-300 text-red-700' : 'bg-white border-slate-200 text-slate-600'}`}
                >
                  <NoAttend size={16} /> No asisti
                </button>
              </div>
            </div>

            {/* Rating */}
            <div className="mb-4">
              <label className="block text-sm font-medium text-slate-700 mb-2">Calificacion</label>
              <div className="flex items-center gap-1">
                {[1,2,3,4,5].map(i => (
                  <button key={i} onClick={() => setRatingValue(i)} className="transition-transform hover:scale-110">
                    <Star size={28} className={i <= ratingValue ? 'fill-amber-400 text-amber-400' : 'text-slate-200'} />
                  </button>
                ))}
                <span className="text-sm text-slate-500 ml-2">{ratingValue}/5</span>
              </div>
            </div>

            {/* Comment */}
            <div className="mb-4">
              <label className="block text-sm font-medium text-slate-700 mb-1">Comentario (opcional)</label>
              <textarea value={ratingComment} onChange={e => setRatingComment(e.target.value)} placeholder="Que te parecio la sesion?" className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-sky-500" rows={3} />
            </div>

            <div className="flex gap-2">
              <button onClick={() => handleRate(ratingSession)} className="flex-1 bg-sky-600 text-white py-2 rounded-lg text-sm font-medium hover:bg-sky-700 transition-colors">Enviar Calificacion</button>
              <button onClick={() => setRatingSession(null)} className="flex-1 bg-slate-200 text-slate-700 py-2 rounded-lg text-sm font-medium hover:bg-slate-300 transition-colors">Cancelar</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
