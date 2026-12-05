import { useEffect, useState, type FormEvent } from 'react';
import { Award, CheckCircle2 } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import type { Employee, Evaluation } from '../types/sirh';

export default function EvaluationsPage() {
  const { hasAnyRole } = useAuth();
  const canEvaluate = hasAnyRole('ROLE_ADMIN', 'ROLE_HR_DIRECTOR', 'ROLE_HR_MANAGER', 'ROLE_MANAGER');

  const [evaluations, setEvaluations] = useState<Evaluation[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);

  const [employeeId, setEmployeeId] = useState('');
  const [reviewPeriod, setReviewPeriod] = useState('S2 2026');
  const [reviewDate, setReviewDate] = useState(new Date().toISOString().slice(0, 10));
  const [overallScore, setOverallScore] = useState('4.5');
  const [strengths, setStrengths] = useState('');

  const loadData = async () => {
    try {
      const res = await api.get<Evaluation[]>('/evaluations');
      setEvaluations(res.data);
    } catch {
      const res = await api.get<Evaluation[]>('/evaluations/me');
      setEvaluations(res.data);
    }

    if (canEvaluate) {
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
    await api.post('/evaluations', {
      employeeId: Number(employeeId),
      reviewPeriod,
      reviewDate,
      overallScore: Number(overallScore),
      strengths,
      status: 'SUBMITTED',
    });
    setStrengths('');
    await loadData();
  };

  const handleAcknowledge = async (id: number) => {
    await api.patch(`/evaluations/${id}/acknowledge`);
    await loadData();
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Évaluations Périodiques</h2>
        <p className="text-sm text-slate-500 mt-1">Bilans annuels, atteinte des objectifs et suivi de performance</p>
      </div>

      {canEvaluate && (
        <form onSubmit={handleCreate} className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center gap-2 font-semibold text-slate-900">
            <Award className="w-5 h-5 text-indigo-600" />
            <h3>Nouvelle évaluation collaborateur</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-slate-600 mb-1">Collaborateur *</label>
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
              <label className="block text-xs font-medium text-slate-600 mb-1">Période *</label>
              <input
                required
                value={reviewPeriod}
                onChange={(e) => setReviewPeriod(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Note (/ 5)</label>
              <input
                type="number"
                step="0.1"
                min="0"
                max="5"
                value={overallScore}
                onChange={(e) => setOverallScore(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Points forts</label>
              <input
                placeholder="Autonomie, qualité..."
                value={strengths}
                onChange={(e) => setStrengths(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-lg cursor-pointer"
            >
              Enregistrer l'évaluation
            </button>
          </div>
        </form>
      )}

      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
            <tr>
              <th className="px-6 py-3 font-medium">Collaborateur</th>
              <th className="px-6 py-3 font-medium">Période</th>
              <th className="px-6 py-3 font-medium">Évaluateur</th>
              <th className="px-6 py-3 font-medium">Note</th>
              <th className="px-6 py-3 font-medium">Statut</th>
              <th className="px-6 py-3 font-medium text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {evaluations.map((ev) => (
              <tr key={ev.id} className="hover:bg-slate-50">
                <td className="px-6 py-3.5 font-medium text-slate-900">{ev.employeeFullName}</td>
                <td className="px-6 py-3.5 text-slate-600">{ev.reviewPeriod}</td>
                <td className="px-6 py-3.5 text-slate-600">{ev.evaluatorFullName}</td>
                <td className="px-6 py-3.5 font-bold text-indigo-600">{ev.overallScore ?? '—'} / 5</td>
                <td className="px-6 py-3.5 font-semibold text-slate-700">{ev.status}</td>
                <td className="px-6 py-3.5 text-right">
                  {ev.status === 'SUBMITTED' && (
                    <button
                      onClick={() => handleAcknowledge(ev.id)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 hover:underline cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Accuser réception
                    </button>
                  )}
                </td>
              </tr>
            ))}
            {evaluations.length === 0 && (
              <tr>
                <td colSpan={6} className="px-6 py-6 text-center text-slate-400">
                  Aucune évaluation enregistrée.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}