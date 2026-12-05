import { useEffect, useState, type FormEvent } from 'react';
import { GraduationCap, Plus, Users, UserPlus, X, CheckCircle2 } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import type { Employee, Training, TrainingEnrollment } from '../types/sirh';

const enrollBadge: Record<TrainingEnrollment['status'], string> = {
  ENROLLED: 'bg-sky-50 text-sky-700 border-sky-200',
  COMPLETED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  DROPPED: 'bg-slate-100 text-slate-600 border-slate-200',
};

const enrollLabel: Record<TrainingEnrollment['status'], string> = {
  ENROLLED: 'Inscrit',
  COMPLETED: 'Terminé',
  DROPPED: 'Abandon',
};

export default function TrainingsPage() {
  const { hasAnyRole } = useAuth();
  const canManage = hasAnyRole('ROLE_ADMIN', 'ROLE_HR_DIRECTOR', 'ROLE_HR_MANAGER');
  const canEnroll = hasAnyRole('ROLE_ADMIN', 'ROLE_HR_DIRECTOR', 'ROLE_HR_MANAGER', 'ROLE_MANAGER');

  const [trainings, setTrainings] = useState<Training[]>([]);
  const [title, setTitle] = useState('');
  const [trainer, setTrainer] = useState('');
  const [category, setCategory] = useState('Technique');
  const [startDate, setStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [endDate, setEndDate] = useState(new Date().toISOString().slice(0, 10));

  const [maxParticipants, setMaxParticipants] = useState('20');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  // Inscriptions
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [selected, setSelected] = useState<Training | null>(null);
  const [enrollments, setEnrollments] = useState<TrainingEnrollment[]>([]);
  const [enrollEmployeeId, setEnrollEmployeeId] = useState('');
  const [myTrainings, setMyTrainings] = useState<TrainingEnrollment[]>([]);

  const loadTrainings = async () => {
    try {
      const res = await api.get<Training[]>('/trainings');
      setTrainings(res.data);
    } catch {
      setError('Impossible de charger les formations.');
    }
  };

  useEffect(() => {
    loadTrainings();
    api.get<TrainingEnrollment[]>('/trainings/me').then((r) => setMyTrainings(r.data)).catch(() => {});
    if (canEnroll) {
      api.get<Employee[]>('/employees').then((r) => setEmployees(r.data)).catch(() => {});
    }
  }, []);

  const flash = (text: string) => {
    setError('');
    setMessage(text);
  };

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      await api.post('/trainings', {
        title,
        trainer,
        category,
        startDate,
        endDate,
        maxParticipants: maxParticipants ? Number(maxParticipants) : null,
      });
      setTitle('');
      setTrainer('');
      flash('Formation ajoutée au catalogue.');
      await loadTrainings();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Erreur lors de la création de la formation.');
    }
  };

  const loadEnrollments = async (t: Training) => {
    try {
      const res = await api.get<TrainingEnrollment[]>(`/trainings/${t.id}/enrollments`);
      setEnrollments(res.data);
    } catch {
      setEnrollments([]);
      setError('Impossible de charger les participants.');
    }
  };

  const openParticipants = async (t: Training) => {
    setSelected(t);
    setEnrollEmployeeId('');
    await loadEnrollments(t);
  };

  const handleEnroll = async (e: FormEvent) => {
    e.preventDefault();
    if (!selected || !enrollEmployeeId) return;
    setError('');
    setMessage('');
    try {
      const res = await api.post<TrainingEnrollment>(`/trainings/${selected.id}/enroll/${enrollEmployeeId}`);
      setEnrollEmployeeId('');
      flash(`${res.data.employeeFullName} inscrit(e) à « ${selected.title} ».`);
      await loadEnrollments(selected);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Inscription impossible.');
    }
  };

  const handleEnrollmentStatus = async (en: TrainingEnrollment, status: TrainingEnrollment['status']) => {
    let params: Record<string, string> = { status };
    if (status === 'COMPLETED') {
      const score = prompt(`Note obtenue par ${en.employeeFullName} (optionnel) :`, en.score != null ? String(en.score) : '');
      if (score === null) return;
      if (score.trim()) params = { ...params, score: score.trim().replace(',', '.') };
    }
    setError('');
    try {
      await api.patch(`/trainings/enrollments/${en.id}`, null, { params });
      if (selected) await loadEnrollments(selected);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Mise à jour impossible.');
    }
  };

  const enrolledIds = new Set(enrollments.map((en) => en.employeeId));
  const availableEmployees = employees.filter((emp) => !enrolledIds.has(emp.id) && emp.status !== 'TERMINATED');
  const isFull = selected?.maxParticipants != null && enrollments.length >= selected.maxParticipants;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Catalogue des Formations</h2>
        <p className="text-sm text-slate-500 mt-1">Plan de développement des compétences et sessions internes</p>
      </div>

      {message && <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-700">{message}</div>}
      {error && <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-700">{error}</div>}

      {canManage && (
        <form onSubmit={handleCreate} className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center gap-2 font-semibold text-slate-900">
            <GraduationCap className="w-5 h-5 text-indigo-600" />
            <h3>Planifier une session de formation</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-6 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-slate-600 mb-1">Intitulé *</label>
              <input
                required
                placeholder="ex: Architecture Microservices Spring Boot"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Formateur</label>
              <input
                placeholder="Cabinet / Interne"
                value={trainer}
                onChange={(e) => setTrainer(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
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
              <label className="block text-xs font-medium text-slate-600 mb-1">Fin *</label>
              <input
                type="date"
                required
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Places max</label>
              <input
                type="number"
                min="1"
                value={maxParticipants}
                onChange={(e) => setMaxParticipants(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              className="flex items-center gap-2 px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-lg cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Ajouter au catalogue
            </button>
          </div>
        </form>
      )}

      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
            <tr>
              <th className="px-6 py-3 font-medium">Formation</th>
              <th className="px-6 py-3 font-medium">Catégorie</th>
              <th className="px-6 py-3 font-medium">Formateur</th>
              <th className="px-6 py-3 font-medium">Dates</th>
              <th className="px-6 py-3 font-medium">Statut</th>
              {canEnroll && <th className="px-6 py-3 font-medium text-right">Participants</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {trainings.map((t) => (
              <tr key={t.id} className="hover:bg-slate-50">
                <td className="px-6 py-3.5 font-medium text-slate-900">{t.title}</td>
                <td className="px-6 py-3.5 text-slate-600">{t.category || '—'}</td>
                <td className="px-6 py-3.5 text-slate-600">{t.trainer || '—'}</td>
                <td className="px-6 py-3.5 text-slate-600">
                  {t.startDate} → {t.endDate}
                </td>
                <td className="px-6 py-3.5 font-semibold text-indigo-600">{t.status}</td>
                {canEnroll && (
                  <td className="px-6 py-3.5 text-right">
                    <button
                      onClick={() => openParticipants(t)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:underline cursor-pointer"
                    >
                      <Users className="w-4 h-4" /> Gérer
                    </button>
                  </td>
                )}
              </tr>
            ))}
            {trainings.length === 0 && (
              <tr>
                <td colSpan={canEnroll ? 6 : 5} className="px-6 py-6 text-center text-slate-400">
                  Aucune formation planifiée.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {selected && canEnroll && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
            <h3 className="font-semibold text-slate-900">
              Participants — {selected.title} ({enrollments.length}
              {selected.maxParticipants != null ? ` / ${selected.maxParticipants}` : ''})
            </h3>
            <button onClick={() => setSelected(null)} className="text-slate-400 hover:text-slate-600 cursor-pointer" title="Fermer">
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handleEnroll} className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex flex-wrap items-end gap-3">
            <div className="flex-1 min-w-64">
              <label className="block text-xs font-medium text-slate-600 mb-1">Inscrire un collaborateur</label>
              <select
                required
                value={enrollEmployeeId}
                onChange={(e) => setEnrollEmployeeId(e.target.value)}
                disabled={isFull}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white disabled:opacity-50"
              >
                <option value="">{isFull ? 'Capacité maximale atteinte' : '-- Sélectionner un employé --'}</option>
                {availableEmployees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.matricule} — {emp.firstName} {emp.lastName}
                    {emp.departmentName ? ` (${emp.departmentName})` : ''}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="submit"
              disabled={isFull || !enrollEmployeeId}
              className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-lg cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <UserPlus className="w-4 h-4" /> Inscrire
            </button>
          </form>

          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-6 py-3 font-medium">Collaborateur</th>
                <th className="px-6 py-3 font-medium">Statut</th>
                <th className="px-6 py-3 font-medium">Note</th>
                {canManage && <th className="px-6 py-3 font-medium text-right">Suivi</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {enrollments.map((en) => (
                <tr key={en.id} className="hover:bg-slate-50">
                  <td className="px-6 py-3.5 font-medium text-slate-900">{en.employeeFullName}</td>
                  <td className="px-6 py-3.5">
                    <span className={`px-2.5 py-0.5 text-xs font-semibold rounded-full border ${enrollBadge[en.status]}`}>
                      {enrollLabel[en.status]}
                    </span>
                  </td>
                  <td className="px-6 py-3.5 text-slate-700">{en.score ?? '—'}</td>
                  {canManage && (
                    <td className="px-6 py-3.5 text-right space-x-3 whitespace-nowrap">
                      {en.status !== 'COMPLETED' && (
                        <button
                          onClick={() => handleEnrollmentStatus(en, 'COMPLETED')}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 hover:underline cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" /> Terminé
                        </button>
                      )}
                      {en.status === 'ENROLLED' && (
                        <button
                          onClick={() => handleEnrollmentStatus(en, 'DROPPED')}
                          className="text-xs font-semibold text-slate-500 hover:underline cursor-pointer"
                        >
                          Abandon
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              ))}
              {enrollments.length === 0 && (
                <tr>
                  <td colSpan={canManage ? 4 : 3} className="px-6 py-6 text-center text-slate-400">
                    Aucun participant inscrit pour le moment.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {myTrainings.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 font-semibold text-slate-900">Mes formations</div>
          <ul className="divide-y divide-slate-200 text-sm">
            {myTrainings.map((en) => (
              <li key={en.id} className="px-6 py-3 flex items-center justify-between">
                <span className="font-medium text-slate-900">{en.trainingTitle}</span>
                <span className="flex items-center gap-3">
                  {en.score != null && <span className="text-slate-600">Note : {en.score}</span>}
                  <span className={`px-2.5 py-0.5 text-xs font-semibold rounded-full border ${enrollBadge[en.status]}`}>
                    {enrollLabel[en.status]}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}