import { useEffect, useState, type FormEvent } from 'react';
import { FilePlus2 } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import type { Contract, ContractStatus, ContractType, Employee } from '../types/sirh';

const statusStyles: Record<ContractStatus, string> = {
  ACTIVE: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  PENDING: 'bg-amber-50 text-amber-700 border-amber-200',
  EXPIRED: 'bg-slate-100 text-slate-600 border-slate-200',
  TERMINATED: 'bg-rose-50 text-rose-700 border-rose-200',
};

export default function ContractsPage() {
  const { hasAnyRole } = useAuth();
  const canManage = hasAnyRole('ROLE_ADMIN', 'ROLE_HR_DIRECTOR', 'ROLE_HR_MANAGER');

  const [contracts, setContracts] = useState<Contract[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [error, setError] = useState('');

  const [employeeId, setEmployeeId] = useState('');
  const [contractType, setContractType] = useState<ContractType>('CDI');
  const [startDate, setStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [endDate, setEndDate] = useState('');
  const [baseSalary, setBaseSalary] = useState('12000');
  const [workingHours, setWorkingHours] = useState('44');

  const loadData = async () => {
    try {
      const res = await api.get<Contract[]>('/contracts');
      setContracts(res.data);
    } catch {
      const res = await api.get<Contract[]>('/contracts/me');
      setContracts(res.data);
    }

    if (canManage) {
      const empRes = await api.get<Employee[]>('/employees');
      setEmployees(empRes.data);
      if (empRes.data.length > 0 && !employeeId) {
        setEmployeeId(String(empRes.data[0].id));
      }
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/contracts', {
        employeeId: Number(employeeId),
        contractType,
        startDate,
        endDate: endDate || null,
        baseSalary: Number(baseSalary),
        workingHoursPerWeek: Number(workingHours),
      });
      setEndDate('');
      await loadData();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Impossible de créer le contrat.');
    }
  };

  const handleStatusChange = async (id: number, status: ContractStatus) => {
    try {
      await api.patch(`/contracts/${id}/status?status=${status}`);
      await loadData();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Erreur lors de la mise à jour du statut.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Gestion des Contrats</h2>
        <p className="text-sm text-slate-500 mt-1">Suivi des CDI, CDD, ANAPEC, stages et rémunérations de base</p>
      </div>

      {error && <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-700">{error}</div>}

      {canManage && (
        <form onSubmit={handleCreate} className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center gap-2 font-semibold text-slate-900">
            <FilePlus2 className="w-5 h-5 text-indigo-600" />
            <h3>Nouveau contrat de travail</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-6 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-slate-600 mb-1">Employé *</label>
              <select
                required
                value={employeeId}
                onChange={(e) => setEmployeeId(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
              >
                {employees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.matricule} — {emp.firstName} {emp.lastName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Type *</label>
              <select
                value={contractType}
                onChange={(e) => setContractType(e.target.value as ContractType)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
              >
                <option value="CDI">CDI</option>
                <option value="CDD">CDD</option>
                <option value="ANAPEC">ANAPEC</option>
                <option value="STAGE">STAGE</option>
                <option value="FREELANCE">FREELANCE</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Début *</label>
              <input
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Fin (hors CDI)</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Salaire Base (MAD) *</label>
              <input
                type="number"
                step="0.01"
                required
                value={baseSalary}
                onChange={(e) => setBaseSalary(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-lg cursor-pointer"
            >
              Enregistrer le contrat
            </button>
          </div>
        </form>
      )}

      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
            <tr>
              <th className="px-6 py-3 font-medium">Employé</th>
              <th className="px-6 py-3 font-medium">Type</th>
              <th className="px-6 py-3 font-medium">Période</th>
              <th className="px-6 py-3 font-medium">Volume</th>
              <th className="px-6 py-3 font-medium text-right">Salaire de base</th>
              <th className="px-6 py-3 font-medium">Statut</th>
              {canManage && <th className="px-6 py-3 font-medium text-right">Action</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {contracts.map((c) => (
              <tr key={c.id} className="hover:bg-slate-50">
                <td className="px-6 py-3.5">
                  <div className="font-medium text-slate-900">{c.employeeFullName}</div>
                  <div className="text-xs font-mono text-slate-500">{c.employeeMatricule}</div>
                </td>
                <td className="px-6 py-3.5 font-semibold text-indigo-600">{c.contractType}</td>
                <td className="px-6 py-3.5 text-slate-600">
                  {c.startDate} → {c.endDate || 'Indéterminée'}
                </td>
                <td className="px-6 py-3.5 text-slate-600">{c.workingHoursPerWeek}h / sem</td>
                <td className="px-6 py-3.5 text-right font-semibold text-slate-900">
                  {Number(c.baseSalary).toLocaleString('fr-MA', { minimumFractionDigits: 2 })} MAD
                </td>
                <td className="px-6 py-3.5">
                  <span className={`px-2.5 py-0.5 text-xs font-semibold rounded-full border ${statusStyles[c.status]}`}>
                    {c.status}
                  </span>
                </td>
                {canManage && (
                  <td className="px-6 py-3.5 text-right">
                    {c.status === 'ACTIVE' && (
                      <button
                        onClick={() => handleStatusChange(c.id, 'TERMINATED')}
                        className="text-xs font-medium text-rose-600 hover:underline cursor-pointer"
                      >
                        Clôturer
                      </button>
                    )}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}