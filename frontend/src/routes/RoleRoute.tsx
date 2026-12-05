import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { canAccess, firstAllowedPath } from '../config/access';

/**
 * Bloque l'accès direct (URL tapée, favori) aux écrans non autorisés
 * pour le rôle courant et redirige vers le premier écran permis.
 */
export default function RoleRoute({ path }: { path: string }) {
  const { user } = useAuth();
  const location = useLocation();

  if (!canAccess(path, user?.roles)) {
    const target = firstAllowedPath(user?.roles);
    if (target === location.pathname) return <Outlet />;
    return <Navigate to={target} replace />;
  }
  return <Outlet />;
}
