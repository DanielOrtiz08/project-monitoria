import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { api } from '../api';
import { User, Save, Mail, Phone, BookOpen, Award, Hash } from 'lucide-react';

export default function Profile() {
  const { user } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [bio, setBio] = useState('');
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    if (user) {
      api.auth.me().then(u => {
        setName(u.name);
        setPhone(u.phone || '');
        setBio(u.bio || '');
      });
    }
  }, [user]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMsg('');
    try {
      await api.auth.updateMe({ name, phone, bio });
      setMsg('Perfil actualizado correctamente');
      setTimeout(() => setMsg(''), 3000);
    } catch (err: any) {
      setMsg(err.message);
    }
    setSaving(false);
  };

  const roleLabels: Record<string, string> = {
    admin: 'Administrador',
    docente: 'Docente',
    estudiante: 'Estudiante',
    monitor: 'Monitor',
  };

  const roleColors: Record<string, string> = {
    admin: 'bg-rose-50 text-rose-700 border-rose-200',
    docente: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    estudiante: 'bg-sky-50 text-sky-700 border-sky-200',
    monitor: 'bg-amber-50 text-amber-700 border-amber-200',
  };

  if (!user) return null;

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <h2 className="text-xl font-bold text-slate-800">Mi Perfil</h2>

      {/* Info Card */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-6">
        <div className="flex items-center gap-4 mb-6">
          <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center">
            <User size={28} className="text-slate-400" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-slate-800">{user.name}</h3>
            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border ${roleColors[user.role]}`}>
              {roleLabels[user.role]}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
          <div className="flex items-center gap-2 text-sm text-slate-600">
            <Mail size={16} className="text-slate-400" />
            <span>{user.email}</span>
          </div>
          {user.student_id && (
            <div className="flex items-center gap-2 text-sm text-slate-600">
              <Hash size={16} className="text-slate-400" />
              <span>Codigo: {user.student_id}</span>
            </div>
          )}
          {user.gpa !== null && user.gpa !== undefined && (
            <div className="flex items-center gap-2 text-sm text-slate-600">
              <BookOpen size={16} className="text-slate-400" />
              <span>Promedio: {user.gpa}</span>
            </div>
          )}
          {user.role === 'monitor' && (
            <div className="flex items-center gap-2 text-sm text-slate-600">
              <Award size={16} className="text-slate-400" />
              <span>Monitor activo</span>
            </div>
          )}
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Nombre completo</label>
            <input value={name} onChange={e => setName(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-sky-500 focus:border-transparent" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Telefono</label>
            <div className="relative">
              <Phone size={16} className="absolute left-3 top-2.5 text-slate-400" />
              <input value={phone} onChange={e => setPhone(e.target.value)} className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-sky-500 focus:border-transparent" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Acerca de mi</label>
            <textarea value={bio} onChange={e => setBio(e.target.value)} rows={3} placeholder="Cuentanos un poco sobre ti..." className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-sky-500 focus:border-transparent" />
          </div>
          <div className="flex items-center gap-3">
            <button type="submit" disabled={saving} className="flex items-center gap-1 bg-slate-800 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-slate-700 transition-colors disabled:opacity-50">
              <Save size={16} /> Guardar Cambios
            </button>
            {msg && <span className="text-sm text-emerald-600">{msg}</span>}
          </div>
        </form>
      </div>
    </div>
  );
}
