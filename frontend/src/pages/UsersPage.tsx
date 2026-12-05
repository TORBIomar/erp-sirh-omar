import { useEffect, useState, type FormEvent } from 'react';
import { ShieldCheck, UserPlus, CheckCircle2, KeyRound, RefreshCw } from 'lucide-react';
import api from '../services/api';
import type { Employee, RoleName, UserAccount } from '../types/sirh';

interface RoleItem {
  code: string;
  label: string;
  description: string;
  systemRole: boolean;
  grantedRoles?: string[];
}

const DEFAULT_ROLES: RoleItem[] = [
  { code: 'ROLE_EMPLOYEE', label: 'Collaborateur', description: 'Accès espace personnel, pointage, congés et bulletins', systemRole: true },
  { code: 'ROLE_MANAGER', label: 'Manager', description: 'Validation N+1 des congés et évaluations équipe', systemRole: true },
  { code: 'ROLE_HR_MANAGER', label: 'Responsable RH', description: 'Gestion employés, contrats, recrutement et formations', systemRole: true },
  { code: 'ROLE_PAYROLL_MANAGER', label: 'Gestionnaire Paie', description: 'Génération et validation des bulletins de paie', systemRole: true },
  { code: 'ROLE_HR_DIRECTOR', label: 'Directeur RH', description: 'Supervision complète RH, paie et habilitations', systemRole: true },
  { code: 'ROLE_ADMIN', label: 'Administrateur', description: 'Accès total système et sécurité', systemRole: true },
];

export default function UsersPage() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [rolesList, setRolesList] = useState<RoleItem[]>(DEFAULT_ROLES);
  const [accounts, setAccounts] = useState<UserAccount[]>([]);
  const [accountsLoading, setAccountsLoading] = useState(true);
  const [accountsError, setAccountsError] = useState('');
  const [selectedEmployeeId, setSelectedEmployeeId] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [selectedRoles, setSelectedRoles] = useState<string[]>(['ROLE_EMPLOYEE']);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Formulaire création de rôle par l'admin
  const [roleCode, setRoleCode] = useState('');
  const [roleLabel, setRoleLabel] = useState('');
  const [roleDesc, setRoleDesc] = useState('');
  const [roleGranted, setRoleGranted] = useState<RoleName[]>(['ROLE_EMPLOYEE']);
  const [roleLoading, setRoleLoading] = useState(false);

  const loadRoles = () => {
    api.get<RoleItem[]>('/auth/roles')
      .then((res) => {
        if (Array.isArray(res.data) && res.data.length > 0) {
          setRolesList(res.data);
        }
      })
      .catch(() => {});
  };

  const loadAccounts = () => {
    setAccountsLoading(true);
    setAccountsError('');
    api.get<UserAccount[]>('/auth/users')
      .then((res) => setAccounts(res.data))
      .catch(() => setAccountsError('Impossible de charger la liste des comptes.'))
      .finally(() => setAccountsLoading(false));
  };

  useEffect(() => {
    api.get<Employee[]>('/employees').then((res) => setEmployees(res.data)).catch(() => {});
    loadRoles();
    loadAccounts();
  }, []);

  const roleDisplayName = (code: string) => rolesList.find((r) => r.code === code)?.label ?? code.replace('ROLE_', '');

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

  const toggleGranted = (role: RoleName) => {
    setRoleGranted((prev) =>
      prev.includes(role) ? (prev.length > 1 ? prev.filter((r) => r !== role) : prev) : [...prev, role]
    );
  };

  const toggleRole = (role: string) => {
    setSelectedRoles((prev) =>
      prev.includes(role) ? (prev.length > 1 ? prev.filter((r) => r !== role) : prev) : [...prev, role]
    );
  };

  const handleCreateRole = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setRoleLoading(true);
    try {
      const res = await api.post<RoleItem>('/auth/roles', {
        code: roleCode.trim(),
        label: roleLabel.trim(),
        description: roleDesc.trim() || null,
        grantedRoles: roleGranted,
      });
      setRolesList((prev) => (prev.some((r) => r.code === res.data.code) ? prev : [...prev, res.data]));
      setSuccess(`Rôle ${res.data.code} (${res.data.label}) créé avec succès.`);
      setRoleCode('');
      setRoleLabel('');
      setRoleDesc('');
      setRoleGranted(['ROLE_EMPLOYEE']);
    } catch (err: any) {
      setError(err.response?.data?.message || err.response?.data?.error || 'Impossible de créer le rôle.');
    } finally {
      setRoleLoading(false);
    }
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
      loadAccounts();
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
        <p className="text-sm text-slate-500 mt-1">Création des rôles, des accès applicatifs et attribution des habilitations</p>
      </div>

      {error && <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-700">{error}</div>}
      {success && (
        <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-700 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          <span>{success}</span>
        </div>
      )}

      {/* Création d'un nouveau rôle par l'administrateur */}
      <form onSubmit={handleCreateRole} className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex items-center gap-2 font-semibold text-slate-900">
          <KeyRound className="w-5 h-5 text-indigo-600" />
          <h3>Créer un nouveau rôle (Administrateur)</h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Code du rôle *</label>
            <input
              type="text"
              required
              placeholder="ex. IT_SUPPORT ou ROLE_AUDITOR"
              value={roleCode}
              onChange={(e) => setRoleCode(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Intitulé / Libellé *</label>
            <input
              type="text"
              required
              placeholder="ex. Support Informatique"
              value={roleLabel}
              onChange={(e) => setRoleLabel(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Description (optionnel)</label>
            <input
              type="text"
              placeholder="Périmètre d'action du rôle..."
              value={roleDesc}
              onChange={(e) => setRoleDesc(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 mb-2">
            Permissions héritées * <span className="font-normal text-slate-500">(le rôle donne les mêmes accès que les rôles système cochés)</span>
          </label>
          <div className="flex flex-wrap gap-2">
            {rolesList.filter((r) => r.systemRole).map((role) => {
              const code = role.code as RoleName;
              const active = roleGranted.includes(code);
              return (
                <label
                  key={role.code}
                  className={`px-3 py-1.5 rounded-lg border text-xs cursor-pointer flex items-center gap-2 ${
                    active ? 'border-indigo-600 bg-indigo-50/60 text-indigo-900' : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <input type="checkbox" checked={active} onChange={() => toggleGranted(code)} className="accent-indigo-600" />
                  {role.label}
                </label>
              );
            })}
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={roleLoading}
            className="px-4 py-2 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-sm font-semibold rounded-lg cursor-pointer"
          >
            {roleLoading ? 'Création du rôle...' : 'Ajouter le rôle'}
          </button>
        </div>
      </form>

      <form onSubmit={handleSubmit} className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-5">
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
              {rolesList.filter((r) => r.systemRole).map((role) => {
                const active = selectedRoles.includes(role.code);
                return (
                  <label
                    key={role.code}
                    onClick={() => toggleRole(role.code)}
                    className={`p-3 rounded-lg border cursor-pointer transition flex items-start gap-3 ${
                      active ? 'border-indigo-600 bg-indigo-50/60' : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <input type="checkbox" checked={active} onChange={() => {}} className="mt-1 accent-indigo-600" />
                    <div>
                      <div className="text-xs font-semibold text-slate-900">
                        {role.label} ({role.code})
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">{role.description}</div>
                    </div>
                  </label>
                );
              })}
            </div>

            {rolesList.some((r) => !r.systemRole) && (
              <div className="mt-4">
                <p className="text-xs font-semibold uppercase text-indigo-700 mb-2">Rôles personnalisés enregistrés</p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {rolesList.filter((r) => !r.systemRole).map((r) => {
                    const active = selectedRoles.includes(r.code);
                    const granted = r.grantedRoles ?? [];
                    return (
                      <label
                        key={r.code}
                        title={r.description}
                        onClick={() => toggleRole(r.code)}
                        className={`p-3 rounded-lg border cursor-pointer transition flex items-start gap-3 ${
                          active ? 'border-indigo-600 bg-indigo-50/60' : 'border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <input type="checkbox" checked={active} onChange={() => {}} className="mt-1 accent-indigo-600" />
                        <div>
                          <div className="text-xs font-semibold text-slate-900">
                            {r.label} <span className="font-mono">({r.code})</span>
                          </div>
                          <div className="text-xs text-slate-500 mt-0.5">
                            {granted.length > 0
                              ? `Hérite de : ${granted.join(', ')}`
                              : 'Aucune permission héritée : ce rôle ne donne aucun accès supplémentaire'}
                          </div>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}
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

      <section className="bg-white rounded-xl border border-slate-200 shadow-xs">
        <div className="flex items-center justify-between p-6 pb-4">
          <div className="flex items-center gap-2 font-semibold text-slate-900">
            <ShieldCheck className="w-5 h-5 text-indigo-600" />
            <h3>Comptes utilisateurs existants</h3>
            {!accountsLoading && !accountsError && (
              <span className="ml-1 px-2 py-0.5 rounded-full bg-slate-100 text-xs font-medium text-slate-600">{accounts.length}</span>
            )}
          </div>
          <button
            type="button"
            onClick={loadAccounts}
            title="Actualiser la liste"
            aria-label="Actualiser la liste"
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${accountsLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>

        {accountsError ? (
          <div className="mx-6 mb-6 p-3 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-700">{accountsError}</div>
        ) : accountsLoading && accounts.length === 0 ? (
          <div className="px-6 pb-6 text-sm text-slate-500">Chargement des comptes...</div>
        ) : accounts.length === 0 ? (
          <div className="px-6 pb-6 text-sm text-slate-500">Aucun compte pour le moment. Créez le premier accès avec le formulaire ci-dessus.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-y border-slate-200">
                <tr>
                  <th className="text-left font-semibold px-6 py-3">Email</th>
                  <th className="text-left font-semibold px-6 py-3">Employé lié</th>
                  <th className="text-left font-semibold px-6 py-3">Rôles</th>
                  <th className="text-left font-semibold px-6 py-3">Statut</th>
                  <th className="text-left font-semibold px-6 py-3">Créé le</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {accounts.map((acc) => (
                  <tr key={acc.id} className="hover:bg-slate-50">
                    <td className="px-6 py-3 font-medium text-slate-900">{acc.email}</td>
                    <td className="px-6 py-3 text-slate-600">
                      {acc.employeeName ? (
                        <>
                          {acc.employeeName} <span className="font-mono text-xs text-indigo-600">{acc.employeeMatricule}</span>
                        </>
                      ) : (
                        <span className="text-slate-400">Compte autonome</span>
                      )}
                    </td>
                    <td className="px-6 py-3">
                      <div className="flex flex-wrap gap-1">
                        {acc.roles.map((r) => (
                          <span key={r} className="px-2 py-0.5 rounded-md bg-indigo-50 border border-indigo-200 text-xs text-indigo-800">
                            {roleDisplayName(r)}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-6 py-3">
                      {acc.enabled ? (
                        <span className="text-xs font-medium text-emerald-700">Actif</span>
                      ) : (
                        <span className="text-xs font-medium text-slate-500">Désactivé</span>
                      )}
                    </td>
                    <td className="px-6 py-3 text-slate-500">
                      {acc.createdAt ? new Date(acc.createdAt).toLocaleDateString('fr-FR') : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}