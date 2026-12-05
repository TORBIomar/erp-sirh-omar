import { useEffect, useState } from 'react';
import { LogIn, LogOut } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import type { Attendance, AttendanceStatus } from '../types/sirh';

const attBadge: Record<AttendanceStatus, string> = {
  PRESENT: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  LATE: 'bg-amber-50 text-amber-700 border-amber-200',
  REMOTE: 'bg-sky-50 text-sky-700 border-sky-200',
  ON_LEAVE: 'bg-purple-50 text-purple-700 border-purple-200',
  ABSENT: 'bg-rose-50 text-rose-700 border-rose-200',
};

export default function AttendancesPage() {
  const { hasAnyRole } = useAuth();
  const canViewAll = hasAnyRole('ROLE_ADMIN', 'ROLE_HR_DIRECTOR', 'ROLE_HR_MANAGER', 'ROLE_MANAGER');

  const [records, setRecords] = useState<Attendance[]>([]);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().slice(0, 10));
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const loadData = async () => {
    try {
      if (canViewAll) {
        const res = await api.get<Attendance[]>(`/attendances?date=${selectedDate}`);
        setRecords(res.data);
      } else {
        const res = await api.get<Attendance[]>('/attendances/me');
        setRecords(res.data);
      }
    } catch {
      setError('Impossible de charger les pointages.');
    }
  };

  useEffect(() => {
    loadData();
  }, [selectedDate]);

  const handleCheckIn = async (remote = false) => {
    setError('');
    setMessage('');
    try {
      await api.post('/attendances/check-in', remote ? { status: 'REMOTE', note: 'Télétravail' } : {});
      setMessage('Pointage d’entrée enregistré.');
      await loadData();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Erreur lors du pointage d’entrée.');
    }
  };

  const handleCheckOut = async () => {
    setError('');
    setMessage('');
    try {
      await api.post('/attendances/check-out');
      setMessage('Pointage de sortie enregistré.');
      await loadData();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Erreur lors du pointage de sortie.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Suivi des Présences</h2>
          <p className="text-sm text-slate-500 mt-1">Pointage quotidien, télétravail et calcul automatique des heures</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => handleCheckIn(false)}
            className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold rounded-lg cursor-pointer"
          >
            <LogIn className="w-4 h-4" /> Pointer Entrée
          </button>
          <button
            onClick={() => handleCheckIn(true)}
            className="flex items-center gap-2 px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold rounded-lg cursor-pointer"
          >
            <LogIn className="w-4 h-4" /> Télétravail
          </button>
          <button
            onClick={handleCheckOut}
            className="flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white text-sm font-semibold rounded-lg cursor-pointer"
          >
            <LogOut className="w-4 h-4" /> Pointer Sortie
          </button>
        </div>
      </div>

      {message && <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-700">{message}</div>}
      {error && <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-700">{error}</div>}

      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        {canViewAll && (
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <span className="font-semibold text-slate-900">Feuille de présence du jour</span>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="px-3 py-1.5 border border-slate-300 rounded-lg text-sm"
            />
          </div>
        )}

        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
            <tr>
              <th className="px-6 py-3 font-medium">Employé</th>
              <th className="px-6 py-3 font-medium">Date</th>
              <th className="px-6 py-3 font-medium">Entrée</th>
              <th className="px-6 py-3 font-medium">Sortie</th>
              <th className="px-6 py-3 font-medium">Heures travaillées</th>
              <th className="px-6 py-3 font-medium">Statut</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {records.map((a) => (
              <tr key={a.id} className="hover:bg-slate-50">
                <td className="px-6 py-3.5 font-medium text-slate-900">{a.employeeFullName}</td>
                <td className="px-6 py-3.5 text-slate-600">{a.workDate}</td>
                <td className="px-6 py-3.5 font-mono text-xs">{a.checkIn || '—'}</td>
                <td className="px-6 py-3.5 font-mono text-xs">{a.checkOut || '—'}</td>
                <td className="px-6 py-3.5 font-semibold text-slate-800">{a.workedHours} h</td>
                <td className="px-6 py-3.5">
                  <span className={`px-2.5 py-0.5 text-xs font-semibold rounded-full border ${attBadge[a.status]}`}>
                    {a.status}
                  </span>
                </td>
              </tr>
            ))}
            {records.length === 0 && (
              <tr>
                <td colSpan={6} className="px-6 py-6 text-center text-slate-400">
                  Aucun pointage enregistré pour cette date.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}