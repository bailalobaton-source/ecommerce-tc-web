// src/stores/authStore.ts
import { persistentAtom } from '@nanostores/persistent';

export interface UserAuth {
  id: string; // UUID
  googleId?: string | null;
  nombre: string;
  apellidos: string;
  correo: string;
  telefono?: string | null;
  status?: 'active' | 'disabled' | 'bloqued';
  emailVerified?: boolean;
}

export interface AuthSession {
  token: string;
  user: UserAuth;
}

export const $authSession = persistentAtom<AuthSession | null>('tc_user_auth_v1', null, {
  encode: JSON.stringify,
  decode: (value) => {
    try {
      const parsed = JSON.parse(value);
      if (parsed && typeof parsed.token === 'string' && parsed.user?.correo) {
        return parsed as AuthSession;
      }
      return null;
    } catch {
      return null;
    }
  },
});

export function guardarSesionUsuario(session: AuthSession) {
  $authSession.set(session);
}

export function actualizarUsuarioSesion(parcial: Partial<UserAuth>) {
  const actual = $authSession.get();
  if (!actual) return;

  $authSession.set({
    ...actual,
    user: {
      ...actual.user,
      ...parcial,
    },
  });
}

export function cerrarSesionUsuario() {
  $authSession.set(null);
}

export function obtenerTokenUsuario(): string | null {
  return $authSession.get()?.token ?? null;
}
