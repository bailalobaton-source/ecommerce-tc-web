import { useEffect, useRef, useState } from 'react';
import { useStore } from '@nanostores/react';
import { API_URL } from '../../../api';
import {
  $authSession,
  actualizarUsuarioSesion,
  cerrarSesionUsuario,
  guardarSesionUsuario,
} from '../../stores/authStore';
import EfectoHover from '../ui/EfectoHover';

const AUTH_BASE_URL = `${API_URL}/users`;
const COOLDOWN_SEGUNDOS = 60;

type PageMode = 'loading' | 'resend' | 'verify';
type VerifyStatus = 'verifying' | 'success' | 'error';

export default function VerificaCorreoCard() {
  const session = useStore($authSession);
  const [mode, setMode] = useState<PageMode>('loading');
  const [redirectUrl, setRedirectUrl] = useState('/');

  // Estado cuando llega con ?token=... desde el correo
  const [verifyStatus, setVerifyStatus] = useState<VerifyStatus>('verifying');
  const [verifyMessage, setVerifyMessage] = useState(
    'Espera un momento mientras confirmamos tu cuenta.'
  );
  const verifiedTokenRef = useRef<string | null>(null);

  // Estado cuando entra sin token (aviso + reenvío)
  const [resending, setResending] = useState(false);
  const [checking, setChecking] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [mensajeOk, setMensajeOk] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const validarToken = async (token: string) => {
    setVerifyStatus('verifying');
    setVerifyMessage('Espera un momento mientras confirmamos tu cuenta.');

    try {
      const res = await fetch(`${AUTH_BASE_URL}/verificar-correo/${encodeURIComponent(token)}`);
      const data = await res.json();

      if (!res.ok) {
        setVerifyStatus('error');
        setVerifyMessage(data.message || 'El enlace es inválido o ya fue utilizado.');
        return;
      }

      if (data.token && data.user) {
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
            emailVerified: true,
          },
        });
      } else {
        actualizarUsuarioSesion({ emailVerified: true });
      }

      setVerifyStatus('success');
      setVerifyMessage(
        'Tu cuenta ya está activa. Ahora puedes entrar a tu perfil, ver tus compras y realizar pedidos.'
      );
    } catch {
      setVerifyStatus('error');
      setVerifyMessage('No pudimos conectar con el servidor. Inténtalo de nuevo.');
    }
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tokenParam = params.get('token');
    const next = params.get('redirect');
    const safeNext = next && next.startsWith('/') && !next.startsWith('//') ? next : '/';

    setRedirectUrl(safeNext);

    if (tokenParam) {
      setMode('verify');
      // Evita doble llamada en React StrictMode (la 2da fallaría porque el 1er request limpia el token)
      if (verifiedTokenRef.current !== tokenParam) {
        verifiedTokenRef.current = tokenParam;
        void validarToken(tokenParam);
      }
    } else {
      setMode('resend');
    }
  }, []);

  // Redirecciones automáticas solo en modo aviso/reenvío
  useEffect(() => {
    if (mode !== 'resend') return;

    if (!session) {
      window.location.replace(
        redirectUrl !== '/' ? `/login?redirect=${encodeURIComponent(redirectUrl)}` : '/login'
      );
      return;
    }

    if (session.user.emailVerified === true) {
      window.location.replace(redirectUrl);
    }
  }, [mode, session, redirectUrl]);

  // Contador regresivo para reenvío
  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  const handleReenviar = async () => {
    if (!session || resending || cooldown > 0) return;

    setResending(true);
    setMensajeOk('');
    setErrorMsg('');

    try {
      const res = await fetch(`${AUTH_BASE_URL}/reenviar-verificacion`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${session.token}` },
      });

      const data = await res.json();

      if (res.status === 401) {
        cerrarSesionUsuario();
        return;
      }

      if (!res.ok) {
        throw new Error(data.message || 'No se pudo reenviar el correo.');
      }

      if (data.alreadyVerified) {
        actualizarUsuarioSesion({ emailVerified: true });
        return;
      }

      setMensajeOk(
        data.message ||
          `Enviamos un nuevo enlace a ${session.user.correo}. Revisa tu bandeja de entrada o spam.`
      );
      setCooldown(COOLDOWN_SEGUNDOS);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Ocurrió un error al reenviar el correo.');
    } finally {
      setResending(false);
    }
  };

  const handleComprobarEstado = async () => {
    if (!session || checking) return;

    setChecking(true);
    setMensajeOk('');
    setErrorMsg('');

    try {
      const res = await fetch(`${AUTH_BASE_URL}/estado-verificacion`, {
        headers: { Authorization: `Bearer ${session.token}` },
      });

      const data = await res.json();

      if (res.status === 401) {
        cerrarSesionUsuario();
        return;
      }

      if (!res.ok) {
        throw new Error(data.message || 'No pudimos verificar el estado de tu cuenta.');
      }

      if (data.user?.emailVerified === true) {
        actualizarUsuarioSesion({
          emailVerified: true,
          status: data.user.status,
        });
        return;
      }

      setErrorMsg(
        'Aún no detectamos tu correo validado. Abre el enlace que enviamos a tu correo (revisa también la carpeta de spam).'
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Error al consultar tu cuenta.');
    } finally {
      setChecking(false);
    }
  };

  // Skeleton inicial mientras detecta si hay ?token=
  if (mode === 'loading') {
    return (
      <div className="h-95 w-full animate-pulse rounded-3xl border border-pink-100 bg-white" />
    );
  }

  // MODO 1: Validando token desde el enlace del correo
  if (mode === 'verify') {
    return (
      <div className="rounded-3xl border border-pink-100/80 bg-white p-8 text-center font-['Quicksand'] shadow-[0_12px_40px_rgba(230,32,107,0.08)]">
        {verifyStatus === 'verifying' && (
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-pink-50 text-[#e6206b]">
            <svg className="h-8 w-8 animate-spin" viewBox="0 0 24 24" fill="none">
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
              />
            </svg>
          </div>
        )}

        {verifyStatus === 'success' && (
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-500">
            <svg
              className="h-9 w-9"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2.4}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
            </svg>
          </div>
        )}

        {verifyStatus === 'error' && (
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-50 text-rose-500">
            <svg
              className="h-8 w-8"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2.2}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
            </svg>
          </div>
        )}

        <h1 className="text-2xl font-extrabold text-[#2d2a4a]">
          {verifyStatus === 'verifying'
            ? 'Validando tu correo...'
            : verifyStatus === 'success'
              ? '¡Correo verificado!'
              : 'No pudimos validar tu correo'}
        </h1>

        <p className="mt-2 text-sm font-semibold text-gray-500">{verifyMessage}</p>

        {verifyStatus === 'success' && (
          <div className="mt-6">
            <a
              href={redirectUrl}
              className="inline-flex w-full items-center justify-center rounded-2xl bg-linear-to-r from-[#e6206b] to-[#ff4b8b] px-6 py-3.5 text-sm font-extrabold text-white shadow-md shadow-pink-200 transition-all hover:-translate-y-0.5"
            >
              {redirectUrl !== '/' ? 'Continuar' : 'Ir a la tienda'}
            </a>
          </div>
        )}

        {verifyStatus === 'error' && (
          <div className="mt-6">
            <a
              href={session ? '/verificar-correo' : '/login'}
              className="inline-flex w-full items-center justify-center rounded-2xl bg-linear-to-r from-[#e6206b] to-[#ff4b8b] px-6 py-3.5 text-sm font-extrabold text-white shadow-md shadow-pink-200 transition-all hover:-translate-y-0.5"
            >
              {session ? 'Solicitar nuevo enlace' : 'Ir a iniciar sesión'}
            </a>
          </div>
        )}
      </div>
    );
  }

  // MODO 2: Aviso + reenvío de enlace (sin token en URL)
  if (!session || session.user.emailVerified === true) {
    return (
      <div className="h-110 w-full animate-pulse rounded-3xl border border-pink-100 bg-white" />
    );
  }

  return (
    <div className="rounded-3xl border border-pink-100/80 bg-white p-7 text-center font-['Quicksand'] shadow-[0_12px_40px_rgba(230,32,107,0.08)] sm:p-9">
      <div className="mx-auto mb-5 flex h-18 w-18 items-center justify-center rounded-3xl bg-amber-50 text-amber-500 shadow-inner">
        <svg
          className="h-9 w-9"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={1.9}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M21.75 6.75v10.5a2.25 2.25 0 0 1-2.25 2.25h-15a2.25 2.25 0 0 1-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0 0 19.5 4.5h-15a2.25 2.25 0 0 0-2.25 2.25m19.5 0v.243a2.25 2.25 0 0 1-1.07 1.916l-7.5 4.615a2.25 2.25 0 0 1-2.36 0L3.32 8.91a2.25 2.25 0 0 1-1.07-1.916V6.75"
          />
        </svg>
      </div>

      <span className="inline-block rounded-full border border-amber-200 bg-amber-50 px-3.5 py-1 text-[11px] font-extrabold tracking-wide text-amber-700">
        Verificación pendiente
      </span>

      <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-[#2d2a4a]">
        Valida tu correo electrónico
      </h1>

      <p className="mt-2.5 text-sm leading-relaxed font-semibold text-gray-500">
        Para acceder a tu perfil, ver tus compras y descargas o completar una compra, primero debes
        confirmar el enlace que enviamos a:
      </p>

      <div className="mt-4 rounded-2xl border border-pink-100 bg-pink-50/50 px-4 py-3 text-sm font-extrabold break-all text-[#e6206b]">
        {session.user.correo}
      </div>

      <p className="mt-3 text-xs font-semibold text-gray-400">
        ¿No lo encuentras? Revisa tu carpeta de spam o correo no deseado.
      </p>

      {mensajeOk && (
        <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-700">
          {mensajeOk}
        </div>
      )}

      {errorMsg && (
        <div className="mt-4 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-bold text-rose-600">
          {errorMsg}
        </div>
      )}

      <div className="mt-6 space-y-2.5">
        <button
          type="button"
          onClick={handleReenviar}
          disabled={resending || cooldown > 0}
          className="group relative flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-linear-to-r from-[#e6206b] via-[#ff4b8b] to-[#e6206b] bg-size-[200%_auto] px-6 py-3.5 text-sm font-extrabold text-white shadow-md shadow-pink-200/80 transition-all duration-300 hover:-translate-y-0.5 hover:bg-right disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
        >
          {cooldown === 0 && !resending && (
            <EfectoHover tipo="estrellas" conDestello roundedClass="rounded-2xl" />
          )}
          <span className="relative z-10">
            {resending
              ? 'Enviando correo...'
              : cooldown > 0
                ? `Reenviar enlace en ${cooldown}s`
                : 'Reenviar enlace de verificación'}
          </span>
        </button>

        <button
          type="button"
          onClick={handleComprobarEstado}
          disabled={checking}
          className="w-full cursor-pointer rounded-2xl border-2 border-pink-200 bg-white px-6 py-3 text-xs font-extrabold text-[#e6206b] transition-colors hover:bg-pink-50 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {checking ? 'Comprobando...' : 'Ya validé mi correo, continuar'}
        </button>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-center gap-4 border-t border-pink-100/80 pt-4 text-xs font-bold">
        <a href="/" className="text-gray-500 transition-colors hover:text-[#e6206b]">
          Volver a la tienda
        </a>
        <span className="text-pink-200">•</span>
        <button
          type="button"
          onClick={cerrarSesionUsuario}
          className="cursor-pointer text-gray-500 transition-colors hover:text-rose-600"
        >
          Usar otra cuenta
        </button>
      </div>
    </div>
  );
}
