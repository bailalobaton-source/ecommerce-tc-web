import { useEffect, useRef, useState } from 'react';
import { useStore } from '@nanostores/react';
import { $authSession, cerrarSesionUsuario } from '../../../stores/authStore';

export default function AccountButton() {
  const session = useStore($authSession);
  const [mounted, setMounted] = useState<boolean>(false);
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [redirectParam, setRedirectParam] = useState<string>('');
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);

    // Guarda la ruta actual para regresar tras iniciar sesión o registrarse
    const path = window.location.pathname;
    if (
      path &&
      path !== '/' &&
      !path.startsWith('/login') &&
      !path.startsWith('/registro') &&
      !path.startsWith('/google-success')
    ) {
      setRedirectParam(`?redirect=${encodeURIComponent(path)}`);
    }
  }, []);

  // Cerrar menú al hacer clic fuera o presionar Escape
  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };

    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const activeSession = mounted ? session : null;

  const primerNombre = activeSession?.user?.nombre?.trim().split(' ')[0] || 'Mi cuenta';
  const nombreCompleto = activeSession
    ? [activeSession.user.nombre, activeSession.user.apellidos].filter(Boolean).join(' ') ||
      activeSession.user.correo
    : '';
  const inicial = nombreCompleto.charAt(0).toUpperCase() || 'U';

  const handleLogout = () => {
    cerrarSesionUsuario();
    setIsOpen(false);
  };

  return (
    <div ref={menuRef} className="relative font-['Quicksand']">
      {/* Botón disparador en el Header */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-haspopup="menu"
        aria-label={activeSession ? `Cuenta de ${primerNombre}` : 'Iniciar sesión o registrarse'}
        className="group flex cursor-pointer items-center gap-1.5 transition-colors hover:text-yellow-200 focus:outline-none"
      >
        {activeSession ? (
          <span className="flex h-7 w-7 items-center justify-center rounded-full border border-pink-400 bg-yellow-400 text-xs font-extrabold text-pink-800 shadow-sm transition-transform group-hover:scale-105">
            {inicial}
          </span>
        ) : (
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={1.6}
            stroke="currentColor"
            className="h-6 w-6 transition-transform group-hover:scale-110"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z"
            />
          </svg>
        )}

        <span className="hidden max-w-27.5 truncate lg:inline">
          {activeSession ? `Hola, ${primerNombre}` : 'Ingresar'}
        </span>

        <svg
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
          strokeWidth={2.5}
          stroke="currentColor"
          className={`hidden h-3 w-3 transition-transform duration-200 lg:inline ${
            isOpen ? 'rotate-180' : ''
          }`}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="m19.5 8.25-7.5 7.5-7.5-7.5" />
        </svg>
      </button>

      {/* Menú desplegable */}
      {isOpen && (
        <div
          role="menu"
          className="absolute right-0 z-50 mt-3 w-64 origin-top-right overflow-hidden rounded-3xl border border-pink-100 bg-white text-gray-700 shadow-[0_16px_40px_rgba(45,42,74,0.18)] sm:w-72"
        >
          {activeSession ? (
            <>
              {/* Cabecera con datos del usuario */}
              <div className="border-b border-pink-100/80 bg-linear-to-r from-pink-50/90 to-white px-4 py-3.5">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-linear-to-br from-[#e6206b] to-[#ff4b8b] text-sm font-extrabold text-white shadow-sm shadow-pink-200">
                    {inicial}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-extrabold text-[#2d2a4a]">
                      {nombreCompleto}
                    </p>
                    <p className="truncate text-[11px] font-semibold text-gray-400">
                      {activeSession.user.correo}
                    </p>
                  </div>
                </div>
              </div>

              {/* Enlaces de cuenta */}
              <div className="space-y-1 p-2">
                <a
                  href="/mis-compras"
                  role="menuitem"
                  onClick={() => setIsOpen(false)}
                  className="flex items-center gap-2.5 rounded-2xl px-3.5 py-2.5 text-xs font-extrabold text-[#2d2a4a] transition-colors hover:bg-pink-50 hover:text-[#e6206b]"
                >
                  <svg
                    className="h-4.5 w-4.5 text-[#ff4b8b]"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3"
                    />
                  </svg>
                  Mis compras y descargas
                </a>

                <a
                  href="/perfil"
                  role="menuitem"
                  onClick={() => setIsOpen(false)}
                  className="flex items-center gap-2.5 rounded-2xl px-3.5 py-2.5 text-xs font-extrabold text-[#2d2a4a] transition-colors hover:bg-pink-50 hover:text-[#e6206b]"
                >
                  <svg
                    className="h-4.5 w-4.5 text-[#ff4b8b]"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z"
                    />
                  </svg>
                  Mi perfil
                </a>
              </div>

              {/* Cerrar sesión */}
              <div className="border-t border-pink-100/80 p-2">
                <button
                  type="button"
                  role="menuitem"
                  onClick={handleLogout}
                  className="flex w-full cursor-pointer items-center gap-2.5 rounded-2xl px-3.5 py-2.5 text-xs font-extrabold text-gray-500 transition-colors hover:bg-rose-50 hover:text-rose-600"
                >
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
                      d="M15.75 9V5.25A2.25 2.25 0 0 0 13.5 3h-6a2.25 2.25 0 0 0-2.25 2.25v13.5A2.25 2.25 0 0 0 7.5 21h6a2.25 2.25 0 0 0 2.25-2.25V15m3 0 3-3m0 0-3-3m3 3H9"
                    />
                  </svg>
                  Cerrar sesión
                </button>
              </div>
            </>
          ) : (
            <div className="p-4">
              <div className="mb-3.5 text-center">
                <p className="text-sm font-extrabold text-[#2d2a4a]">¡Hola! Bienvenido</p>
                <p className="mt-0.5 text-[11px] leading-relaxed font-semibold text-gray-400">
                  Inicia sesión o regístrate para comprar y descargar tus diseños digitales.
                </p>
              </div>

              <div className="space-y-2">
                <a
                  href={`/login${redirectParam}`}
                  role="menuitem"
                  onClick={() => setIsOpen(false)}
                  className="flex w-full items-center justify-center rounded-2xl bg-linear-to-r from-[#e6206b] to-[#ff4b8b] px-4 py-2.5 text-xs font-extrabold text-white shadow-sm shadow-pink-200 transition-all hover:-translate-y-0.5 hover:shadow-md"
                >
                  Iniciar sesión
                </a>

                <a
                  href={`/registro${redirectParam}`}
                  role="menuitem"
                  onClick={() => setIsOpen(false)}
                  className="flex w-full items-center justify-center rounded-2xl border-2 border-pink-200 bg-white px-4 py-2.5 text-xs font-extrabold text-[#e6206b] transition-colors hover:border-[#e6206b] hover:bg-pink-50"
                >
                  Registrarse gratis
                </a>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
