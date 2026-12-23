import { useEffect, useState } from 'react';
import { useStore } from '@nanostores/react';
import { API_URL } from '../../../api';
import { $authSession, cerrarSesionUsuario, guardarSesionUsuario } from '../../stores/authStore';
import EfectoHover from '../ui/EfectoHover';

const AUTH_BASE_URL = `${API_URL}/users`;

export default function LoginForm() {
  const session = useStore($authSession);
  const [mounted, setMounted] = useState<boolean>(false);
  const [redirectUrl, setRedirectUrl] = useState<string>('/');

  const [correo, setCorreo] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');

  useEffect(() => {
    setMounted(true);

    const params = new URLSearchParams(window.location.search);
    const next = params.get('redirect');
    // Quita `&& next !== '/mis-compras'` cuando crees la página /mis-compras
    if (next && next.startsWith('/') && !next.startsWith('//') && next !== '/mis-compras') {
      setRedirectUrl(next);
    }

    if (params.get('error') === 'google') {
      setError('No se pudo iniciar sesión con Google. Inténtalo nuevamente.');
    }
  }, []);

  const handleGoogleLogin = () => {
    localStorage.setItem('tc_auth_redirect', redirectUrl);
    window.location.href = `${AUTH_BASE_URL}/google`;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const correoLimpio = correo.trim().toLowerCase();

    if (!correoLimpio || !correoLimpio.includes('@')) {
      setError('Ingresa un correo electrónico válido.');
      return;
    }

    if (!password) {
      setError('Ingresa tu contraseña.');
      return;
    }

    setLoading(true);

    try {
      const res = await fetch(`${AUTH_BASE_URL}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          correo: correoLimpio,
          password,
        }),
      });

      const data = await res.json();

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

      window.location.href = redirectUrl;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos conectar con el servidor.');
    } finally {
      setLoading(false);
    }
  };

  const registroHref =
    redirectUrl !== '/' ? `/registro?redirect=${encodeURIComponent(redirectUrl)}` : '/registro';

  if (!mounted) {
    return (
      <div className="h-130 w-full animate-pulse rounded-3xl border border-pink-100 bg-white" />
    );
  }

  // Si ya tiene sesión activa
  if (session) {
    const nombreCompleto =
      [session.user.nombre, session.user.apellidos].filter(Boolean).join(' ') ||
      session.user.correo;

    return (
      <div className="rounded-3xl border border-pink-100/80 bg-white p-7 text-center font-['Quicksand'] shadow-[0_12px_40px_rgba(230,32,107,0.08)] sm:p-9">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-linear-to-br from-[#e6206b] to-[#ff4b8b] text-2xl font-extrabold text-white shadow-md shadow-pink-200">
          {nombreCompleto.charAt(0).toUpperCase()}
        </div>

        <h2 className="text-xl font-extrabold text-[#2d2a4a]">Ya iniciaste sesión</h2>
        <p className="mt-1 text-sm font-semibold text-gray-500">{nombreCompleto}</p>
        <p className="text-xs font-medium text-gray-400">{session.user.correo}</p>

        <div className="mt-6 space-y-2.5">
          <a
            href={redirectUrl}
            className="group relative flex w-full items-center justify-center rounded-2xl bg-linear-to-r from-[#e6206b] via-[#ff4b8b] to-[#e6206b] bg-size-[200%_auto] px-6 py-3.5 text-sm font-extrabold text-white shadow-md shadow-pink-200/80 transition-all hover:-translate-y-0.5 hover:bg-right"
          >
            <EfectoHover tipo="estrellas" conDestello roundedClass="rounded-2xl" />
            <span className="relative z-10">
              {redirectUrl === '/checkout' ? 'Continuar al checkout' : 'Ir al inicio'}
            </span>
          </a>

          <button
            type="button"
            onClick={cerrarSesionUsuario}
            className="w-full cursor-pointer rounded-2xl border border-pink-100 py-3 text-xs font-extrabold text-gray-500 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
          >
            Cerrar sesión y usar otra cuenta
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-3xl border border-pink-100/80 bg-white p-6 font-['Quicksand'] shadow-[0_12px_40px_rgba(230,32,107,0.08)] sm:p-8">
      <div className="mb-6 text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-pink-200/70 bg-pink-50 px-3 py-1 text-[11px] font-extrabold tracking-wide text-[#e6206b]">
          Bienvenido de vuelta
        </span>
        <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-[#2d2a4a] sm:text-3xl">
          Iniciar sesión
        </h1>
        <p className="mt-1.5 text-xs font-semibold text-gray-500 sm:text-sm">
          Accede a tus diseños comprados y finaliza tus pedidos más rápido
        </p>
      </div>

      {/* Botón Google */}
      <button
        type="button"
        onClick={handleGoogleLogin}
        className="flex w-full cursor-pointer items-center justify-center gap-3 rounded-2xl border-2 border-slate-200 bg-white px-5 py-3.5 text-sm font-extrabold text-[#2d2a4a] shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:border-pink-200 hover:bg-pink-50/30 hover:shadow-sm active:scale-[0.99]"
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

      {/* Divisor */}
      <div className="my-5 flex items-center gap-3">
        <div className="h-px flex-1 bg-pink-100" />
        <span className="text-[11px] font-extrabold tracking-wide text-gray-400 uppercase">
          o con tu correo
        </span>
        <div className="h-px flex-1 bg-pink-100" />
      </div>

      {/* Formulario */}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="login-correo"
            className="mb-1.5 block text-xs font-extrabold text-[#2d2a4a]"
          >
            Correo electrónico
          </label>
          <input
            id="login-correo"
            type="email"
            required
            autoComplete="email"
            value={correo}
            onChange={(e) => {
              setCorreo(e.target.value);
              if (error) setError('');
            }}
            placeholder="tucorreo@gmail.com"
            className="w-full rounded-2xl border border-pink-100 bg-slate-50/70 px-4 py-3 text-sm font-semibold text-gray-700 transition-all placeholder:font-normal placeholder:text-gray-400 focus:border-[#ff4b8b] focus:bg-white focus:ring-4 focus:ring-pink-100 focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="login-password"
            className="mb-1.5 block text-xs font-extrabold text-[#2d2a4a]"
          >
            Contraseña
          </label>
          <div className="relative">
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (error) setError('');
              }}
              placeholder="••••••••"
              className="w-full rounded-2xl border border-pink-100 bg-slate-50/70 py-3 pr-12 pl-4 text-sm font-semibold text-gray-700 transition-all placeholder:font-normal placeholder:text-gray-400 focus:border-[#ff4b8b] focus:bg-white focus:ring-4 focus:ring-pink-100 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
              className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer rounded-lg p-1.5 text-gray-400 transition-colors hover:bg-pink-50 hover:text-[#e6206b]"
            >
              {showPassword ? (
                <svg
                  className="h-4.5 w-4.5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M3.98 8.223A10.477 10.477 0 0 0 1.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.451 10.451 0 0 1 12 4.5c4.756 0 8.773 3.162 10.065 7.498a10.522 10.522 0 0 1-4.293 5.774M6.228 6.228 3 3m3.228 3.228 3.65 3.65m7.894 7.894L21 21m-3.228-3.228-3.65-3.65m0 0a3 3 0 1 0-4.243-4.243m4.242 4.242L9.88 9.88"
                  />
                </svg>
              ) : (
                <svg
                  className="h-4.5 w-4.5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M2.036 12.322a1.012 1.012 0 0 1 0-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178Z"
                  />
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z"
                  />
                </svg>
              )}
            </button>
          </div>
        </div>

        {error && (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-center text-xs font-bold text-rose-600">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="group relative flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-linear-to-r from-[#e6206b] via-[#ff4b8b] to-[#e6206b] bg-size-[200%_auto] px-6 py-3.5 text-sm font-extrabold text-white shadow-md shadow-pink-200/80 transition-all duration-300 hover:-translate-y-0.5 hover:bg-right hover:shadow-[0_14px_30px_-6px_rgba(230,32,107,0.55)] active:translate-y-0 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-70"
        >
          <EfectoHover tipo="estrellas" conDestello roundedClass="rounded-2xl" />
          <span className="relative z-10">{loading ? 'Ingresando...' : 'Iniciar sesión'}</span>
        </button>
      </form>

      <p className="mt-6 text-center text-xs font-semibold text-gray-500">
        ¿Aún no tienes cuenta?{' '}
        <a
          href={registroHref}
          className="font-extrabold text-[#e6206b] transition-colors hover:underline"
        >
          Regístrate gratis
        </a>
      </p>
    </div>
  );
}
