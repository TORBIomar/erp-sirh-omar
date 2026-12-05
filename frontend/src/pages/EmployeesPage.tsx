import { useEffect, useState, type FormEvent } from 'react';
import { UserPlus, Search, X } from 'lucide-react';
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

  const [employees, setEmployees] = useState<Employee[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [positions, setPositions] = useState<Position[]>([]);
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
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
  });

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

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/employees', {
        ...form,
        departmentId: form.departmentId ? Number(form.departmentId) : null,
        positionId: form.positionId ? Number(form.positionId) : null,
        status: 'ACTIVE',
      });
      setShowForm(false);
      setForm({
        matricule: '',
        firstName: '',
        lastName: '',
        cin: '',
        gender: 'M',
        phone: '',
        personalEmail: '',
        hireDate: new Date().toISOString().slice(0, 10),
        departmentId: '',
        positionId: '',
        cnssNumber: '',
        bankRib: '',
      });
      await loadData();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Erreur lors de la création de la fiche employé.');
    }
  };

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
            onClick={() => setShowForm(!showForm)}
            className="flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-lg cursor-pointer"
          >
            {showForm ? <X className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
            <span>{showForm ? 'Fermer' : 'Nouvel employé'}</span>
          </button>
        )}
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-700">{error}</div>
      )}

      {showForm && canManage && (
        <form onSubmit={handleSubmit} className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-4">
          <h3 className="font-semibold text-slate-900">Créer une fiche collaborateur</h3>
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
                onChange={(e) => setForm({ ...form, departmentId: e.target.value })}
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
                {positions.map((p) => (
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
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-lg cursor-pointer"
            >
              Enregistrer l'employé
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
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}