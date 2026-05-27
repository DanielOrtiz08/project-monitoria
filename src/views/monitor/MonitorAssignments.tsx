import { useState, useEffect } from 'react';
import { api } from '../../api';
import { BookOpen } from 'lucide-react';

interface Assignment {
  id: number;
  subject: string;
  academic_period: string;
  docente_name: string;
  status: string;
  created_at: string;
}

export default function MonitorAssignments() {
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.assignments.monitor().then(setAssignments).catch(() => {}).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="text-center py-12 text-slate-400">Cargando...</div>;

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold text-slate-800">Mis Asignaciones</h2>
      {assignments.length === 0 ? (
        <div className="text-center py-12 text-slate-400">No tiene asignaciones de monitoria</div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {assignments.map(a => (
            <div key={a.id} className="bg-white rounded-xl shadow-sm border border-slate-100 p-4 hover:shadow-md transition-shadow">
              <div className="flex items-center gap-3 mb-2">
                <div className="p-2 bg-amber-50 text-amber-600 rounded-lg"><BookOpen size={20} /></div>
                <div>
                  <h3 className="font-semibold text-slate-800">{a.subject}</h3>
                  <p className="text-xs text-slate-500">Docente: {a.docente_name}</p>
                </div>
              </div>
              <p className="text-sm text-slate-600">Periodo: {a.academic_period}</p>
              <span className={`inline-block mt-2 text-xs px-2 py-0.5 rounded-full font-medium ${a.status === 'Activo' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>{a.status}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
