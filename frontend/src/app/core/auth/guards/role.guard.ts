import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { Auth } from '../auth';

/**
 * Functional Guard que restringe el acceso a una ruta según los roles autorizados.
 * Si el usuario no está autenticado redirige a /login; si no tiene ninguno de los roles
 * requeridos redirige a /dashboard.
 */
export function roleGuard(...allowedRoles: string[]): CanActivateFn {
  return () => {
    const auth = inject(Auth);
    const router = inject(Router);

    if (!auth.isAuthenticated) {
      return router.createUrlTree(['/login']);
    }

    if (allowedRoles.length === 0 || auth.hasAnyRole(...allowedRoles)) {
      return true;
    }

    return router.createUrlTree(['/dashboard']);
  };
}
