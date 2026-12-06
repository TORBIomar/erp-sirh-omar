import { useEffect, useState, type FormEvent } from 'react';
import { Calculator, FileDown } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import type { Employee, Payslip, PayslipStatus } from '../types/sirh';

const payslipBadge: Record<PayslipStatus, string> = {
  DRAFT: 'bg-amber-50 text-amber-700 border-amber-200',
  VALIDATED: 'bg-sky-50 text-sky-700 border-sky-200',
  PAID: 'bg-emerald-50 text-emerald-700 border-emerald-200',
};

export default function PayrollPage() {
  const { hasAnyRole } = useAuth();
  const canManage = hasAnyRole('ROLE_ADMIN', 'ROLE_HR_DIRECTOR', 'ROLE_PAYROLL_MANAGER');

  const [payslips, setPayslips] = useState<Payslip[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [error, setError] = useState('');

  const now = new Date();
  const [employeeId, setEmployeeId] = useState('');
  const [periodMonth, setPeriodMonth] = useState(String(now.getMonth() + 1));
  const [periodYear, setPeriodYear] = useState(String(now.getFullYear()));
  const [bonuses, setBonuses] = useState('0');
  const [overtimePay, setOvertimePay] = useState('0');

  const loadData = async () => {
    try {
      const res = await api.get<Payslip[]>('/payslips');
      setPayslips(res.data);
    } catch {
      const res = await api.get<Payslip[]>('/payslips/me');
      setPayslips(res.data);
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

  const handleGenerate = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/payslips/generate', {
        employeeId: Number(employeeId),
        periodMonth: Number(periodMonth),
        periodYear: Number(periodYear),
        bonuses: Number(bonuses),
        overtimePay: Number(overtimePay),
      });
      await loadData();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Erreur lors du calcul du bulletin.');
    }
  };

  const [downloadingId, setDownloadingId] = useState<number | null>(null);

  const handleDownloadPdf = async (p: Payslip) => {
    setError('');
    setDownloadingId(p.id);
    try {
      const res = await api.get<Blob>(`/payslips/${p.id}/pdf`, { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      const link = document.createElement('a');
      link.href = url;
      link.download = `bulletin-paie-${p.employeeMatricule}-${String(p.periodMonth).padStart(2, '0')}-${p.periodYear}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch {
      setError('Impossible de télécharger le bulletin PDF.');
    } finally {
      setDownloadingId(null);
    }
  };

  const handleStatus = async (id: number, status: PayslipStatus) => {
    try {
      await api.patch(`/payslips/${id}/status?status=${status}`);
      await loadData();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Erreur de mise à jour.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Paie & Bulletins</h2>
        <p className="text-sm text-slate-500 mt-1">Calcul automatique Brut → Net (CNSS, AMO, IR) et validation mensuelle</p>
      </div>

      {error && <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-700">{error}</div>}

      {canManage && (
        <form onSubmit={handleGenerate} className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center gap-2 font-semibold text-slate-900">
            <Calculator className="w-5 h-5 text-indigo-600" />
            <h3>Générer un bulletin de paie</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-6 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-slate-600 mb-1">Employé *</label>
              <select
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
              <label className="block text-xs font-medium text-slate-600 mb-1">Mois (1-12)</label>
              <input
                type="number"
                min="1"
                max="12"
                required
                value={periodMonth}
                onChange={(e) => setPeriodMonth(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Année</label>
              <input
                type="number"
                required
                value={periodYear}
                onChange={(e) => setPeriodYear(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Primes (MAD)</label>
              <input
                type="number"
                step="0.01"
                value={bonuses}
                onChange={(e) => setBonuses(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Heures Sup (MAD)</label>
              <input
                type="number"
                step="0.01"
                value={overtimePay}
                onChange={(e) => setOvertimePay(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-lg cursor-pointer"
            >
              Calculer & Générer
            </button>
          </div>
        </form>
      )}

      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
            <tr>
              <th className="px-6 py-3 font-medium">Employé</th>
              <th className="px-6 py-3 font-medium">Période</th>
              <th className="px-6 py-3 font-medium text-right">Salaire Brut</th>
              <th className="px-6 py-3 font-medium text-right">CNSS + AMO</th>
              <th className="px-6 py-3 font-medium text-right">IR</th>
              <th className="px-6 py-3 font-medium text-right">Net à Payer</th>
              <th className="px-6 py-3 font-medium">Statut</th>
              <th className="px-6 py-3 font-medium text-right">PDF</th>
              {canManage && <th className="px-6 py-3 font-medium text-right">Workflow</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {payslips.map((p) => (
              <tr key={p.id} className="hover:bg-slate-50">
                <td className="px-6 py-3.5">
                  <div className="font-medium text-slate-900">{p.employeeFullName}</div>
                  <div className="text-xs font-mono text-slate-500">{p.employeeMatricule}</div>
                </td>
                <td className="px-6 py-3.5 font-medium text-slate-700">
                  {String(p.periodMonth).padStart(2, '0')}/{p.periodYear}
                </td>
                <td className="px-6 py-3.5 text-right text-slate-700">
                  {Number(p.grossSalary).toLocaleString('fr-MA', { minimumFractionDigits: 2 })} MAD
                </td>
                <td className="px-6 py-3.5 text-right text-rose-600">
                  -{(Number(p.cnssDeduction) + Number(p.amoDeduction)).toLocaleString('fr-MA', { minimumFractionDigits: 2 })}
                </td>
                <td className="px-6 py-3.5 text-right text-rose-600">
                  -{Number(p.irTaxDeduction).toLocaleString('fr-MA', { minimumFractionDigits: 2 })}
                </td>
                <td className="px-6 py-3.5 text-right font-bold text-emerald-700">
                  {Number(p.netSalary).toLocaleString('fr-MA', { minimumFractionDigits: 2 })} MAD
                </td>
                <td className="px-6 py-3.5">
                  <span className={`px-2.5 py-0.5 text-xs font-semibold rounded-full border ${payslipBadge[p.status]}`}>
                    {p.status}
                  </span>
                </td>
                <td className="px-6 py-3.5 text-right">
                  <button
                    onClick={() => handleDownloadPdf(p)}
                    disabled={downloadingId === p.id}
                    title="Télécharger le bulletin PDF"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline cursor-pointer disabled:opacity-50"
                  >
                    <FileDown className="w-4 h-4" />
                    {downloadingId === p.id ? '...' : 'PDF'}
                  </button>
                </td>
                {canManage && (
                  <td className="px-6 py-3.5 text-right space-x-2">
                    {p.status === 'DRAFT' && (
                      <button
                        onClick={() => handleStatus(p.id, 'VALIDATED')}
                        className="text-xs font-semibold text-sky-600 hover:underline cursor-pointer"
                      >
                        Valider
                      </button>
                    )}
                    {p.status === 'VALIDATED' && (
                      <button
                        onClick={() => handleStatus(p.id, 'PAID')}
                        className="text-xs font-semibold text-emerald-600 hover:underline cursor-pointer"
                      >
                        Marquer Payé
                      </button>
                    )}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
        {payslips.length === 0 && (
          <p className="px-6 py-6 text-center text-sm text-slate-400">Aucun bulletin de paie pour le moment.</p>
        )}
      </div>
    </div>
  );
}