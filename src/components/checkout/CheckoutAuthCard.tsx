import { useEffect, useState } from 'react';
import { guardarSesionUsuario } from '../../stores/authStore';
import EfectoHover from '../ui/EfectoHover';
import { AUTH_BASE_URL, type AuthTab } from './checkout.utils';

interface CheckoutAuthCardProps {
  initialError?: string;
}

export default function CheckoutAuthCard({ initialError = '' }: CheckoutAuthCardProps) {
  const [authTab, setAuthTab] = useState<AuthTab>('login');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState(initialError);
  const [loginForm, setLoginForm] = useState({ correo: '', password: '' });
  const [signupForm, setSignupForm] = useState({
    nombre: '',
    apellidos: '',
    correo: '',
    telefono: '',
    password: '',
  });

  useEffect(() => {
    if (initialError) setAuthError(initialError);
  }, [initialError]);

  const handleGoogleLogin = () => {
    localStorage.setItem('tc_auth_redirect', '/checkout');
    window.location.href = `${AUTH_BASE_URL}/google`;
  };

  const handleInlineLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');

    const correo = loginForm.correo.trim().toLowerCase();
    if (!correo || !loginForm.password) {
      setAuthError('Ingresa tu correo y contraseña.');
      return;
    }

    setAuthLoading(true);
    try {
      const res = await fetch(`${AUTH_BASE_URL}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ correo, password: loginForm.password }),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(data.message || 'Credenciales incorrectas.');
      }

      guardarSesionUsuario({
        token: data.token,
        user: {
          id: data.user.id,
          googleId: data.user.googleId ?? null,
          nombre: data.user.nombre,
          apellidos: data.user.apellidos,
          correo: data.user.correo,
          telefono: data.user.telefono ?? '',
          status: data.user.status,
          emailVerified: data.user.emailVerified,
        },
      });

      if (data.user.emailVerified !== true) {
        window.location.replace('/verificar-correo?redirect=/checkout');
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'No pudimos iniciar sesión.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleInlineSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');

    const nombre = signupForm.nombre.trim();
    const apellidos = signupForm.apellidos.trim();
    const correo = signupForm.correo.trim().toLowerCase();
    const telefono = signupForm.telefono.trim();

    if (!nombre || !apellidos || !correo.includes('@')) {
      setAuthError('Completa tus nombres, apellidos y un correo válido.');
      return;
    }

    if (signupForm.password.length < 6) {
      setAuthError('La contraseña debe tener al menos 6 caracteres.');
      return;
    }

    setAuthLoading(true);
    try {
      const res = await fetch(`${AUTH_BASE_URL}/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nombre,
          apellidos,
          correo,
          telefono,
          password: signupForm.password,
        }),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(data.message || 'No se pudo crear tu cuenta.');
      }

      guardarSesionUsuario({
        token: data.token,
        user: {
          id: data.user.id,
          googleId: data.user.googleId ?? null,
          nombre: data.user.nombre,
          apellidos: data.user.apellidos,
          correo: data.user.correo,
          telefono: data.user.telefono ?? '',
          status: data.user.status,
          emailVerified: data.user.emailVerified,
        },
      });

      if (data.user.emailVerified !== true) {
        window.location.replace('/verificar-correo?redirect=/checkout');
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'No pudimos registrar tu cuenta.');
    } finally {
      setAuthLoading(false);
    }
  };

  return (
    <section className="rounded-3xl border border-pink-100/80 bg-white p-6 shadow-[0_12px_40px_rgba(230,32,107,0.08)] sm:p-8">
      <div className="mb-5">
        <span className="text-[11px] font-extrabold tracking-wide text-[#e6206b] uppercase">
          Paso 1 de 2
        </span>
        <h2 className="mt-1 text-xl font-extrabold text-[#2d2a4a]">Identifícate para continuar</h2>
        <p className="mt-1 text-xs font-semibold text-gray-500">
          Tus archivos quedarán guardados para siempre en tu cuenta de Team Crafter.
        </p>
      </div>

      <button
        type="button"
        onClick={handleGoogleLogin}
        className="flex w-full cursor-pointer items-center justify-center gap-3 rounded-2xl border-2 border-slate-200 bg-white px-5 py-3.5 text-sm font-extrabold text-[#2d2a4a] shadow-2xs transition-all hover:-translate-y-0.5 hover:border-pink-200 hover:bg-pink-50/30"
      >
        <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="#4285F4"
            d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.44a5.5 5.5 0 0 1-2.39 3.61v3h3.87c2.26-2.08 3.57-5.15 3.57-8.64Z"
          />
          <path
            fill="#34A853"
            d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.28v3.1A12 12 0 0 0 12 24Z"
          />
          <path
            fill="#FBBC05"
            d="M5.28 14.29a7.2 7.2 0 0 1 0-4.58v-3.1H1.28a12 12 0 0 0 0 10.78l4-3.1Z"
          />
          <path
            fill="#EA4335"
            d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.61l4 3.1c.95-2.84 3.6-4.96 6.72-4.96Z"
          />
        </svg>
        <span>Continuar con Google</span>
      </button>

      <div className="my-5 flex items-center gap-3">
        <div className="h-px flex-1 bg-pink-100" />
        <span className="text-[11px] font-extrabold tracking-wide text-gray-400 uppercase">
          o con tu correo
        </span>
        <div className="h-px flex-1 bg-pink-100" />
      </div>

      <div className="mb-4 grid grid-cols-2 gap-1.5 rounded-2xl bg-slate-100/80 p-1">
        <button
          type="button"
          onClick={() => {
            setAuthTab('login');
            setAuthError('');
          }}
          className={`cursor-pointer rounded-xl py-2.5 text-xs font-extrabold transition-all ${
            authTab === 'login'
              ? 'bg-white text-[#e6206b] shadow-2xs'
              : 'text-gray-500 hover:text-[#2d2a4a]'
          }`}
        >
          Ya tengo cuenta
        </button>
        <button
          type="button"
          onClick={() => {
            setAuthTab('signup');
            setAuthError('');
          }}
          className={`cursor-pointer rounded-xl py-2.5 text-xs font-extrabold transition-all ${
            authTab === 'signup'
              ? 'bg-white text-[#e6206b] shadow-2xs'
              : 'text-gray-500 hover:text-[#2d2a4a]'
          }`}
        >
          Crear cuenta
        </button>
      </div>

      {authTab === 'login' ? (
        <form onSubmit={handleInlineLogin} className="space-y-3.5">
          <div>
            <label
              htmlFor="co-login-correo"
              className="mb-1 block text-xs font-extrabold text-[#2d2a4a]"
            >
              Correo electrónico
            </label>
            <input
              id="co-login-correo"
              type="email"
              required
              value={loginForm.correo}
              onChange={(e) => setLoginForm((prev) => ({ ...prev, correo: e.target.value }))}
              placeholder="tucorreo@gmail.com"
              className="w-full rounded-2xl border border-pink-100 bg-slate-50/70 px-4 py-3 text-sm font-semibold text-gray-700 placeholder:font-normal placeholder:text-gray-400 focus:border-[#ff4b8b] focus:bg-white focus:ring-4 focus:ring-pink-100 focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="co-login-password"
              className="mb-1 block text-xs font-extrabold text-[#2d2a4a]"
            >
              Contraseña
            </label>
            <input
              id="co-login-password"
              type="password"
              required
              value={loginForm.password}
              onChange={(e) => setLoginForm((prev) => ({ ...prev, password: e.target.value }))}
              placeholder="••••••••"
              className="w-full rounded-2xl border border-pink-100 bg-slate-50/70 px-4 py-3 text-sm font-semibold text-gray-700 placeholder:font-normal placeholder:text-gray-400 focus:border-[#ff4b8b] focus:bg-white focus:ring-4 focus:ring-pink-100 focus:outline-none"
            />
          </div>

          {authError && (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-bold text-rose-600">
              {authError}
            </div>
          )}

          <button
            type="submit"
            disabled={authLoading}
            className="group relative flex w-full cursor-pointer items-center justify-center rounded-2xl bg-linear-to-r from-[#e6206b] via-[#ff4b8b] to-[#e6206b] bg-size-[200%_auto] px-6 py-3.5 text-sm font-extrabold text-white shadow-md shadow-pink-200/80 transition-all hover:-translate-y-0.5 hover:bg-right disabled:cursor-not-allowed disabled:opacity-60"
          >
            <EfectoHover tipo="estrellas" conDestello roundedClass="rounded-2xl" />
            <span className="relative z-10">
              {authLoading ? 'Ingresando...' : 'Ingresar y continuar'}
            </span>
          </button>
        </form>
      ) : (
        <form onSubmit={handleInlineSignup} className="space-y-3.5">
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <input
              type="text"
              required
              placeholder="Nombres *"
              value={signupForm.nombre}
              onChange={(e) => setSignupForm((prev) => ({ ...prev, nombre: e.target.value }))}
              className="w-full rounded-2xl border border-pink-100 bg-slate-50/70 px-4 py-3 text-sm font-semibold text-gray-700 placeholder:font-normal placeholder:text-gray-400 focus:border-[#ff4b8b] focus:bg-white focus:ring-4 focus:ring-pink-100 focus:outline-none"
            />
            <input
              type="text"
              required
              placeholder="Apellidos *"
              value={signupForm.apellidos}
              onChange={(e) => setSignupForm((prev) => ({ ...prev, apellidos: e.target.value }))}
              className="w-full rounded-2xl border border-pink-100 bg-slate-50/70 px-4 py-3 text-sm font-semibold text-gray-700 placeholder:font-normal placeholder:text-gray-400 focus:border-[#ff4b8b] focus:bg-white focus:ring-4 focus:ring-pink-100 focus:outline-none"
            />
          </div>
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <input
              type="email"
              required
              placeholder="Correo electrónico *"
              value={signupForm.correo}
              onChange={(e) => setSignupForm((prev) => ({ ...prev, correo: e.target.value }))}
              className="w-full rounded-2xl border border-pink-100 bg-slate-50/70 px-4 py-3 text-sm font-semibold text-gray-700 placeholder:font-normal placeholder:text-gray-400 focus:border-[#ff4b8b] focus:bg-white focus:ring-4 focus:ring-pink-100 focus:outline-none"
            />
            <input
              type="tel"
              placeholder="WhatsApp (Opcional)"
              value={signupForm.telefono}
              onChange={(e) => setSignupForm((prev) => ({ ...prev, telefono: e.target.value }))}
              className="w-full rounded-2xl border border-pink-100 bg-slate-50/70 px-4 py-3 text-sm font-semibold text-gray-700 placeholder:font-normal placeholder:text-gray-400 focus:border-[#ff4b8b] focus:bg-white focus:ring-4 focus:ring-pink-100 focus:outline-none"
            />
          </div>
          <input
            type="password"
            required
            minLength={6}
            placeholder="Contraseña (mínimo 6 caracteres) *"
            value={signupForm.password}
            onChange={(e) => setSignupForm((prev) => ({ ...prev, password: e.target.value }))}
            className="w-full rounded-2xl border border-pink-100 bg-slate-50/70 px-4 py-3 text-sm font-semibold text-gray-700 placeholder:font-normal placeholder:text-gray-400 focus:border-[#ff4b8b] focus:bg-white focus:ring-4 focus:ring-pink-100 focus:outline-none"
          />

          <p className="text-[11px] font-semibold text-gray-400">
            Te enviaremos un enlace para validar tu correo antes de completar el pago.
          </p>

          {authError && (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-bold text-rose-600">
              {authError}
            </div>
          )}

          <button
            type="submit"
            disabled={authLoading}
            className="group relative flex w-full cursor-pointer items-center justify-center rounded-2xl bg-linear-to-r from-[#e6206b] via-[#ff4b8b] to-[#e6206b] bg-size-[200%_auto] px-6 py-3.5 text-sm font-extrabold text-white shadow-md shadow-pink-200/80 transition-all hover:-translate-y-0.5 hover:bg-right disabled:cursor-not-allowed disabled:opacity-60"
          >
            <EfectoHover tipo="corazones" conDestello roundedClass="rounded-2xl" />
            <span className="relative z-10">
              {authLoading ? 'Creando cuenta...' : 'Crear cuenta y continuar'}
            </span>
          </button>
        </form>
      )}
    </section>
  );
}
