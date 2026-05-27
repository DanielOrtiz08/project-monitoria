import { useState, useEffect, ReactNode } from 'react';
import { api } from '../../api';
import { CheckCircle, XCircle } from 'lucide-react';

interface Request {
  id: number;
  docente_id: number;
  docente_name: string;
  docente_email: string;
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
  updated_at: string;
}

export default function AdminRequests() {
  const [requests, setRequests] = useState<Request[]>([]);
  const [filter, setFilter] = useState('');
  const [selected, setSelected] = useState<Request | null>(null);
  const [modalMode, setModalMode] = useState<'approve' | 'reject' | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [observations, setObservations] = useState('');
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      const data = await api.requests.list(filter || undefined);
      setRequests(data);
    } catch {}
    setLoading(false);
  };

  useEffect(() => { load(); }, [filter]);

  const handleApprove = async (id: number) => {
    try {
      await api.requests.approve(id, observations);
      setSelected(null);
      setModalMode(null);
      setObservations('');
      load();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleReject = async (id: number) => {
    if (!rejectReason) return alert('Debe ingresar un motivo de rechazo');
    try {
      await api.requests.reject(id, rejectReason);
      setSelected(null);
      setModalMode(null);
      setRejectReason('');
      load();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const statusBadge = (status: string) => {
    const s: Record<string, string> = {
      Pendiente: 'bg-amber-100 text-amber-700',
      Aprobada: 'bg-emerald-100 text-emerald-700',
      Rechazada: 'bg-red-100 text-red-700',
    };
    return s[status] || 'bg-slate-100 text-slate-700';
  };

  if (loading) return <div className="text-center py-12 text-slate-400">Cargando...</div>;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-slate-800">Solicitudes de Plaza</h2>
        <select value={filter} onChange={e => setFilter(e.target.value)} className="px-3 py-1.5 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-rose-500">
          <option value="">Todas</option>
          <option value="Pendiente">Pendientes</option>
          <option value="Aprobada">Aprobadas</option>
          <option value="Rechazada">Rechazadas</option>
        </select>
      </div>

      {requests.length === 0 ? (
        <div className="text-center py-12 text-slate-400">No hay solicitudes</div>
      ) : (
        <div className="space-y-3">
          {requests.map(r => (
            <div key={r.id} className="bg-white rounded-xl shadow-sm border border-slate-100 p-4 hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-semibold text-slate-800">{r.subject}</h3>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${statusBadge(r.status)}`}>{r.status}</span>
                  </div>
                  <p className="text-sm text-slate-500">Docente: {r.docente_name} ({r.docente_email})</p>
                  <p className="text-sm text-slate-500">Periodo: {r.academic_period} | Plazas: {r.slots} | Min GPA: {r.min_gpa}</p>
                  <p className="text-sm text-slate-600 mt-1">{r.justification}</p>
                  {r.rejection_reason && <p className="text-sm text-red-600 mt-1">Motivo rechazo: {r.rejection_reason}</p>}
                </div>
                <div className="flex gap-2 ml-4">
                  {r.status === 'Pendiente' && (
                    <>
                      <button onClick={() => { setSelected(r); setModalMode('approve'); setObservations(''); }} className="p-2 bg-emerald-50 text-emerald-600 rounded-lg hover:bg-emerald-100 transition-colors" title="Aprobar">
                        <CheckCircle size={18} />
                      </button>
                      <button onClick={() => { setSelected(r); setModalMode('reject'); setRejectReason(''); }} className="p-2 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition-colors" title="Rechazar">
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

      {/* Approve Modal */}
      {selected && modalMode === 'approve' && (
        <Modal onClose={() => { setSelected(null); setModalMode(null); }} title="Aprobar Solicitud">
          <p className="text-sm text-slate-600 mb-3">Aprobar solicitud de <strong>{selected.subject}</strong> de {selected.docente_name}?</p>
          <textarea
            value={observations}
            onChange={e => setObservations(e.target.value)}
            placeholder="Observaciones (opcional)"
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm mb-4 focus:ring-2 focus:ring-emerald-500"
            rows={3}
          />
          <div className="flex gap-2">
            <button onClick={() => handleApprove(selected.id)} className="flex-1 bg-emerald-600 text-white py-2 rounded-lg text-sm font-medium hover:bg-emerald-700 transition-colors">Aprobar</button>
            <button onClick={() => { setSelected(null); setModalMode(null); }} className="flex-1 bg-slate-200 text-slate-700 py-2 rounded-lg text-sm font-medium hover:bg-slate-300 transition-colors">Cancelar</button>
          </div>
        </Modal>
      )}

      {/* Reject Modal */}
      {selected && modalMode === 'reject' && (
        <Modal onClose={() => { setSelected(null); setModalMode(null); }} title="Rechazar Solicitud">
          <p className="text-sm text-slate-600 mb-3">Rechazar solicitud de <strong>{selected.subject}</strong>?</p>
          <textarea
            value={rejectReason}
            onChange={e => setRejectReason(e.target.value)}
            placeholder="Motivo del rechazo (requerido)"
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm mb-4 focus:ring-2 focus:ring-red-500"
            rows={3}
          />
          <div className="flex gap-2">
            <button onClick={() => handleReject(selected.id)} disabled={!rejectReason} className="flex-1 bg-red-600 text-white py-2 rounded-lg text-sm font-medium hover:bg-red-700 transition-colors disabled:opacity-50">Rechazar</button>
            <button onClick={() => { setSelected(null); setModalMode(null); }} className="flex-1 bg-slate-200 text-slate-700 py-2 rounded-lg text-sm font-medium hover:bg-slate-300 transition-colors">Cancelar</button>
          </div>
        </Modal>
      )}
    </div>
  );
}

function Modal({ children, onClose, title }: { children: ReactNode; onClose: () => void; title: string }) {
  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6" onClick={e => e.stopPropagation()}>
        <h3 className="text-lg font-semibold text-slate-800 mb-4">{title}</h3>
        {children}
      </div>
    </div>
  );
}

