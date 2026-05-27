import { useState, useEffect } from 'react';
import { api } from '../../api';
import { Lock, BookOpen } from 'lucide-react';

interface Plaza {
  id: number;
  request_id: number;
  subject: string;
  academic_period: string;
  docente_name: string;
  requirements: string;
  min_gpa: number;
  requires_passed_subject: boolean;
  slots: number;
  status: string;
  open_date: string;
  close_date: string;
  created_at: string;
}

export default function AdminPlazas() {
  const [plazas, setPlazas] = useState<Plaza[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try { setPlazas(await api.plazas.all()); } catch {}
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const handleClose = async (id: number) => {
    if (!confirm('Cerrar esta plaza?')) return;
    try {
      await api.plazas.close(id);
      load();
    } catch (err: any) { alert(err.message); }
  };

  const statusBadge = (s: string) => {
    const m: Record<string, string> = { Abierta: 'bg-emerald-100 text-emerald-700', Cerrada: 'bg-slate-100 text-slate-600', Cancelada: 'bg-red-100 text-red-700' };
    return m[s] || 'bg-slate-100 text-slate-600';
  };

  if (loading) return <div className="text-center py-12 text-slate-400">Cargando...</div>;

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold text-slate-800">Plazas de Monitoria</h2>
      {plazas.length === 0 ? (
        <div className="text-center py-12 text-slate-400">No hay plazas</div>
      ) : (
        <div className="space-y-3">
          {plazas.map(p => (
            <div key={p.id} className="bg-white rounded-xl shadow-sm border border-slate-100 p-4 hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <BookOpen size={16} className="text-rose-600" />
                    <h3 className="font-semibold text-slate-800">{p.subject}</h3>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${statusBadge(p.status)}`}>{p.status}</span>
                  </div>
                  <p className="text-sm text-slate-500">Docente: {p.docente_name} | Periodo: {p.academic_period} | Plazas: {p.slots}</p>
                  <p className="text-sm text-slate-500">Min GPA: {p.min_gpa} | Apertura: {p.open_date} | Cierre: {p.close_date}</p>
                  {p.requirements && <p className="text-sm text-slate-600 mt-1">Requisitos: {p.requirements}</p>}
                </div>
                {p.status === 'Abierta' && (
                  <button onClick={() => handleClose(p.id)} className="p-2 bg-slate-50 text-slate-600 rounded-lg hover:bg-slate-100 transition-colors" title="Cerrar plaza">
                    <Lock size={18} />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
