import { useState, useEffect } from 'react';
import { api } from '../../api';
import { Award } from 'lucide-react';

interface Assignment {
  id: number;
  student_id: number;
  monitor_name: string;
  monitor_email: string;
  monitor_code: string;
  subject: string;
  academic_period: string;
  status: string;
  created_at: string;
}

export default function DocenteMonitors() {
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.assignments.docente().then(setAssignments).catch(() => {}).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="text-center py-12 text-slate-400">Cargando...</div>;

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold text-slate-800">Mis Monitores</h2>
      {assignments.length === 0 ? (
        <div className="text-center py-12 text-slate-400">No tiene monitores asignados</div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {assignments.map(a => (
            <div key={a.id} className="bg-white rounded-xl shadow-sm border border-slate-100 p-4 hover:shadow-md transition-shadow">
              <div className="flex items-center gap-3 mb-2">
                <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg"><Award size={20} /></div>
                <div>
                  <h3 className="font-semibold text-slate-800">{a.monitor_name}</h3>
                  <p className="text-xs text-slate-500">{a.monitor_email} | Codigo: {a.monitor_code}</p>
                </div>
              </div>
              <p className="text-sm text-slate-600">Materia: {a.subject} | Periodo: {a.academic_period}</p>
              <span className={`inline-block mt-2 text-xs px-2 py-0.5 rounded-full font-medium ${a.status === 'Activo' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>{a.status}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
