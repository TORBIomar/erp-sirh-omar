import { useEffect, useState, type FormEvent } from 'react';
import { Building2, Briefcase, Plus, Trash2, Pencil, X } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import type { Department, Position } from '../types/sirh';

export default function DepartmentsPage() {
  const { hasAnyRole } = useAuth();
  const canManage = hasAnyRole('ROLE_ADMIN', 'ROLE_HR_DIRECTOR', 'ROLE_HR_MANAGER');
  const canDelete = hasAnyRole('ROLE_ADMIN', 'ROLE_HR_DIRECTOR');

  const [departments, setDepartments] = useState<Department[]>([]);
  const [positions, setPositions] = useState<Position[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [deptCode, setDeptCode] = useState('');
  const [deptName, setDeptName] = useState('');
  const [deptDesc, setDeptDesc] = useState('');

  const [posCode, setPosCode] = useState('');
  const [posTitle, setPosTitle] = useState('');
  const [posDeptId, setPosDeptId] = useState('');
  const [posMin, setPosMin] = useState('');
  const [posMax, setPosMax] = useState('');
  // Poste en cours de modification (null = création)
  const [editingPos, setEditingPos] = useState<Position | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const deptRes = await api.get<Department[]>('/departments');
      setDepartments(deptRes.data);
      if (deptRes.data.length > 0 && !posDeptId) {
        setPosDeptId(String(deptRes.data[0].id));
      }
      try {
        const posRes = await api.get<Position[]>('/departments/positions');
        setPositions(posRes.data);
      } catch {
        const posRes = await api.get<Position[]>('/positions');
        setPositions(posRes.data);
      }
    } catch {
      setError('Impossible de charger les départements et postes.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateDepartment = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/departments', {
        code: deptCode.toUpperCase(),
        name: deptName,
        description: deptDesc || null,
      });
      setDeptCode('');
      setDeptName('');
      setDeptDesc('');
      await loadData();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Erreur lors de la création du département.');
    }
  };

  const handleDeleteDepartment = async (id: number) => {
    if (!confirm('Supprimer ce département ?')) return;
    try {
      await api.delete(`/departments/${id}`);
      await loadData();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Suppression impossible (département lié à des employés/postes).');
    }
  };

  const resetPositionForm = () => {
    setEditingPos(null);
    setPosCode('');
    setPosTitle('');
    setPosMin('');
    setPosMax('');
  };

  const startEditPosition = (p: Position) => {
    setEditingPos(p);
    setPosCode(p.code);
    setPosTitle(p.title);
    setPosDeptId(String(p.departmentId));
    setPosMin(p.baseSalaryMin != null ? String(p.baseSalaryMin) : '');
    setPosMax(p.baseSalaryMax != null ? String(p.baseSalaryMax) : '');
    setError('');
  };

  const handleSubmitPosition = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (posMin && posMax && Number(posMin) > Number(posMax)) {
      setError('Le salaire minimum doit être inférieur ou égal au salaire maximum.');
      return;
    }
    const payload = {
      code: posCode.toUpperCase(),
      title: posTitle,
      departmentId: Number(posDeptId),
      baseSalaryMin: posMin ? Number(posMin) : null,
      baseSalaryMax: posMax ? Number(posMax) : null,
      description: editingPos?.description ?? null,
    };
    try {
      if (editingPos) {
        await api.put(`/positions/${editingPos.id}`, payload);
      } else {
        await api.post('/positions', payload);
      }
      resetPositionForm();
      await loadData();
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
          (editingPos ? 'Erreur lors de la mise à jour du poste.' : 'Erreur lors de la création du poste.')
      );
    }
  };

  const handleDeletePosition = async (p: Position) => {
    if (!confirm(`Supprimer le poste « ${p.title} » ?`)) return;
    setError('');
    try {
      await api.delete(`/positions/${p.id}`);
      if (editingPos?.id === p.id) resetPositionForm();
      await loadData();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Suppression impossible (poste occupé par des employés ou lié à des offres).');
    }
  };

  if (loading) return <div className="text-sm text-slate-500">Chargement de la structure organisationnelle...</div>;

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Départements & Postes</h2>
        <p className="text-sm text-slate-500 mt-1">Organisation hiérarchique et référentiel des métiers</p>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-700">{error}</div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {canManage && (
          <form onSubmit={handleCreateDepartment} className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-4 h-fit">
            <div className="flex items-center gap-2 text-slate-900 font-semibold">
              <Building2 className="w-5 h-5 text-indigo-600" />
              <h3>Nouveau département</h3>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Code *</label>
              <input
                required
                placeholder="ex: RH, FIN, OPS"
                value={deptCode}
                onChange={(e) => setDeptCode(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Intitulé *</label>
              <input
                required
                placeholder="ex: Ressources Humaines"
                value={deptName}
                onChange={(e) => setDeptName(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Description</label>
              <input
                placeholder="Missions principales..."
                value={deptDesc}
                onChange={(e) => setDeptDesc(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <button
              type="submit"
              className="w-full flex items-center justify-center gap-2 py-2 px-4 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-lg cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Ajouter le département
            </button>
          </form>
        )}

        <div className={`${canManage ? 'lg:col-span-2' : 'lg:col-span-3'} bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden`}>
          <div className="px-6 py-4 border-b border-slate-200 font-semibold text-slate-900">
            Liste des départements ({departments.length})
          </div>
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-6 py-3 font-medium">Code</th>
                <th className="px-6 py-3 font-medium">Nom</th>
                <th className="px-6 py-3 font-medium">Manager</th>
                <th className="px-6 py-3 font-medium">Description</th>
                {canManage && <th className="px-6 py-3 text-right font-medium">Action</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {departments.map((d) => (
                <tr key={d.id} className="hover:bg-slate-50">
                  <td className="px-6 py-3.5 font-mono text-xs font-semibold text-indigo-600">{d.code}</td>
                  <td className="px-6 py-3.5 font-medium text-slate-900">{d.name}</td>
                  <td className="px-6 py-3.5 text-slate-600">{d.managerFullName || '—'}</td>
                  <td className="px-6 py-3.5 text-slate-500">{d.description || '—'}</td>
                  {canManage && (
                    <td className="px-6 py-3.5 text-right">
                      {canDelete ? (
                        <button
                          onClick={() => handleDeleteDepartment(d.id)}
                          className="text-rose-500 hover:text-rose-700 p-1 cursor-pointer"
                          title="Supprimer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      ) : (
                        <span className="text-slate-300">—</span>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {canManage && (
          <form onSubmit={handleSubmitPosition} className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-4 h-fit">
            <div className="flex items-center gap-2 text-slate-900 font-semibold">
              <Briefcase className="w-5 h-5 text-indigo-600" />
              <h3 className="flex-1">{editingPos ? `Modifier ${editingPos.code}` : 'Nouveau poste'}</h3>
              {editingPos && (
                <button type="button" onClick={resetPositionForm} className="text-slate-400 hover:text-slate-600 cursor-pointer" title="Annuler">
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Département *</label>
              <select
                required
                value={posDeptId}
                onChange={(e) => setPosDeptId(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
              >
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.code} — {d.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Code *</label>
                <input
                  required
                  placeholder="DEV-JAVA"
                  value={posCode}
                  onChange={(e) => setPosCode(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Intitulé *</label>
                <input
                  required
                  placeholder="Ingénieur Backend"
                  value={posTitle}
                  onChange={(e) => setPosTitle(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Salaire Min (MAD)</label>
                <input
                  type="number"
                  placeholder="8000"
                  value={posMin}
                  onChange={(e) => setPosMin(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Salaire Max (MAD)</label>
                <input
                  type="number"
                  placeholder="16000"
                  value={posMax}
                  onChange={(e) => setPosMax(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
            </div>
            <button
              type="submit"
              className="w-full flex items-center justify-center gap-2 py-2 px-4 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-lg cursor-pointer"
            >
              {editingPos ? (
                <>
                  <Pencil className="w-4 h-4" /> Enregistrer les modifications
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4" /> Ajouter le poste
                </>
              )}
            </button>
          </form>
        )}

        <div className={`${canManage ? 'lg:col-span-2' : 'lg:col-span-3'} bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden`}>
          <div className="px-6 py-4 border-b border-slate-200 font-semibold text-slate-900">
            Référentiel des postes ({positions.length})
          </div>
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-6 py-3 font-medium">Code</th>
                <th className="px-6 py-3 font-medium">Poste</th>
                <th className="px-6 py-3 font-medium">Département</th>
                <th className="px-6 py-3 font-medium text-right">Fourchette salariale</th>
                {canManage && <th className="px-6 py-3 font-medium text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {positions.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50">
                  <td className="px-6 py-3.5 font-mono text-xs font-semibold text-indigo-600">{p.code}</td>
                  <td className="px-6 py-3.5 font-medium text-slate-900">{p.title}</td>
                  <td className="px-6 py-3.5 text-slate-600">{p.departmentName}</td>
                  <td className="px-6 py-3.5 text-right text-slate-700">
                    {p.baseSalaryMin || p.baseSalaryMax
                      ? `${p.baseSalaryMin ?? '—'} - ${p.baseSalaryMax ?? '—'} MAD`
                      : 'Non définie'}
                  </td>
                  {canManage && (
                    <td className="px-6 py-3.5 text-right whitespace-nowrap">
                      <button
                        onClick={() => startEditPosition(p)}
                        className="text-slate-500 hover:text-indigo-600 p-1 cursor-pointer"
                        title="Modifier"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      {canDelete && (
                        <button
                          onClick={() => handleDeletePosition(p)}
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
              {positions.length === 0 && (
                <tr>
                  <td colSpan={canManage ? 5 : 4} className="px-6 py-6 text-center text-slate-400">
                    Aucun poste enregistré pour le moment.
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