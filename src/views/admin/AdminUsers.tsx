import { useState, useEffect, ReactNode } from 'react';
import { api } from '../../api';
import { UserCheck, GraduationCap, Award } from 'lucide-react';

interface User {
  id: number;
  name: string;
  email: string;
  role: string;
  student_id: string | null;
  gpa: number | null;
  phone: string;
  created_at: string;
}

export default function AdminUsers() {
  const [users, setUsers] = useState<User[]>([]);
  const [filter, setFilter] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.users.list(filter || undefined).then(setUsers).catch(() => {}).finally(() => setLoading(false));
  }, [filter]);

  const roleIcon: Record<string, ReactNode> = {
    admin: <UserCheck size={16} />,
    docente: <Award size={16} />,
    estudiante: <GraduationCap size={16} />,
    monitor: <Award size={16} />,
  };

  const roleColor: Record<string, string> = {
    admin: 'bg-rose-50 text-rose-600',
    docente: 'bg-emerald-50 text-emerald-600',
    estudiante: 'bg-sky-50 text-sky-600',
    monitor: 'bg-amber-50 text-amber-600',
  };

  if (loading) return <div className="text-center py-12 text-slate-400">Cargando...</div>;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-slate-800">Gestion de Usuarios</h2>
        <select value={filter} onChange={e => setFilter(e.target.value)} className="px-3 py-1.5 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-rose-500">
          <option value="">Todos</option>
          <option value="admin">Administradores</option>
          <option value="docente">Docentes</option>
          <option value="estudiante">Estudiantes</option>
          <option value="monitor">Monitores</option>
        </select>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr>
              <th className="px-4 py-3 text-left font-medium text-slate-600">Nombre</th>
              <th className="px-4 py-3 text-left font-medium text-slate-600">Email</th>
              <th className="px-4 py-3 text-left font-medium text-slate-600">Rol</th>
              <th className="px-4 py-3 text-left font-medium text-slate-600">Codigo</th>
              <th className="px-4 py-3 text-left font-medium text-slate-600">GPA</th>
              <th className="px-4 py-3 text-left font-medium text-slate-600">Telefono</th>
            </tr>
          </thead>
          <tbody>
            {users.map(u => (
              <tr key={u.id} className="border-b border-slate-50 hover:bg-slate-50 transition-colors">
                <td className="px-4 py-3 font-medium text-slate-800">{u.name}</td>
                <td className="px-4 py-3 text-slate-600">{u.email}</td>
                <td className="px-4 py-3">
                  <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${roleColor[u.role]}`}>
                    {roleIcon[u.role]}
                    {u.role.charAt(0).toUpperCase() + u.role.slice(1)}
                  </span>
                </td>
                <td className="px-4 py-3 text-slate-600">{u.student_id || '-'}</td>
                <td className="px-4 py-3 text-slate-600">{u.gpa || '-'}</td>
                <td className="px-4 py-3 text-slate-600">{u.phone || '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
