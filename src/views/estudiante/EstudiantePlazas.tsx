import { useState, useEffect, useRef } from 'react';
import { api } from '../../api';
import { BookOpen, Send, Upload, X, FileText } from 'lucide-react';

interface Plaza {
  id: number;
  subject: string;
  academic_period: string;
  docente_name: string;
  requirements: string;
  min_gpa: number;
  requires_passed_subject: boolean;
  slots: number;
  accepted_count: string;
  open_date: string;
  close_date: string;
  justification: string;
  already_monitor: boolean;
}

export default function EstudiantePlazas() {
  const [plazas, setPlazas] = useState<Plaza[]>([]);
  const [loading, setLoading] = useState(true);
  const [applying, setApplying] = useState<number | null>(null);
  const [docText, setDocText] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    api.plazas.active().then(setPlazas).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const handleApply = async () => {
    setUploading(true);
    try {
      await api.applications.createWithFiles(applying!, docText || 'Postulacion con documentos', files);
      setApplying(null);
      setDocText('');
      setFiles([]);
      api.plazas.active().then(setPlazas);
    } catch (err: any) { alert(err.message); }
    setUploading(false);
  };

  const addFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newFiles = Array.from(e.target.files);
      setFiles(prev => [...prev, ...newFiles].slice(0, 5));
    }
  };

  const removeFile = (idx: number) => {
    setFiles(prev => prev.filter((_, i) => i !== idx));
  };

  const statusBadge = (s: string) => {
    const m: Record<string, string> = { Abierta: 'bg-emerald-100 text-emerald-700' };
    return m[s] || 'bg-slate-100 text-slate-700';
  };

  if (loading) return <div className="text-center py-12 text-slate-400">Cargando...</div>;

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold text-slate-800">Plazas Disponibles</h2>
      {plazas.length === 0 ? (
        <div className="text-center py-12 text-slate-400">No hay plazas disponibles actualmente</div>
      ) : (
        <div className="space-y-3">
          {plazas.map(p => (
            <div key={p.id} className="bg-white rounded-xl shadow-sm border border-slate-100 p-4 hover:shadow-md transition-shadow">
              <div className="flex items-center gap-2 mb-1">
                <BookOpen size={16} className="text-sky-600" />
                <h3 className="font-semibold text-slate-800">{p.subject}</h3>
                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${statusBadge('Abierta')}`}>Abierta</span>
              </div>
              <p className="text-sm text-slate-500">Docente: {p.docente_name} | Periodo: {p.academic_period} | Plazas: {p.slots - parseInt(p.accepted_count)} disponibles</p>
              <p className="text-sm text-slate-500">Min GPA: {p.min_gpa} | Apertura: {p.open_date} | Cierre: {p.close_date}</p>
              {p.requirements && <p className="text-sm text-slate-600 mt-1">Requisitos: {p.requirements}</p>}
              {p.justification && <p className="text-sm text-slate-500 mt-1">Justificacion: {p.justification}</p>}
              <div className="mt-3 flex justify-end">
                {p.already_monitor ? (
                  <span className="text-sm font-medium text-amber-700 bg-amber-50 border border-amber-100 rounded-lg px-3 py-1.5">
                    Ya eres monitor activo
                  </span>
                ) : (
                  <button onClick={() => { setApplying(p.id); setDocText(''); setFiles([]); }} className="flex items-center gap-1 bg-sky-600 text-white px-3 py-1.5 rounded-lg text-sm font-medium hover:bg-sky-700 transition-colors">
                    <Send size={14} /> Postularme
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Apply Modal with File Upload */}
      {applying && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4" onClick={() => setApplying(null)}>
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <h3 className="text-lg font-semibold text-slate-800 mb-4">Postularse a la Plaza</h3>

            <div className="mb-4">
              <label className="block text-sm font-medium text-slate-700 mb-1">Descripcion de documentos</label>
              <textarea value={docText} onChange={e => setDocText(e.target.value)} placeholder="Ej: Certificado de notas, Hoja de vida..." className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-sky-500" rows={2} />
            </div>

            {/* File Upload */}
            <div className="mb-4">
              <label className="block text-sm font-medium text-slate-700 mb-2">Archivos adjuntos (maximo 5, 5MB cada uno)</label>
              <div
                onClick={() => fileRef.current?.click()}
                className="border-2 border-dashed border-slate-300 rounded-lg p-4 text-center cursor-pointer hover:border-sky-400 hover:bg-sky-50/30 transition-colors"
              >
                <Upload size={24} className="mx-auto text-slate-400 mb-1" />
                <p className="text-sm text-slate-500">Haz clic para seleccionar archivos</p>
                <p className="text-xs text-slate-400">PDF, imagenes, documentos</p>
              </div>
              <input ref={fileRef} type="file" multiple accept=".pdf,.doc,.docx,.jpg,.jpeg,.png" onChange={addFiles} className="hidden" />
            </div>

            {/* Selected Files */}
            {files.length > 0 && (
              <div className="mb-4 space-y-2">
                {files.map((f, i) => (
                  <div key={i} className="flex items-center gap-2 bg-slate-50 rounded-lg px-3 py-2">
                    <FileText size={14} className="text-sky-600 shrink-0" />
                    <span className="text-sm text-slate-700 flex-1 truncate">{f.name}</span>
                    <span className="text-xs text-slate-400 shrink-0">{(f.size / 1024).toFixed(0)}KB</span>
                    <button onClick={() => removeFile(i)} className="p-1 text-slate-400 hover:text-red-500 transition-colors">
                      <X size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="flex gap-2">
              <button onClick={handleApply} disabled={uploading} className="flex-1 bg-sky-600 text-white py-2 rounded-lg text-sm font-medium hover:bg-sky-700 transition-colors disabled:opacity-50">
                {uploading ? 'Enviando...' : 'Confirmar Postulacion'}
              </button>
              <button onClick={() => { setApplying(null); setFiles([]); }} className="flex-1 bg-slate-200 text-slate-700 py-2 rounded-lg text-sm font-medium hover:bg-slate-300 transition-colors">Cancelar</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
