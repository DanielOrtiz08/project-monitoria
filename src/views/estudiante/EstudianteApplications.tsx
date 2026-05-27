import { useState, useEffect } from 'react';
import { api } from '../../api';
import { FileText } from 'lucide-react';

interface Application {
  id: number;
  plaza_id: number;
  subject: string;
  academic_period: string;
  requirements: string;
  documents: string;
  status: string;
  is_valid: boolean;
  validation_notes: string;
  observations: string;
  created_at: string;
}

export default function EstudianteApplications() {
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.applications.mine().then(setApplications).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const statusBadge = (s: string) => {
    const m: Record<string, string> = { 'En Evaluacion': 'bg-amber-100 text-amber-700', Aceptada: 'bg-emerald-100 text-emerald-700', Rechazada: 'bg-red-100 text-red-700' };
    return m[s] || 'bg-slate-100 text-slate-700';
  };

  if (loading) return <div className="text-center py-12 text-slate-400">Cargando...</div>;

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold text-slate-800">Mis Postulaciones</h2>
      {applications.length === 0 ? (
        <div className="text-center py-12 text-slate-400">No tiene postulaciones</div>
      ) : (
        <div className="space-y-3">
          {applications.map(a => (
            <div key={a.id} className="bg-white rounded-xl shadow-sm border border-slate-100 p-4 hover:shadow-md transition-shadow">
              <div className="flex items-center gap-2 mb-1">
                <FileText size={16} className="text-sky-600" />
                <h3 className="font-semibold text-slate-800">{a.subject}</h3>
                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${statusBadge(a.status)}`}>{a.status}</span>
                {!a.is_valid && <span className="text-xs px-2 py-0.5 rounded-full font-medium bg-red-100 text-red-700">No valida</span>}
              </div>
              <p className="text-sm text-slate-500">Periodo: {a.academic_period}</p>
              {a.documents && <p className="text-sm text-slate-500">Documentos: {a.documents}</p>}
              {a.validation_notes && <p className="text-sm text-amber-600 mt-1">Validacion: {a.validation_notes}</p>}
              {a.observations && <p className="text-sm text-slate-600 mt-1">Observaciones: {a.observations}</p>}
              <p className="text-xs text-slate-400 mt-2">Postulado: {new Date(a.created_at).toLocaleDateString('es')}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
