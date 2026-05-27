import { useState, useEffect } from 'react';
import { api } from '../../api';
import { CheckCircle, XCircle, FileText, Download } from 'lucide-react';

interface AppFile {
  id: number;
  filename: string;
  mimetype: string;
  size: number;
}

interface Application {
  id: number;
  plaza_id: number;
  student_id: number;
  student_name: string;
  student_email: string;
  student_code: string;
  student_gpa: number;
  student_phone: string;
  documents: string;
  status: string;
  is_valid: boolean;
  validation_notes: string;
  observations: string;
  created_at: string;
  file_count: string;
}

interface Plaza {
  id: number;
  subject: string;
  academic_period: string;
  status: string;
}

export default function DocenteApplicants() {
  const [plazas, setPlazas] = useState<Plaza[]>([]);
  const [selectedPlaza, setSelectedPlaza] = useState<number | null>(null);
  const [applications, setApplications] = useState<Application[]>([]);
  const [appFiles, setAppFiles] = useState<Record<number, AppFile[]>>({});
  const [showFilesFor, setShowFilesFor] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.plazas.mine().then(data => {
      setPlazas(data);
      if (data.length > 0) setSelectedPlaza(data[0].id);
    }).catch(() => {}).finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (selectedPlaza) {
      api.applications.byPlaza(selectedPlaza).then(setApplications).catch(() => {});
    }
  }, [selectedPlaza]);

  const loadFiles = async (appId: number) => {
    if (appFiles[appId]) { setShowFilesFor(showFilesFor === appId ? null : appId); return; }
    try {
      const files = await api.applications.getFiles(appId);
      setAppFiles(prev => ({ ...prev, [appId]: files }));
      setShowFilesFor(appId);
    } catch {}
  };

  const handleSelect = async (id: number) => {
    if (!confirm('Seleccionar este estudiante como monitor? Las demas postulaciones seran rechazadas.')) return;
    try {
      await api.applications.select(id);
      if (selectedPlaza) api.applications.byPlaza(selectedPlaza).then(setApplications);
    } catch (err: any) { alert(err.message); }
  };

  const handleReject = async (id: number) => {
    const obs = prompt('Observaciones para el rechazo (opcional):');
    try {
      await api.applications.reject(id, obs || undefined);
      if (selectedPlaza) api.applications.byPlaza(selectedPlaza).then(setApplications);
    } catch (err: any) { alert(err.message); }
  };

  const statusBadge = (s: string) => {
    const m: Record<string, string> = { 'En Evaluacion': 'bg-amber-100 text-amber-700', Aceptada: 'bg-emerald-100 text-emerald-700', Rechazada: 'bg-red-100 text-red-700' };
    return m[s] || 'bg-slate-100 text-slate-700';
  };

  if (loading) return <div className="text-center py-12 text-slate-400">Cargando...</div>;

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold text-slate-800">Postulantes</h2>

      {plazas.length === 0 ? (
        <div className="text-center py-12 text-slate-400">No tiene plazas publicadas</div>
      ) : (
        <>
          <div className="flex gap-2 flex-wrap">
            {plazas.map(p => (
              <button
                key={p.id}
                onClick={() => setSelectedPlaza(p.id)}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                  selectedPlaza === p.id ? 'bg-emerald-600 text-white' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                }`}
              >
                {p.subject} ({p.academic_period})
              </button>
            ))}
          </div>

          {applications.length === 0 ? (
            <div className="text-center py-12 text-slate-400">No hay postulantes para esta plaza</div>
          ) : (
            <div className="space-y-3">
              {applications.map(a => (
                <div key={a.id} className="bg-white rounded-xl shadow-sm border border-slate-100 p-4 hover:shadow-md transition-shadow">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-semibold text-slate-800">{a.student_name}</h3>
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${statusBadge(a.status)}`}>{a.status}</span>
                        {!a.is_valid && <span className="text-xs px-2 py-0.5 rounded-full font-medium bg-red-100 text-red-700">No valida</span>}
                      </div>
                      <p className="text-sm text-slate-500">Codigo: {a.student_code} | Email: {a.student_email} | GPA: {a.student_gpa} | Tel: {a.student_phone}</p>
                      {a.documents && <p className="text-sm text-slate-500 mt-1">Documentos: {a.documents}</p>}
                      {parseInt(a.file_count) > 0 && (
                        <button onClick={() => loadFiles(a.id)} className="flex items-center gap-1 mt-1 text-xs text-emerald-600 hover:text-emerald-800 transition-colors">
                          <FileText size={12} /> {a.file_count} archivo(s) adjunto(s) - {showFilesFor === a.id ? 'Ocultar' : 'Ver'}
                        </button>
                      )}
                      {showFilesFor === a.id && appFiles[a.id] && (
                        <div className="mt-2 space-y-1 pl-3 border-l-2 border-emerald-200">
                          {appFiles[a.id].map(f => (
                            <div key={f.id} className="flex items-center gap-2 text-sm">
                              <FileText size={12} className="text-slate-400" />
                              <span className="text-slate-700">{f.filename}</span>
                              <span className="text-slate-400 text-xs">({(f.size / 1024).toFixed(0)}KB)</span>
                              <a href={api.applications.fileUrl(a.id, f.id)} target="_blank" className="flex items-center gap-1 text-sky-600 hover:text-sky-800 text-xs">
                                <Download size={10} /> Descargar
                              </a>
                            </div>
                          ))}
                        </div>
                      )}
                      {a.validation_notes && <p className="text-sm text-amber-600 mt-1">Notas validacion: {a.validation_notes}</p>}
                      {a.observations && <p className="text-sm text-slate-500 mt-1">Observaciones: {a.observations}</p>}
                    </div>
                    {a.status === 'En Evaluacion' && (
                      <div className="flex gap-2 ml-4">
                        <button onClick={() => handleSelect(a.id)} className="p-2 bg-emerald-50 text-emerald-600 rounded-lg hover:bg-emerald-100 transition-colors" title="Seleccionar como monitor">
                          <CheckCircle size={18} />
                        </button>
                        <button onClick={() => handleReject(a.id)} className="p-2 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition-colors" title="Rechazar">
                          <XCircle size={18} />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
