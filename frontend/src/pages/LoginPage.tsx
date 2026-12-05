import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Mail, Eye, EyeOff, AlertCircle } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('admin@erp-sirh.ma');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [logoError, setLogoError] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email.trim(), password);
      navigate('/', { replace: true });
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
          'Identifiants incorrects. Vérifiez votre email et votre mot de passe.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center p-0 sm:p-6">
      <div className="w-full max-w-6xl min-h-screen sm:min-h-[680px] bg-white sm:rounded-2xl sm:shadow-xl overflow-hidden grid grid-cols-1 lg:grid-cols-2 border border-slate-200/80">
        {/* Left Panel: Clean White Form */}
        <div className="flex flex-col justify-between p-8 sm:p-12 lg:p-14 bg-white">
          {/* Top-Left Brand Header */}
          <div className="flex items-center gap-3">
            {!logoError ? (
              <img
                src="/logo-erp-sirh.jpg"
                alt="ERP | SIRH"
                onError={() => setLogoError(true)}
                className="h-11 w-auto object-contain"
              />
            ) : (
              <div className="flex items-center gap-2.5">
                <svg className="w-9 h-9" viewBox="0 0 48 48" fill="none">
                  <defs>
                    <linearGradient id="erpHex" x1="0%" y1="100%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#0f4c81" />
                      <stop offset="100%" stopColor="#14b8a6" />
                    </linearGradient>
                  </defs>
                  <polygon
                    points="24,3 42,13.5 42,34.5 24,45 6,34.5 6,13.5"
                    stroke="url(#erpHex)"
                    strokeWidth="3.2"
                    fill="none"
                  />
                  <circle cx="20" cy="19" r="2.3" fill="#0f4c81" />
                  <circle cx="28" cy="19" r="2.3" fill="#14b8a6" />
                  <path d="M16.5 31v-6.5a3.5 3.5 0 0 1 7 0V31" fill="#0f4c81" />
                  <path d="M24.5 31v-6.5a3.5 3.5 0 0 1 7 0V31" fill="#14b8a6" />
                </svg>
                <div className="flex items-center text-xl font-extrabold tracking-tight">
                  <span className="text-[#0f4c81]">ERP</span>
                  <span className="mx-1.5 text-slate-300 font-light">|</span>
                  <span className="text-[#14b8a6]">SIRH</span>
                </div>
              </div>
            )}
          </div>

          {/* Center Form Block */}
          <div className="w-full max-w-sm mx-auto my-auto py-10">
            <p className="text-xs font-medium text-slate-500 mb-1">
              Espace de gestion RH & Entreprise
            </p>
            <h1 className="text-2xl sm:text-[26px] font-bold text-slate-900 tracking-tight mb-8">
              Connexion à ERP | SIRH
            </h1>

            {error && (
              <div className="mb-5 p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Floating Label Email Input */}
              <div className="relative">
                <label
                  htmlFor="email"
                  className="absolute -top-2 left-3 bg-white px-1.5 text-[11px] font-medium text-blue-600"
                >
                  E-mail
                </label>
                <input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@erp-sirh.ma"
                  className="w-full pl-3.5 pr-10 py-3 text-sm text-slate-900 bg-white border border-blue-500/80 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/25 focus:border-blue-600 transition"
                />
                <Mail className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>

              {/* Floating Label Password Input */}
              <div className="relative">
                <label
                  htmlFor="password"
                  className="absolute -top-2 left-3 bg-white px-1.5 text-[11px] font-medium text-slate-500"
                >
                  Mot de passe
                </label>
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-3.5 pr-10 py-3 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/25 focus:border-blue-600 transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label="Afficher ou masquer le mot de passe"
                  className="text-slate-400 hover:text-slate-600 absolute right-3.5 top-1/2 -translate-y-1/2 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 px-4 bg-[#2f7cf6] hover:bg-[#1d6ce8] disabled:opacity-60 text-white text-sm font-semibold rounded-lg shadow-xs transition cursor-pointer"
              >
                {loading ? 'Connexion en cours...' : 'Se connecter'}
              </button>
            </form>

            {/* Quick Demo Fill Divider */}
            <div className="mt-7">
              <div className="relative flex items-center justify-center">
                <div className="border-t border-slate-200 w-full" />
                <span className="bg-white px-3 text-[11px] text-slate-400 whitespace-nowrap">
                  accès rapide démonstration
                </span>
                <div className="border-t border-slate-200 w-full" />
              </div>

              <div className="mt-4 grid grid-cols-3 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setEmail('admin@erp-sirh.ma');
                    setPassword('Admin@1234');
                  }}
                  className="py-2 px-2 border border-slate-200 hover:border-blue-400 hover:bg-blue-50/40 rounded-lg text-xs font-semibold text-[#0f4c81] transition cursor-pointer"
                >
                  Admin
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEmail('rh@erp-sirh.ma');
                    setPassword('Rh@12345');
                  }}
                  className="py-2 px-2 border border-slate-200 hover:border-teal-400 hover:bg-teal-50/40 rounded-lg text-xs font-semibold text-[#0d9488] transition cursor-pointer"
                >
                  RH
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEmail('employe@erp-sirh.ma');
                    setPassword('Emp@1234');
                  }}
                  className="py-2 px-2 border border-slate-200 hover:border-indigo-400 hover:bg-indigo-50/40 rounded-lg text-xs font-semibold text-slate-700 transition cursor-pointer"
                >
                  Employé
                </button>
              </div>
            </div>
          </div>

          {/* Bottom Footer */}
          <div className="text-xs text-slate-500 flex items-center justify-between">
            <span>
              Besoin d&apos;un accès ?{' '}
              <span className="text-blue-600 font-medium">Contactez l&apos;administrateur SIRH</span>
            </span>
          </div>
        </div>

        {/* Right Panel: Fluid Blue/Cyan/Pink Abstract Artwork */}
        <div className="hidden lg:block relative overflow-hidden bg-gradient-to-br from-[#3b82f6] via-[#38bdf8] to-[#e0c3fc]">
          <svg
            viewBox="0 0 800 900"
            preserveAspectRatio="xMidYMid slice"
            className="absolute inset-0 w-full h-full"
          >
            <defs>
              <linearGradient id="fluid1" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#93c5fd" />
                <stop offset="45%" stopColor="#2563eb" />
                <stop offset="100%" stopColor="#06b6d4" />
              </linearGradient>
              <linearGradient id="fluid2" x1="100%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#f5d0fe" stopOpacity="0.85" />
                <stop offset="50%" stopColor="#60a5fa" stopOpacity="0.7" />
                <stop offset="100%" stopColor="#1d4ed8" stopOpacity="0.9" />
              </linearGradient>
              <radialGradient id="glowSpot" cx="55%" cy="45%" r="55%">
                <stop offset="0%" stopColor="#e0f2fe" stopOpacity="0.8" />
                <stop offset="60%" stopColor="#3b82f6" stopOpacity="0.3" />
                <stop offset="100%" stopColor="#1e3a8a" stopOpacity="0" />
              </radialGradient>
            </defs>

            <rect width="800" height="900" fill="url(#fluid1)" />
            <path
              d="M-100,180 C150,60 320,340 560,210 C720,120 820,260 900,190 L900,900 L-100,900 Z"
              fill="url(#fluid2)"
            />
            <path
              d="M-50,520 C180,360 410,640 650,430 C770,330 850,420 900,390 L900,900 L-50,900 Z"
              fill="#1d4ed8"
              opacity="0.42"
            />
            <path
              d="M120,-50 C260,220 80,450 340,680 C520,840 680,760 850,920 L-100,920 L-100,-50 Z"
              fill="#f0abfc"
              opacity="0.38"
            />
            <ellipse cx="430" cy="410" rx="340" ry="390" fill="url(#glowSpot)" />
            <circle cx="340" cy="560" r="46" fill="#bfdbfe" opacity="0.35" />
            <circle cx="340" cy="560" r="24" fill="#eff6ff" opacity="0.45" />
            <circle cx="520" cy="290" r="18" fill="#e0f2fe" opacity="0.5" />
          </svg>

          {/* Subtle Bottom Carousel Indicator Dots (matching reference) */}
          <div className="absolute bottom-7 right-8 flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-white/60" />
            <span className="w-1.5 h-1.5 rounded-full bg-white/60" />
            <span className="w-5 h-1.5 rounded-full bg-white" />
            <span className="w-1.5 h-1.5 rounded-full bg-white/60" />
          </div>
        </div>
      </div>
    </div>
  );
}