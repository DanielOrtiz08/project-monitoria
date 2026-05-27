import { useState, useEffect } from 'react';
import { api } from '../../api';

interface AuditEntry {
  id: number;
  user_name: string;
  user_email: string;
  user_role: string;
  action: string;
  entity_type: string;
  entity_id: number;
  details: string;
  created_at: string;
}

export default function AdminAudit() {
  const [entries, setEntries] = useState<AuditEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('');

  useEffect(() => {
    const params = filter ? `entity_type=${filter}` : '';
    api.audit.list(params).then(setEntries).catch(() => {}).finally(() => setLoading(false));
  }, [filter]);

  const actionColor = (action: string) => {
    if (action.includes('CREAR') || action.includes('APROBAR') || action.includes('ACEPTAR')) return 'text-emerald-600 bg-emerald-50';
    if (action.includes('RECHAZAR') || action.includes('CANCELAR')) return 'text-red-600 bg-red-50';
    if (action.includes('LOGIN')) return 'text-sky-600 bg-sky-50';
    return 'text-amber-600 bg-amber-50';
  };

  if (loading) return <div className="text-center py-12 text-slate-400">Cargando...</div>;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-slate-800">Bitacora de Auditoria</h2>
        <select value={filter} onChange={e => setFilter(e.target.value)} className="px-3 py-1.5 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-rose-500">
          <option value="">Todas</option>
          <option value="users">Usuarios</option>
          <option value="monitoria_requests">Solicitudes</option>
          <option value="applications">Postulaciones</option>
          <option value="sessions">Sesiones</option>
        </select>
      </div>

      {entries.length === 0 ? (
        <div className="text-center py-12 text-slate-400">No hay registros</div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 text-left font-medium text-slate-600">Fecha</th>
                <th className="px-4 py-3 text-left font-medium text-slate-600">Usuario</th>
                <th className="px-4 py-3 text-left font-medium text-slate-600">Accion</th>
                <th className="px-4 py-3 text-left font-medium text-slate-600">Entidad</th>
                <th className="px-4 py-3 text-left font-medium text-slate-600">Detalles</th>
              </tr>
            </thead>
            <tbody>
              {entries.map(e => (
                <tr key={e.id} className="border-b border-slate-50 hover:bg-slate-50 transition-colors">
                  <td className="px-4 py-3 text-slate-500 text-xs">{new Date(e.created_at).toLocaleString('es')}</td>
                  <td className="px-4 py-3 text-slate-700">{e.user_name} <span className="text-xs text-slate-400">({e.user_role})</span></td>
                  <td className="px-4 py-3"><span className={`px-2 py-0.5 rounded-full text-xs font-medium ${actionColor(e.action)}`}>{e.action}</span></td>
                  <td className="px-4 py-3 text-slate-600">{e.entity_type} #{e.entity_id}</td>
                  <td className="px-4 py-3 text-slate-500 text-xs">{e.details}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
