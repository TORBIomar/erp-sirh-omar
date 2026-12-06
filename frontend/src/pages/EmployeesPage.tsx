import { useEffect, useState, type FormEvent } from 'react';
import { UserPlus, Search, X, Pencil, Trash2 } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import type { Department, Employee, Position } from '../types/sirh';

const statusBadge: Record<Employee['status'], string> = {
  ACTIVE: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  ON_LEAVE: 'bg-amber-50 text-amber-700 border-amber-200',
  SUSPENDED: 'bg-orange-50 text-orange-700 border-orange-200',
  TERMINATED: 'bg-rose-50 text-rose-700 border-rose-200',
};

export default function EmployeesPage() {
  const { hasAnyRole } = useAuth();
  const canManage = hasAnyRole('ROLE_ADMIN', 'ROLE_HR_DIRECTOR', 'ROLE_HR_MANAGER');
  const canDelete = hasAnyRole('ROLE_ADMIN', 'ROLE_HR_DIRECTOR');

  const [employees, setEmployees] = useState<Employee[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [positions, setPositions] = useState<Position[]>([]);
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState('');

  const emptyForm = () => ({
    matricule: '',
    firstName: '',
    lastName: '',
    cin: '',
    gender: 'M' as 'M' | 'F',
    phone: '',
    personalEmail: '',
    hireDate: new Date().toISOString().slice(0, 10),
    departmentId: '',
    positionId: '',
    cnssNumber: '',
    bankRib: '',
    dependents: '0',
    status: 'ACTIVE' as Employee['status'],
  });

  const [form, setForm] = useState(emptyForm);
  // Employé en cours de modification (null = création)
  const [editing, setEditing] = useState<Employee | null>(null);

  const loadData = async () => {
    try {
      const empRes = await api.get<Employee[]>('/employees');
      setEmployees(empRes.data);
    } catch {
      const meRes = await api.get<Employee>('/employees/me');
      setEmployees([meRes.data]);
    }

    try {
      const deptRes = await api.get<Department[]>('/departments');
      setDepartments(deptRes.data);
      const posRes = await api.get<Position[]>('/departments/positions').catch(() => api.get<Position[]>('/positions'));
      setPositions(posRes.data);
    } catch {
      // Ignore si accès limité
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const closeForm = () => {
    setShowForm(false);
    setEditing(null);
    setForm(emptyForm());
  };

  const openCreate = () => {
    if (showForm && !editing) {
      closeForm();
      return;
    }
    setEditing(null);
    setForm(emptyForm());
    setShowForm(true);
  };

  const openEdit = (emp: Employee) => {
    setEditing(emp);
    setForm({
      matricule: emp.matricule,
      firstName: emp.firstName,
      lastName: emp.lastName,
      cin: emp.cin ?? '',
      gender: emp.gender ?? 'M',
      phone: emp.phone ?? '',
      personalEmail: emp.personalEmail ?? '',
      hireDate: emp.hireDate,
      departmentId: emp.departmentId ? String(emp.departmentId) : '',
      positionId: emp.positionId ? String(emp.positionId) : '',
      cnssNumber: emp.cnssNumber ?? '',
      bankRib: emp.bankRib ?? '',
      dependents: String(emp.dependents ?? 0),
      status: emp.status,
    });
    setShowForm(true);
    setError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    const payload = {
      ...form,
      cin: form.cin || null,
      phone: form.phone || null,
      personalEmail: form.personalEmail || null,
      cnssNumber: form.cnssNumber || null,
      bankRib: form.bankRib || null,
      dependents: form.dependents === '' ? 0 : Number(form.dependents),
      departmentId: form.departmentId ? Number(form.departmentId) : null,
      positionId: form.positionId ? Number(form.positionId) : null,
    };
    try {
      if (editing) {
        // Le PUT remplace tous les champs : on conserve ceux absents du formulaire
        await api.put(`/employees/${editing.id}`, {
          ...payload,
          dateOfBirth: editing.dateOfBirth ?? null,
          address: editing.address ?? null,
          managerId: editing.managerId ?? null,
        });
      } else {
        await api.post('/employees', payload);
      }
      closeForm();
      await loadData();
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
          (editing ? 'Erreur lors de la mise à jour de la fiche.' : 'Erreur lors de la création de la fiche employé.')
      );
    }
  };

  const handleDelete = async (emp: Employee) => {
    if (!confirm(`Supprimer définitivement la fiche de ${emp.firstName} ${emp.lastName} ?`)) return;
    setError('');
    try {
      await api.delete(`/employees/${emp.id}`);
      if (editing?.id === emp.id) closeForm();
      await loadData();
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
          'Suppression impossible : cet employé est probablement lié à des contrats, bulletins ou congés. Passez plutôt son statut à TERMINATED.'
      );
    }
  };

  const filteredPositions = form.departmentId
    ? positions.filter((p) => p.departmentId === Number(form.departmentId))
    : positions;

  const filtered = employees.filter(
    (e) =>
      `${e.matricule} ${e.firstName} ${e.lastName} ${e.departmentName ?? ''} ${e.positionTitle ?? ''}`
        .toLowerCase()
        .includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Annuaire des Employés</h2>
          <p className="text-sm text-slate-500 mt-1">Dossiers administratifs, affectations et matricules</p>
        </div>

        {canManage && (
          <button
            onClick={openCreate}
            className="flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-lg cursor-pointer"
          >
            {showForm && !editing ? <X className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
            <span>{showForm && !editing ? 'Fermer' : 'Nouvel employé'}</span>
          </button>
        )}
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-700">{error}</div>
      )}

      {showForm && canManage && (
        <form onSubmit={handleSubmit} className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-slate-900">
              {editing ? `Modifier la fiche de ${editing.firstName} ${editing.lastName}` : 'Créer une fiche collaborateur'}
            </h3>
            <button type="button" onClick={closeForm} className="text-slate-400 hover:text-slate-600 cursor-pointer" title="Fermer">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Matricule *</label>
              <input
                required
                placeholder="EMP-002"
                value={form.matricule}
                onChange={(e) => setForm({ ...form, matricule: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Prénom *</label>
              <input
                required
                value={form.firstName}
                onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Nom *</label>
              <input
                required
                value={form.lastName}
                onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">CIN</label>
              <input
                placeholder="AB123456"
                value={form.cin}
                onChange={(e) => setForm({ ...form, cin: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Téléphone</label>
              <input
                placeholder="06..."
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Date d'embauche *</label>
              <input
                type="date"
                required
                value={form.hireDate}
                onChange={(e) => setForm({ ...form, hireDate: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Département</label>
              <select
                value={form.departmentId}
                onChange={(e) => setForm({ ...form, departmentId: e.target.value, positionId: '' })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
              >
                <option value="">-- Sélectionner --</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Poste</label>
              <select
                value={form.positionId}
                onChange={(e) => setForm({ ...form, positionId: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
              >
                <option value="">-- Sélectionner --</option>
                {filteredPositions.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">N° CNSS</label>
              <input
                value={form.cnssNumber}
                onChange={(e) => setForm({ ...form, cnssNumber: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label htmlFor="emp-dependents" className="block text-xs font-medium text-slate-600 mb-1">
                Personnes à charge
              </label>
              <input
                id="emp-dependents"
                type="number"
                min={0}
                max={20}
                value={form.dependents}
                onChange={(e) => setForm({ ...form, dependents: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
              <p className="text-[11px] text-slate-400 mt-1">
                Conjoint et enfants. Réduit l'IR de 500 MAD/an par personne (6 au plus).
              </p>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Genre</label>
              <select
                value={form.gender}
                onChange={(e) => setForm({ ...form, gender: e.target.value as 'M' | 'F' })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
              >
                <option value="M">Homme</option>
                <option value="F">Femme</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Email personnel</label>
              <input
                type="email"
                value={form.personalEmail}
                onChange={(e) => setForm({ ...form, personalEmail: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">RIB bancaire</label>
              <input
                value={form.bankRib}
                onChange={(e) => setForm({ ...form, bankRib: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            {editing && (
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Statut</label>
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value as Employee['status'] })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                >
                  <option value="ACTIVE">ACTIVE</option>
                  <option value="ON_LEAVE">ON_LEAVE</option>
                  <option value="SUSPENDED">SUSPENDED</option>
                  <option value="TERMINATED">TERMINATED</option>
                </select>
              </div>
            )}
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={closeForm}
              className="px-5 py-2 border border-slate-300 text-slate-700 text-sm font-semibold rounded-lg hover:bg-slate-50 cursor-pointer"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-lg cursor-pointer"
            >
              {editing ? 'Enregistrer les modifications' : "Enregistrer l'employé"}
            </button>
          </div>
        </form>
      )}

      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex items-center gap-3">
          <Search className="w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Rechercher par matricule, nom, département, poste..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full text-sm focus:outline-none"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-6 py-3 font-medium">Matricule</th>
                <th className="px-6 py-3 font-medium">Collaborateur</th>
                <th className="px-6 py-3 font-medium">Département</th>
                <th className="px-6 py-3 font-medium">Poste</th>
                <th className="px-6 py-3 font-medium">Embauche</th>
                <th className="px-6 py-3 font-medium">Statut</th>
                {canManage && <th className="px-6 py-3 font-medium text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filtered.map((emp) => (
                <tr key={emp.id} className="hover:bg-slate-50">
                  <td className="px-6 py-3.5 font-mono text-xs font-semibold text-indigo-600">{emp.matricule}</td>
                  <td className="px-6 py-3.5">
                    <div className="font-medium text-slate-900">
                      {emp.firstName} {emp.lastName}
                    </div>
                    <div className="text-xs text-slate-500">{emp.workEmail || emp.phone || '—'}</div>
                  </td>
                  <td className="px-6 py-3.5 text-slate-700">{emp.departmentName || '—'}</td>
                  <td className="px-6 py-3.5 text-slate-700">{emp.positionTitle || '—'}</td>
                  <td className="px-6 py-3.5 text-slate-600">{emp.hireDate}</td>
                  <td className="px-6 py-3.5">
                    <span className={`px-2.5 py-0.5 text-xs font-semibold rounded-full border ${statusBadge[emp.status]}`}>
                      {emp.status}
                    </span>
                  </td>
                  {canManage && (
                    <td className="px-6 py-3.5 text-right whitespace-nowrap">
                      <button
                        onClick={() => openEdit(emp)}
                        className="text-slate-500 hover:text-indigo-600 p-1 cursor-pointer"
                        title="Modifier"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      {canDelete && (
                        <button
                          onClick={() => handleDelete(emp)}
                          className="text-rose-500 hover:text-rose-700 p-1 cursor-pointer"
                          title="Supprimer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={canManage ? 7 : 6} className="px-6 py-6 text-center text-slate-400">
                    Aucun employé trouvé.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}