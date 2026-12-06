import { NavLink, Outlet } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  Building2,
  FileText,
  CalendarOff,
  Clock,
  Banknote,
  Briefcase,
  GraduationCap,
  Award, ShieldCheck,
  LogOut,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { canAccess } from '../config/access';

const navItems = [
  { to: '/', label: 'Tableau de bord', icon: LayoutDashboard },
  { to: '/departments', label: 'Départements & Postes', icon: Building2 },
  { to: '/employees', label: 'Employés', icon: Users },
  { to: '/contracts', label: 'Contrats', icon: FileText },
  { to: '/leaves', label: 'Congés & Absences', icon: CalendarOff },
  { to: '/attendances', label: 'Présences', icon: Clock },
  { to: '/payroll', label: 'Paie & Bulletins', icon: Banknote },
  { to: '/recruitment', label: 'Recrutement', icon: Briefcase },
  { to: '/trainings', label: 'Formations', icon: GraduationCap },
  { to: '/evaluations', label: 'Évaluations', icon: Award },
  { to: '/users', label: 'Utilisateurs & Rôles', icon: ShieldCheck },
];

export default function MainLayout() {
  const { user, logout } = useAuth();
  const visibleItems = navItems.filter((item) => canAccess(item.to, user?.roles));

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-800">
      <aside className="w-64 bg-slate-900 text-slate-100 flex flex-col shrink-0">
        <div className="p-6 border-b border-slate-800">
          <span className="text-xl font-bold tracking-tight text-white">ERP · SIRH</span>
          <p className="text-xs text-slate-400 mt-1">Gestion des Ressources Humaines</p>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {visibleItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="p-4 border-t border-slate-800">
          <button
            onClick={logout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-sm font-medium text-rose-300 hover:text-white hover:bg-rose-600/20 rounded-lg transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Déconnexion</span>
          </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-slate-200 px-8 flex items-center justify-between">
          <h1 className="text-sm font-medium text-slate-500">Espace de gestion RH</h1>
          <div className="flex items-center gap-3">
            <span className="text-sm font-medium text-slate-700">{user?.email}</span>
            <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
              {user?.roles[0]?.replace('ROLE_', '')}
            </span>
          </div>
        </header>

        <main className="flex-1 p-8 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}