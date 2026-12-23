import { useEffect, useState } from 'react';
import { useStore } from '@nanostores/react';
import { API_URL } from '../../../api';
import { $authSession, actualizarUsuarioSesion, cerrarSesionUsuario } from '../../stores/authStore';
import EfectoHover from '../ui/EfectoHover';

const USERS_BASE_URL = `${API_URL}/users`;

interface ProfileForm {
  nombre: string;
  apellidos: string;
  telefono: string;
}

export default function PerfilView() {
  const session = useStore($authSession);
  const [mounted, setMounted] = useState(false);

  const [form, setForm] = useState<ProfileForm>({
    nombre: '',
    apellidos: '',
    telefono: '',
  });
  const [initialForm, setInitialForm] = useState<ProfileForm>({
    nombre: '',
    apellidos: '',
    telefono: '',
  });

  const [loadingProfile, setLoadingProfile] = useState(true);
  const [saving, setSaving] = useState(false);
  const [mensajeOk, setMensajeOk] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    setMounted(true);
  }, []);

  // Carga los datos reales del usuario desde el backend (solo depende del token para evitar bucles)
  useEffect(() => {
    if (!mounted || !session?.token) return;

    let cancelled = false;
    const token = session.token;

    // Rellenar de inmediato con lo que ya tenemos en localStorage
    const baseData: ProfileForm = {
      nombre: session.user.nombre || '',
      apellidos: session.user.apellidos || '',
      telefono: session.user.telefono || '',
    };
    setForm(baseData);
    setInitialForm(baseData);

    const cargarPerfil = async () => {
      setLoadingProfile(true);
      setErrorMsg('');

      try {
        const res = await fetch(`${USERS_BASE_URL}/perfil`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const data = await res.json().catch(() => ({}));

        if (cancelled) return;

        if (res.status === 401) {
          cerrarSesionUsuario();
          window.location.replace('/login?redirect=/perfil');
          return;
        }

        if (res.status === 403 && data.code === 'EMAIL_NOT_VERIFIED') {
          window.location.replace('/verificar-correo?redirect=/perfil');
          return;
        }

        if (!res.ok) {
          throw new Error(data.message || 'No pudimos cargar tu perfil.');
        }

        const profile = data.user || data.data || data;

        if (profile && typeof profile === 'object') {
          const nextForm: ProfileForm = {
            nombre: profile.nombre ?? baseData.nombre,
            apellidos: profile.apellidos ?? baseData.apellidos,
            telefono: profile.telefono ?? '',
          };

          setForm(nextForm);
          setInitialForm(nextForm);

          actualizarUsuarioSesion({
            nombre: nextForm.nombre,
            apellidos: nextForm.apellidos,
            telefono: nextForm.telefono,
            correo: profile.correo ?? session.user.correo,
            googleId: profile.googleId ?? session.user.googleId ?? null,
            status: profile.status ?? session.user.status,
            emailVerified: profile.emailVerified ?? session.user.emailVerified,
          });
        }
      } catch (err) {
        if (!cancelled) {
          setErrorMsg(
            err instanceof Error
              ? err.message
              : 'Ocurrió un error al obtener los datos de tu cuenta.'
          );
        }
      } finally {
        if (!cancelled) setLoadingProfile(false);
      }
    };

    void cargarPerfil();

    return () => {
      cancelled = true;
    };
  }, [mounted, session?.token]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (mensajeOk) setMensajeOk('');
    if (errorMsg) setErrorMsg('');
  };

  const hasChanges =
    form.nombre.trim() !== initialForm.nombre.trim() ||
    form.apellidos.trim() !== initialForm.apellidos.trim() ||
    form.telefono.trim() !== initialForm.telefono.trim();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session || saving) return;

    setMensajeOk('');
    setErrorMsg('');

    const nombre = form.nombre.trim();
    const apellidos = form.apellidos.trim();
    const telefono = form.telefono.trim();

    if (!nombre || !apellidos) {
      setErrorMsg('Los nombres y apellidos son obligatorios.');
      return;
    }

    setSaving(true);

    try {
      const res = await fetch(`${USERS_BASE_URL}/${session.user.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.token}`,
        },
        body: JSON.stringify({ nombre, apellidos, telefono }),
      });

      const data = await res.json().catch(() => ({}));

      if (res.status === 401) {
        cerrarSesionUsuario();
        window.location.replace('/login?redirect=/perfil');
        return;
      }

      if (res.status === 403 && data.code === 'EMAIL_NOT_VERIFIED') {
        window.location.replace('/verificar-correo?redirect=/perfil');
        return;
      }

      if (!res.ok) {
        throw new Error(data.message || 'No se pudieron guardar los cambios.');
      }

      const updated = data.user || data.data || null;
      const savedForm: ProfileForm = {
        nombre: updated?.nombre ?? nombre,
        apellidos: updated?.apellidos ?? apellidos,
        telefono: updated?.telefono ?? telefono,
      };

      setForm(savedForm);
      setInitialForm(savedForm);

      actualizarUsuarioSesion({
        nombre: savedForm.nombre,
        apellidos: savedForm.apellidos,
        telefono: savedForm.telefono,
      });

      setMensajeOk('Tus datos se actualizaron correctamente.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Error al conectar con el servidor.');
    } finally {
      setSaving(false);
    }
  };

  const handleCerrarSesion = () => {
    // Limpiar directo evita que EmailVerificationGate intercepte y redirija a /login?redirect=/perfil
    localStorage.removeItem('tc_user_auth_v1');
    window.location.replace('/');
  };

  if (!mounted || !session) {
    return (
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="h-85 animate-pulse rounded-3xl border border-pink-100 bg-white lg:col-span-4" />
        <div className="h-105 animate-pulse rounded-3xl border border-pink-100 bg-white lg:col-span-8" />
      </div>
    );
  }

  const nombreCompleto =
    [form.nombre || session.user.nombre, form.apellidos || session.user.apellidos]
      .filter(Boolean)
      .join(' ') || session.user.correo;

  const inicial = nombreCompleto.trim().charAt(0).toUpperCase() || 'U';
  const esCuentaGoogle = Boolean(session.user.googleId);

  return (
    <div className="grid grid-cols-1 gap-6 font-['Quicksand'] lg:grid-cols-12">
      {/* Columna izquierda: resumen de cuenta y accesos rápidos */}
      <aside className="flex flex-col gap-5 lg:col-span-4">
        <div className="rounded-3xl border border-pink-100/80 bg-white p-6 text-center shadow-[0_12px_40px_rgba(230,32,107,0.08)] sm:p-7">
          <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-3xl bg-linear-to-br from-[#e6206b] to-[#ff4b8b] text-3xl font-extrabold text-white shadow-lg shadow-pink-200/80">
            {inicial}
          </div>

          <h2 className="text-xl font-extrabold text-[#2d2a4a]">{nombreCompleto}</h2>
          <p className="mt-1 text-xs font-semibold break-all text-gray-500">
            {session.user.correo}
          </p>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-extrabold text-emerald-700">
              <svg
                className="h-3.5 w-3.5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2.5}
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
              </svg>
              Correo verificado
            </span>

            {esCuentaGoogle && (
              <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[11px] font-extrabold text-slate-600">
                Cuenta Google
              </span>
            )}
          </div>

          <div className="mt-6 space-y-2 border-t border-pink-100/80 pt-5 text-left">
            <a
              href="/mis-compras"
              className="flex items-center justify-between rounded-2xl border border-pink-100/70 bg-pink-50/40 px-4 py-3 text-xs font-extrabold text-[#2d2a4a] transition-colors hover:border-pink-200 hover:bg-pink-50 hover:text-[#e6206b]"
            >
              <span>Mis compras y descargas</span>
              <svg
                className="h-4 w-4 text-[#e6206b]"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2.2}
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5" />
              </svg>
            </a>

            <a
              href="/"
              className="flex items-center justify-between rounded-2xl border border-slate-100 bg-slate-50/60 px-4 py-3 text-xs font-extrabold text-[#2d2a4a] transition-colors hover:border-pink-200 hover:bg-pink-50/40 hover:text-[#e6206b]"
            >
              <span>Explorar la tienda</span>
              <svg
                className="h-4 w-4 text-gray-400"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2.2}
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5" />
              </svg>
            </a>

            <button
              type="button"
              onClick={handleCerrarSesion}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl border border-rose-100 bg-white px-4 py-3 text-xs font-extrabold text-rose-600 transition-colors hover:bg-rose-50"
            >
              <svg
                className="h-4 w-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M15.75 9V5.25A2.25 2.25 0 0 0 13.5 3h-6a2.25 2.25 0 0 0-2.25 2.25v13.5A2.25 2.25 0 0 0 7.5 21h6a2.25 2.25 0 0 0 2.25-2.25V15m3 0 3-3m0 0-3-3m3 3H9"
                />
              </svg>
              <span>Cerrar sesión</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Columna derecha: formulario de datos personales */}
      <section className="rounded-3xl border border-pink-100/80 bg-white p-6 shadow-[0_12px_40px_rgba(230,32,107,0.08)] sm:p-8 lg:col-span-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-pink-100/80 pb-5">
          <div>
            <span className="inline-flex items-center rounded-full border border-pink-200/70 bg-pink-50 px-3 py-1 text-[11px] font-extrabold tracking-wide text-[#e6206b]">
              Mi cuenta
            </span>
            <h1 className="mt-2.5 text-2xl font-extrabold tracking-tight text-[#2d2a4a]">
              Datos personales
            </h1>
            <p className="mt-1 text-xs font-semibold text-gray-500 sm:text-sm">
              Mantén actualizada tu información de contacto para tus pedidos.
            </p>
          </div>

          {loadingProfile && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-50 px-3 py-1.5 text-[11px] font-bold text-gray-400">
              <svg
                className="h-3.5 w-3.5 animate-spin text-[#e6206b]"
                viewBox="0 0 24 24"
                fill="none"
              >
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
              Sincronizando...
            </span>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="perfil-nombre"
                className="mb-1.5 block text-xs font-extrabold text-[#2d2a4a]"
              >
                Nombres <span className="text-[#e6206b]">*</span>
              </label>
              <input
                id="perfil-nombre"
                name="nombre"
                type="text"
                required
                value={form.nombre}
                onChange={handleChange}
                placeholder="Tus nombres"
                className="w-full rounded-2xl border border-pink-100 bg-slate-50/70 px-4 py-3 text-sm font-semibold text-gray-700 transition-all placeholder:font-normal placeholder:text-gray-400 focus:border-[#ff4b8b] focus:bg-white focus:ring-4 focus:ring-pink-100 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="perfil-apellidos"
                className="mb-1.5 block text-xs font-extrabold text-[#2d2a4a]"
              >
                Apellidos <span className="text-[#e6206b]">*</span>
              </label>
              <input
                id="perfil-apellidos"
                name="apellidos"
                type="text"
                required
                value={form.apellidos}
                onChange={handleChange}
                placeholder="Tus apellidos"
                className="w-full rounded-2xl border border-pink-100 bg-slate-50/70 px-4 py-3 text-sm font-semibold text-gray-700 transition-all placeholder:font-normal placeholder:text-gray-400 focus:border-[#ff4b8b] focus:bg-white focus:ring-4 focus:ring-pink-100 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="perfil-correo"
                className="mb-1.5 block text-xs font-extrabold text-[#2d2a4a]"
              >
                Correo electrónico
              </label>
              <input
                id="perfil-correo"
                type="email"
                value={session.user.correo}
                disabled
                readOnly
                className="w-full cursor-not-allowed rounded-2xl border border-slate-200 bg-slate-100/80 px-4 py-3 text-sm font-semibold text-gray-500"
              />
              <p className="mt-1.5 text-[11px] font-semibold text-gray-400">
                El correo no se puede modificar porque identifica tu cuenta y tus descargas.
              </p>
            </div>

            <div>
              <label
                htmlFor="perfil-telefono"
                className="mb-1.5 block text-xs font-extrabold text-[#2d2a4a]"
              >
                Teléfono / WhatsApp <span className="font-semibold text-gray-400">(Opcional)</span>
              </label>
              <input
                id="perfil-telefono"
                name="telefono"
                type="tel"
                value={form.telefono}
                onChange={handleChange}
                placeholder="Ej. +51 987 654 321"
                className="w-full rounded-2xl border border-pink-100 bg-slate-50/70 px-4 py-3 text-sm font-semibold text-gray-700 transition-all placeholder:font-normal placeholder:text-gray-400 focus:border-[#ff4b8b] focus:bg-white focus:ring-4 focus:ring-pink-100 focus:outline-none"
              />
            </div>
          </div>

          {mensajeOk && (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-700">
              {mensajeOk}
            </div>
          )}

          {errorMsg && (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-bold text-rose-600">
              {errorMsg}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
            {hasChanges && (
              <button
                type="button"
                onClick={() => {
                  setForm(initialForm);
                  setErrorMsg('');
                  setMensajeOk('');
                }}
                disabled={saving}
                className="cursor-pointer rounded-2xl border border-pink-100 bg-white px-5 py-3 text-xs font-extrabold text-gray-500 transition-colors hover:bg-slate-50 hover:text-gray-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                Descartar
              </button>
            )}

            <button
              type="submit"
              disabled={saving || !hasChanges}
              className="group relative inline-flex cursor-pointer items-center justify-center gap-2 rounded-2xl bg-linear-to-r from-[#e6206b] via-[#ff4b8b] to-[#e6206b] bg-size-[200%_auto] px-7 py-3.5 text-sm font-extrabold text-white shadow-md shadow-pink-200/80 transition-all duration-300 hover:-translate-y-0.5 hover:bg-right disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
            >
              {hasChanges && !saving && (
                <EfectoHover tipo="estrellas" conDestello roundedClass="rounded-2xl" />
              )}
              <span className="relative z-10">{saving ? 'Guardando...' : 'Guardar cambios'}</span>
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
