import { useState, useEffect } from 'react';
import { api } from '../../api';
import { Plus, Edit3 } from 'lucide-react';

interface Request {
  id: number;
  subject: string;
  academic_period: string;
  slots: number;
  justification: string;
  requirements: string;
  min_gpa: number;
  requires_passed_subject: boolean;
  status: string;
  rejection_reason: string;
  observations: string;
  created_at: string;
}

export default function DocenteRequests() {
  const [requests, setRequests] = useState<Request[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editReq, setEditReq] = useState<Request | null>(null);
  const [form, setForm] = useState({ subject: '', academic_period: '2025-2', slots: 1, justification: '', requirements: '', min_gpa: 3.50, requires_passed_subject: true });

  const load = async () => {
    try { setRequests(await api.requests.mine()); } catch {}
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editReq) {
        await api.requests.update(editReq.id, form);
      } else {
        await api.requests.create(form);
      }
      setShowForm(false);
      setEditReq(null);
      setForm({ subject: '', academic_period: '2025-2', slots: 1, justification: '', requirements: '', min_gpa: 3.50, requires_passed_subject: true });
      load();
    } catch (err: any) { alert(err.message); }
  };

  const startEdit = (r: Request) => {
    setEditReq(r);
    setForm({ subject: r.subject, academic_period: r.academic_period, slots: r.slots, justification: r.justification, requirements: r.requirements, min_gpa: r.min_gpa, requires_passed_subject: r.requires_passed_subject });
    setShowForm(true);
  };

  const statusBadge = (s: string) => {
    const m: Record<string, string> = { Pendiente: 'bg-amber-100 text-amber-700', Aprobada: 'bg-emerald-100 text-emerald-700', Rechazada: 'bg-red-100 text-red-700' };
    return m[s] || 'bg-slate-100 text-slate-700';
  };

  if (loading) return <div className="text-center py-12 text-slate-400">Cargando...</div>;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-slate-800">Mis Solicitudes</h2>
        <button onClick={() => { setEditReq(null); setForm({ subject: '', academic_period: '2025-2', slots: 1, justification: '', requirements: '', min_gpa: 3.50, requires_passed_subject: true }); setShowForm(true); }} className="flex items-center gap-1 bg-emerald-600 text-white px-3 py-1.5 rounded-lg text-sm font-medium hover:bg-emerald-700 transition-colors">
          <Plus size={16} /> Nueva Solicitud
        </button>
      </div>

      {requests.length === 0 && !showForm ? (
        <div className="text-center py-12 text-slate-400">No tiene solicitudes. Cree una nueva.</div>
      ) : (
        <div className="space-y-3">
          {requests.map(r => (
            <div key={r.id} className="bg-white rounded-xl shadow-sm border border-slate-100 p-4 hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-semibold text-slate-800">{r.subject}</h3>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${statusBadge(r.status)}`}>{r.status}</span>
                  </div>
                  <p className="text-sm text-slate-500">Periodo: {r.academic_period} | Plazas: {r.slots} | Min GPA: {r.min_gpa}</p>
                  <p className="text-sm text-slate-600 mt-1">{r.justification}</p>
                  {r.observations && <p className="text-sm text-sky-600 mt-1">Observaciones: {r.observations}</p>}
                  {r.rejection_reason && <p className="text-sm text-red-600 mt-1">Motivo rechazo: {r.rejection_reason}</p>}
                </div>
                {r.status === 'Pendiente' && (
                  <button onClick={() => startEdit(r)} className="p-2 bg-emerald-50 text-emerald-600 rounded-lg hover:bg-emerald-100 transition-colors" title="Editar">
                    <Edit3 size={18} />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create/Edit Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4" onClick={() => setShowForm(false)}>
          <div className="bg-white rounded-xl shadow-xl max-w-lg w-full p-6 max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <h3 className="text-lg font-semibold text-slate-800 mb-4">{editReq ? 'Editar Solicitud' : 'Nueva Solicitud de Plaza'}</h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Asignatura *</label>
                <input value={form.subject} onChange={e => setForm({ ...form, subject: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500" required />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Periodo Academico *</label>
                  <input value={form.academic_period} onChange={e => setForm({ ...form, academic_period: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500" required />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Numero de plazas *</label>
                  <input type="number" min={1} value={form.slots} onChange={e => setForm({ ...form, slots: parseInt(e.target.value) })} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500" required />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Justificacion academica *</label>
                <textarea value={form.justification} onChange={e => setForm({ ...form, justification: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500" rows={3} required />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Requisitos</label>
                <textarea value={form.requirements} onChange={e => setForm({ ...form, requirements: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500" rows={2} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Promedio minimo</label>
                  <input type="number" step={0.01} min={0} max={5} value={form.min_gpa} onChange={e => setForm({ ...form, min_gpa: parseFloat(e.target.value) })} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500" />
                </div>
                <div className="flex items-end gap-2">
                  <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                    <input type="checkbox" checked={form.requires_passed_subject} onChange={e => setForm({ ...form, requires_passed_subject: e.target.checked })} className="rounded" />
                    Requiere haber aprobado la materia
                  </label>
                </div>
              </div>
              <div className="flex gap-2 pt-2">
                <button type="submit" className="flex-1 bg-emerald-600 text-white py-2 rounded-lg text-sm font-medium hover:bg-emerald-700 transition-colors">{editReq ? 'Guardar Cambios' : 'Crear Solicitud'}</button>
                <button type="button" onClick={() => { setShowForm(false); setEditReq(null); }} className="flex-1 bg-slate-200 text-slate-700 py-2 rounded-lg text-sm font-medium hover:bg-slate-300 transition-colors">Cancelar</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
