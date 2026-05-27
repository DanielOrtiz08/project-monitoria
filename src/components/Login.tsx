import { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { GraduationCap, Eye, EyeOff } from 'lucide-react';

const testAccounts = [
  { role: 'Administrador', email: 'admin@universidad.edu', password: 'admin123', color: 'rose' },
  { role: 'Docente', email: 'garcia@universidad.edu', password: 'docente123', color: 'emerald' },
  { role: 'Estudiante', email: 'carlos@universidad.edu', password: 'est123', color: 'sky' },
  { role: 'Monitor', email: 'ana@universidad.edu', password: 'mon123', color: 'amber' },
];

export default function Login() {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
    } catch (err: any) {
      setError(err.message || 'Error al iniciar sesion');
    } finally {
      setLoading(false);
    }
  };

  const quickLogin = async (acc: typeof testAccounts[0]) => {
    setEmail(acc.email);
    setPassword(acc.password);
    setError('');
    setLoading(true);
    try {
      await login(acc.email, acc.password);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-white/10 rounded-2xl mb-4">
            <GraduationCap className="text-white" size={32} />
          </div>
          <h1 className="text-2xl font-bold text-white">Sistema de Monitorias</h1>
          <p className="text-slate-400 text-sm mt-1">Universidad - Gestion de monitorias academicas</p>
        </div>

        {/* Login Form */}
        <div className="bg-white rounded-xl shadow-2xl p-6">
          <h2 className="text-lg font-semibold text-slate-800 mb-4">Iniciar Sesion</h2>
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-3 py-2 mb-4">{error}</div>
          )}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Correo electronico</label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent"
                placeholder="usuario@universidad.edu"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Contrasena</label>
              <div className="relative">
                <input
                  type={showPw ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent pr-10"
                  placeholder="********"
                  required
                />
                <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-2 top-2 text-slate-400 hover:text-slate-600">
                  {showPw ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-slate-800 text-white py-2 rounded-lg text-sm font-medium hover:bg-slate-700 transition-colors disabled:opacity-50"
            >
              {loading ? 'Ingresando...' : 'Ingresar'}
            </button>
          </form>

          {/* Quick access */}
          <div className="mt-6 pt-4 border-t border-slate-100">
            <p className="text-xs text-slate-500 mb-3 text-center">Acceso rapido (datos de prueba)</p>
            <div className="grid grid-cols-2 gap-2">
              {testAccounts.map(acc => (
                <button
                  key={acc.email}
                  onClick={() => quickLogin(acc)}
                  disabled={loading}
                  className={`flex flex-col items-center px-3 py-2 rounded-lg text-xs font-medium transition-colors border
                    ${acc.color === 'rose' ? 'bg-rose-50 border-rose-200 text-rose-700 hover:bg-rose-100' :
                      acc.color === 'emerald' ? 'bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100' :
                      acc.color === 'sky' ? 'bg-sky-50 border-sky-200 text-sky-700 hover:bg-sky-100' :
                      'bg-amber-50 border-amber-200 text-amber-700 hover:bg-amber-100'}
                    disabled:opacity-50`}
                >
                  <span className="font-semibold">{acc.role}</span>
                  <span className="text-[10px] opacity-70 mt-0.5">{acc.email}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
