import { useEffect, useState, type FormEvent } from 'react';
import { ShieldCheck, UserPlus, CheckCircle2 } from 'lucide-react';
import api from '../services/api';
import type { Employee, RoleName } from '../types/sirh';

interface CreatedAccount {
  email: string;
  roles: RoleName[];
  createdAt: string;
}

const AVAILABLE_ROLES: { value: RoleName; label: string; desc: string }[] = [
  { value: 'ROLE_EMPLOYEE', label: 'Collaborateur (ROLE_EMPLOYEE)', desc: 'Accès espace personnel, pointage, congés et bulletins' },
  { value: 'ROLE_MANAGER', label: 'Manager (ROLE_MANAGER)', desc: 'Validation N+1 des congés et évaluations équipe' },
  { value: 'ROLE_HR_MANAGER', label: 'Responsable RH (ROLE_HR_MANAGER)', desc: 'Gestion employés, contrats, recrutement et formations' },
  { value: 'ROLE_PAYROLL_MANAGER', label: 'Gestionnaire Paie (ROLE_PAYROLL_MANAGER)', desc: 'Génération et validation des bulletins de paie' },
  { value: 'ROLE_HR_DIRECTOR', label: 'Directeur RH (ROLE_HR_DIRECTOR)', desc: 'Supervision complète RH, paie et habilitations' },
  { value: 'ROLE_ADMIN', label: 'Administrateur (ROLE_ADMIN)', desc: 'Accès total système et sécurité' },
];

export default function UsersPage() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [createdAccounts, setCreatedAccounts] = useState<CreatedAccount[]>([]);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [selectedRoles, setSelectedRoles] = useState<RoleName[]>(['ROLE_EMPLOYEE']);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    api.get<Employee[]>('/employees').then((res) => setEmployees(res.data)).catch(() => {});
  }, []);

  const handleEmployeeSelect = (empId: string) => {
    setSelectedEmployeeId(empId);
    const emp = employees.find((e) => String(e.id) === empId);
    if (emp) {
      const slug = `${emp.firstName}.${emp.lastName}`
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/\s+/g, '');
      setEmail(emp.workEmail || `${slug}@erp-sirh.ma`);
    }
  };

  const toggleRole = (role: RoleName) => {
    setSelectedRoles((prev) =>
      prev.includes(role) ? (prev.length > 1 ? prev.filter((r) => r !== role) : prev) : [...prev, role]
    );
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);
    try {
      await api.post('/auth/users', {
        email: email.trim(),
        password,
        roles: selectedRoles,
        employeeId: selectedEmployeeId ? Number(selectedEmployeeId) : null,
      });
      setCreatedAccounts((prev) => [
        { email: email.trim(), roles: selectedRoles, createdAt: new Date().toLocaleTimeString('fr-FR') },
        ...prev,
      ]);
      setSuccess(`Compte ${email.trim()} créé avec succès.`);
      setEmail('');
      setPassword('');
      setSelectedEmployeeId('');
      setSelectedRoles(['ROLE_EMPLOYEE']);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Impossible de créer le compte utilisateur.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Utilisateurs & Habilitations RBAC</h2>
        <p className="text-sm text-slate-500 mt-1">Création des accès applicatifs et attribution des rôles métier</p>
      </div>

      {error && <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-700">{error}</div>}
      {success && (
        <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-700 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          <span>{success}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <form onSubmit={handleSubmit} className="lg:col-span-2 bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-5">
          <div className="flex items-center gap-2 font-semibold text-slate-900">
            <UserPlus className="w-5 h-5 text-indigo-600" />
            <h3>Créer un nouvel accès utilisateur</h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Associer un employé (optionnel)</label>
              <select
                value={selectedEmployeeId}
                onChange={(e) => handleEmployeeSelect(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
              >
                <option value="">-- Compte autonome --</option>
                {employees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.matricule} — {emp.firstName} {emp.lastName}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Email professionnel *</label>
              <input
                type="email"
                required
                placeholder="prenom.nom@erp-sirh.ma"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Mot de passe initial *</label>
              <input
                type="password"
                required
                minLength={8}
                placeholder="Min. 8 caractères"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-2">Rôles attribués *</label>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {AVAILABLE_ROLES.map((role) => {
                const active = selectedRoles.includes(role.value);
                return (
                  <label
                    key={role.value}
                    onClick={() => toggleRole(role.value)}
                    className={`p-3 rounded-lg border cursor-pointer transition flex items-start gap-3 ${
                      active ? 'border-indigo-600 bg-indigo-50/60' : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <input type="checkbox" checked={active} onChange={() => {}} className="mt-1 accent-indigo-600" />
                    <div>
                      <div className="text-xs font-semibold text-slate-900">{role.label}</div>
                      <div className="text-xs text-slate-500 mt-0.5">{role.desc}</div>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm font-semibold rounded-lg cursor-pointer"
            >
              {loading ? 'Création en cours...' : 'Créer le compte utilisateur'}
            </button>
          </div>
        </form>

        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-4 h-fit">
          <div className="flex items-center gap-2 font-semibold text-slate-900">
            <ShieldCheck className="w-5 h-5 text-indigo-600" />
            <h3>Accès actifs & créations</h3>
          </div>

          {createdAccounts.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase text-emerald-700">Créés dans cette session</p>
              {createdAccounts.map((acc, idx) => (
                <div key={idx} className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs space-y-1">
                  <div className="font-semibold text-slate-900">{acc.email}</div>
                  <div className="text-emerald-700 font-mono">{acc.roles.join(', ')}</div>
                </div>
              ))}
            </div>
          )}

          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase text-slate-500">Collaborateurs avec compte lié</p>
            <div className="divide-y divide-slate-100">
              {employees.filter((e) => e.workEmail).map((emp) => (
                <div key={emp.id} className="py-2 text-xs flex items-center justify-between">
                  <div>
                    <div className="font-medium text-slate-800">{emp.firstName} {emp.lastName}</div>
                    <div className="text-slate-500">{emp.workEmail}</div>
                  </div>
                  <span className="font-mono text-indigo-600">{emp.matricule}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}