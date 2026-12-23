import { useEffect, useMemo, useState } from 'react';
import { useStore } from '@nanostores/react';
import { API_URL, API_URL_UPLOADS } from '../../../api';
import { $authSession, cerrarSesionUsuario } from '../../stores/authStore';
import EfectoHover from '../ui/EfectoHover';

const ORDENES_BASE_URL = `${API_URL}/ordenes`;
const SERVER_ORIGIN = API_URL_UPLOADS;

type EstadoNormalizado = 'pagado' | 'pendiente' | 'cancelado';
type FiltroEstado = 'todos' | EstadoNormalizado;

export interface OrdenItem {
  id: string;
  productoId?: string;
  nombre: string;
  imagen?: string | null;
  formato?: string | null;
  precio: number;
  cantidad?: number;
  archivoUrl?: string | null;
  descargasRestantes?: number | null;
}

export interface Orden {
  id: string;
  codigo?: string;
  fecha: string;
  estado: string;
  total: number;
  moneda?: string;
  metodoPago?: string | null;
  items: OrdenItem[];
}

function normalizarEstado(estado: string): EstadoNormalizado {
  const val = (estado || '').toLowerCase();
  if (['pagado', 'paid', 'approved', 'aprobado', 'completed', 'completado'].includes(val)) {
    return 'pagado';
  }
  if (
    ['cancelado', 'cancelled', 'canceled', 'rejected', 'rechazado', 'failed', 'fallido'].includes(
      val
    )
  ) {
    return 'cancelado';
  }
  return 'pendiente';
}

function resolverUrl(ruta?: string | null): string | null {
  if (!ruta) return null;
  if (/^https?:\/\//i.test(ruta)) return ruta;
  const limpia = ruta.startsWith('/') ? ruta : `/${ruta}`;
  return `${SERVER_ORIGIN}${limpia}`;
}

function formatearFecha(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso || 'Fecha no disponible';
  return new Intl.DateTimeFormat('es', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

function formatearMonto(monto: number, moneda = 'USD'): string {
  const valor = Number(monto) || 0;
  try {
    return new Intl.NumberFormat('es', {
      style: 'currency',
      currency: moneda.toUpperCase(),
      minimumFractionDigits: 2,
    }).format(valor);
  } catch {
    return `${moneda.toUpperCase()} ${valor.toFixed(2)}`;
  }
}

const BADGE_ESTADO: Record<EstadoNormalizado, { label: string; className: string }> = {
  pagado: {
    label: 'Pagado',
    className: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  },
  pendiente: {
    label: 'Pendiente',
    className: 'border-amber-200 bg-amber-50 text-amber-700',
  },
  cancelado: {
    label: 'Cancelado',
    className: 'border-rose-200 bg-rose-50 text-rose-600',
  },
};

export default function MisComprasView() {
  const session = useStore($authSession);
  const [mounted, setMounted] = useState(false);

  const [ordenes, setOrdenes] = useState<Orden[]>([]);
  const [loading, setLoading] = useState(true);
  const [endpointPendiente, setEndpointPendiente] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [filtroEstado, setFiltroEstado] = useState<FiltroEstado>('todos');
  const [busqueda, setBusqueda] = useState('');
  const [ordenAbiertaId, setOrdenAbiertaId] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted || !session?.token) return;

    let cancelled = false;
    const token = session.token;

    const cargarCompras = async () => {
      setLoading(true);
      setErrorMsg('');
      setEndpointPendiente(false);

      try {
        const res = await fetch(`${ORDENES_BASE_URL}/mis-compras`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const data = await res.json().catch(() => ({}));

        if (cancelled) return;

        if (res.status === 401) {
          cerrarSesionUsuario();
          window.location.replace('/login?redirect=/mis-compras');
          return;
        }

        if (res.status === 403 && data.code === 'EMAIL_NOT_VERIFIED') {
          window.location.replace('/verificar-correo?redirect=/mis-compras');
          return;
        }

        if (res.status === 404) {
          setOrdenes([]);
          setEndpointPendiente(true);
          return;
        }

        if (!res.ok) {
          throw new Error(data.message || 'No pudimos cargar tus compras.');
        }

        const listaCruda = Array.isArray(data)
          ? data
          : Array.isArray(data.ordenes)
            ? data.ordenes
            : Array.isArray(data.data)
              ? data.data
              : [];

        const lista: Orden[] = listaCruda.map((raw: any) => ({
          id: String(raw.id),
          codigo: raw.codigo || raw.numeroOrden || String(raw.id).slice(0, 8).toUpperCase(),
          fecha: raw.fecha || raw.createdAt || '',
          estado: raw.estado || raw.status || 'pendiente',
          total: Number(raw.total ?? 0),
          moneda: raw.moneda || raw.currency || 'USD',
          metodoPago: raw.metodoPago || raw.paymentMethod || null,
          items: Array.isArray(raw.items || raw.detalles)
            ? (raw.items || raw.detalles).map((item: any) => ({
                id: String(item.id || item.productoId || Math.random()),
                productoId: item.productoId ? String(item.productoId) : undefined,
                nombre: item.nombre || item.producto?.nombre || 'Producto digital',
                imagen: item.imagen || item.producto?.imagen || item.producto?.img || null,
                formato: item.formato || item.producto?.formato?.nombre || null,
                precio: Number(item.precio ?? item.precioUnitario ?? 0),
                cantidad: Number(item.cantidad ?? 1),
                archivoUrl:
                  item.archivoUrl || item.descargaUrl || item.producto?.archivoUrl || null,
                descargasRestantes:
                  typeof item.descargasRestantes === 'number' ? item.descargasRestantes : null,
              }))
            : [],
        }));

        setOrdenes(lista);
        if (lista.length > 0) {
          setOrdenAbiertaId(lista[0].id);
        }
      } catch (err) {
        if (!cancelled) {
          setErrorMsg(
            err instanceof Error ? err.message : 'Ocurrió un error al consultar tus compras.'
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void cargarCompras();

    return () => {
      cancelled = true;
    };
  }, [mounted, session?.token, refreshKey]);

  const resumen = useMemo(() => {
    let pagadas = 0;
    let pendientes = 0;
    let descargasDisponibles = 0;

    for (const orden of ordenes) {
      const estado = normalizarEstado(orden.estado);
      if (estado === 'pagado') {
        pagadas += 1;
        descargasDisponibles += orden.items.length;
      } else if (estado === 'pendiente') {
        pendientes += 1;
      }
    }

    return {
      total: ordenes.length,
      pagadas,
      pendientes,
      descargasDisponibles,
    };
  }, [ordenes]);

  const ordenesFiltradas = useMemo(() => {
    const query = busqueda.trim().toLowerCase();

    return ordenes.filter((orden) => {
      const estado = normalizarEstado(orden.estado);
      if (filtroEstado !== 'todos' && estado !== filtroEstado) return false;

      if (!query) return true;
      const coincideCodigo = (orden.codigo || orden.id).toLowerCase().includes(query);
      const coincideProducto = orden.items.some((item) =>
        item.nombre.toLowerCase().includes(query)
      );
      return coincideCodigo || coincideProducto;
    });
  }, [ordenes, filtroEstado, busqueda]);

  const handleCerrarSesion = () => {
    localStorage.removeItem('tc_user_auth_v1');
    window.location.replace('/');
  };

  if (!mounted || !session) {
    return (
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="h-85 animate-pulse rounded-3xl border border-pink-100 bg-white lg:col-span-4" />
        <div className="h-115 animate-pulse rounded-3xl border border-pink-100 bg-white lg:col-span-8" />
      </div>
    );
  }

  const nombreCompleto =
    [session.user.nombre, session.user.apellidos].filter(Boolean).join(' ') || session.user.correo;
  const inicial = nombreCompleto.trim().charAt(0).toUpperCase() || 'U';

  return (
    <div className="grid grid-cols-1 gap-6 font-['Quicksand'] lg:grid-cols-12">
      {/* Columna izquierda: menú de cuenta consistente con /perfil */}
      <aside className="flex flex-col gap-5 lg:col-span-4">
        <div className="rounded-3xl border border-pink-100/80 bg-white p-6 text-center shadow-[0_12px_40px_rgba(230,32,107,0.08)] sm:p-7">
          <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-3xl bg-linear-to-br from-[#e6206b] to-[#ff4b8b] text-3xl font-extrabold text-white shadow-lg shadow-pink-200/80">
            {inicial}
          </div>

          <h2 className="text-xl font-extrabold text-[#2d2a4a]">{nombreCompleto}</h2>
          <p className="mt-1 text-xs font-semibold break-all text-gray-500">
            {session.user.correo}
          </p>

          <div className="mt-6 space-y-2 border-t border-pink-100/80 pt-5 text-left">
            <a
              href="/perfil"
              className="flex items-center justify-between rounded-2xl border border-slate-100 bg-slate-50/60 px-4 py-3 text-xs font-extrabold text-[#2d2a4a] transition-colors hover:border-pink-200 hover:bg-pink-50/40 hover:text-[#e6206b]"
            >
              <span>Mi perfil</span>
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

            <div className="flex items-center justify-between rounded-2xl border border-pink-200 bg-pink-50/80 px-4 py-3 text-xs font-extrabold text-[#e6206b]">
              <span>Mis compras y descargas</span>
              <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-extrabold text-[#e6206b] shadow-2xs">
                {resumen.total}
              </span>
            </div>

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

      {/* Columna derecha: resumen, filtros y listado de compras */}
      <section className="space-y-5 lg:col-span-8">
        {/* Cabecera + métricas */}
        <div className="rounded-3xl border border-pink-100/80 bg-white p-6 shadow-[0_12px_40px_rgba(230,32,107,0.08)] sm:p-7">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <span className="inline-flex items-center rounded-full border border-pink-200/70 bg-pink-50 px-3 py-1 text-[11px] font-extrabold tracking-wide text-[#e6206b]">
                Biblioteca digital
              </span>
              <h1 className="mt-2.5 text-2xl font-extrabold tracking-tight text-[#2d2a4a]">
                Mis compras y descargas
              </h1>
              <p className="mt-1 text-xs font-semibold text-gray-500 sm:text-sm">
                Revisa el historial de tus pedidos y descarga tus archivos cuando los necesites.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setRefreshKey((k) => k + 1)}
              disabled={loading}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-2xl border border-pink-100 bg-pink-50/50 px-4 py-2 text-xs font-extrabold text-[#e6206b] transition-colors hover:bg-pink-100/70 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <svg
                className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2.2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182m0-4.991v4.99"
                />
              </svg>
              <span>Actualizar</span>
            </button>
          </div>

          <div className="mt-5 grid grid-cols-3 gap-3">
            <div className="rounded-2xl border border-pink-100/70 bg-pink-50/35 p-3.5 text-center">
              <p className="text-xl font-extrabold text-[#2d2a4a]">{resumen.total}</p>
              <p className="text-[11px] font-bold text-gray-500">Pedidos</p>
            </div>
            <div className="rounded-2xl border border-emerald-100 bg-emerald-50/45 p-3.5 text-center">
              <p className="text-xl font-extrabold text-emerald-700">
                {resumen.descargasDisponibles}
              </p>
              <p className="text-[11px] font-bold text-emerald-700/80">Descargas listas</p>
            </div>
            <div className="rounded-2xl border border-amber-100 bg-amber-50/45 p-3.5 text-center">
              <p className="text-xl font-extrabold text-amber-700">{resumen.pendientes}</p>
              <p className="text-[11px] font-bold text-amber-700/80">Pendientes</p>
            </div>
          </div>

          {/* Buscador y filtros (solo cuando hay pedidos) */}
          {ordenes.length > 0 && (
            <div className="mt-5 flex flex-col gap-3 border-t border-pink-100/80 pt-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative flex-1">
                <svg
                  className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-gray-400"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2.2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z"
                  />
                </svg>
                <input
                  type="search"
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                  placeholder="Buscar por producto o código de pedido..."
                  className="w-full rounded-2xl border border-pink-100 bg-slate-50/70 py-2.5 pr-4 pl-10 text-xs font-semibold text-gray-700 transition-all placeholder:font-normal placeholder:text-gray-400 focus:border-[#ff4b8b] focus:bg-white focus:ring-4 focus:ring-pink-100 focus:outline-none sm:text-sm"
                />
              </div>

              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { key: 'todos', label: 'Todos' },
                    { key: 'pagado', label: 'Pagados' },
                    { key: 'pendiente', label: 'Pendientes' },
                    { key: 'cancelado', label: 'Cancelados' },
                  ] as const
                ).map((tab) => {
                  const active = filtroEstado === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setFiltroEstado(tab.key)}
                      className={`cursor-pointer rounded-xl px-3 py-2 text-[11px] font-extrabold transition-colors ${
                        active
                          ? 'bg-[#e6206b] text-white shadow-sm shadow-pink-200'
                          : 'border border-pink-100 bg-slate-50 text-gray-600 hover:bg-pink-50 hover:text-[#e6206b]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Estado cargando */}
        {loading && (
          <div className="space-y-4">
            {[1, 2].map((n) => (
              <div
                key={n}
                className="h-36 animate-pulse rounded-3xl border border-pink-100 bg-white"
              />
            ))}
          </div>
        )}

        {/* Estado de error */}
        {!loading && errorMsg && (
          <div className="rounded-3xl border border-rose-200 bg-rose-50/90 p-7 text-center shadow-sm">
            <p className="text-sm font-extrabold text-rose-600">{errorMsg}</p>
            <button
              type="button"
              onClick={() => setRefreshKey((k) => k + 1)}
              className="mt-4 cursor-pointer rounded-2xl bg-rose-600 px-5 py-2.5 text-xs font-extrabold text-white transition-colors hover:bg-rose-700"
            >
              Reintentar
            </button>
          </div>
        )}

        {/* Estado vacío (o endpoint de órdenes aún no conectado) */}
        {!loading && !errorMsg && ordenes.length === 0 && (
          <div className="rounded-3xl border border-pink-100/80 bg-white p-10 text-center shadow-[0_12px_40px_rgba(230,32,107,0.06)]">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-3xl bg-pink-50 text-[#e6206b]">
              <svg
                className="h-8 w-8"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={1.8}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M15.75 10.5V6a3.75 3.75 0 1 0-7.5 0v4.5m11.356-1.993 1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 0 1-1.12-1.243l1.264-12A1.125 1.125 0 0 1 5.513 7.5h12.974c.576 0 1.059.435 1.119 1.007ZM8.625 10.5a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm7.5 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Z"
                />
              </svg>
            </div>

            <h2 className="text-xl font-extrabold text-[#2d2a4a]">
              Aún no tienes compras registradas
            </h2>
            <p className="mx-auto mt-2 max-w-md text-xs font-semibold text-gray-500 sm:text-sm">
              {endpointPendiente
                ? 'Estamos terminando de conectar el historial de pedidos con el servidor. Mientras tanto, puedes seguir explorando el catálogo.'
                : 'Cuando completes tu primera compra, aquí aparecerán tus pedidos y los enlaces para descargar tus diseños digitales.'}
            </p>

            <a
              href="/"
              className="group relative mt-6 inline-flex items-center justify-center rounded-2xl bg-linear-to-r from-[#e6206b] via-[#ff4b8b] to-[#e6206b] bg-size-[200%_auto] px-7 py-3.5 text-sm font-extrabold text-white shadow-md shadow-pink-200/80 transition-all hover:-translate-y-0.5 hover:bg-right"
            >
              <EfectoHover tipo="estrellas" conDestello roundedClass="rounded-2xl" />
              <span className="relative z-10">Explorar diseños</span>
            </a>
          </div>
        )}

        {/* Sin coincidencias tras filtrar */}
        {!loading && !errorMsg && ordenes.length > 0 && ordenesFiltradas.length === 0 && (
          <div className="rounded-3xl border border-pink-100/80 bg-white p-8 text-center">
            <p className="text-sm font-extrabold text-[#2d2a4a]">
              No encontramos pedidos con esos filtros
            </p>
            <button
              type="button"
              onClick={() => {
                setBusqueda('');
                setFiltroEstado('todos');
              }}
              className="mt-3 cursor-pointer text-xs font-extrabold text-[#e6206b] hover:underline"
            >
              Limpiar filtros
            </button>
          </div>
        )}

        {/* Listado de órdenes */}
        {!loading &&
          !errorMsg &&
          ordenesFiltradas.map((orden) => {
            const estado = normalizarEstado(orden.estado);
            const badge = BADGE_ESTADO[estado];
            const abierta = ordenAbiertaId === orden.id;
            const puedeDescargar = estado === 'pagado';

            return (
              <article
                key={orden.id}
                className="overflow-hidden rounded-3xl border border-pink-100/80 bg-white shadow-[0_10px_32px_rgba(230,32,107,0.06)] transition-shadow hover:shadow-[0_12px_36px_rgba(230,32,107,0.1)]"
              >
                {/* Encabezado colapsable del pedido */}
                <button
                  type="button"
                  onClick={() => setOrdenAbiertaId(abierta ? null : orden.id)}
                  className="flex w-full cursor-pointer flex-wrap items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-pink-50/25 sm:px-6"
                >
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="rounded-xl bg-pink-50 px-3 py-1.5 text-xs font-extrabold text-[#e6206b]">
                      #{orden.codigo || orden.id.slice(0, 8).toUpperCase()}
                    </span>
                    <div>
                      <p className="text-xs font-bold text-gray-500">
                        {formatearFecha(orden.fecha)}
                        {orden.metodoPago ? ` • ${orden.metodoPago}` : ''}
                      </p>
                      <p className="text-[11px] font-semibold text-gray-400">
                        {orden.items.length}{' '}
                        {orden.items.length === 1 ? 'producto digital' : 'productos digitales'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span
                      className={`inline-flex items-center rounded-full border px-3 py-1 text-[11px] font-extrabold ${badge.className}`}
                    >
                      {badge.label}
                    </span>

                    <span className="text-sm font-extrabold text-[#2d2a4a]">
                      {formatearMonto(orden.total, orden.moneda)}
                    </span>

                    <svg
                      className={`h-4.5 w-4.5 text-gray-400 transition-transform duration-200 ${
                        abierta ? 'rotate-180 text-[#e6206b]' : ''
                      }`}
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={2.2}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="m19.5 8.25-7.5 7.5-7.5-7.5"
                      />
                    </svg>
                  </div>
                </button>

                {/* Detalle de productos */}
                {abierta && (
                  <div className="divide-y divide-pink-100/70 border-t border-pink-100/70 bg-slate-50/35 px-5 py-2 sm:px-6">
                    {orden.items.map((item) => {
                      const imgUrl = resolverUrl(item.imagen);
                      const fileUrl = resolverUrl(item.archivoUrl);

                      return (
                        <div
                          key={item.id}
                          className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="flex items-center gap-3.5">
                            <div className="h-14 w-14 shrink-0 overflow-hidden rounded-2xl border border-pink-100 bg-white">
                              {imgUrl ? (
                                <img
                                  src={imgUrl}
                                  alt={item.nombre}
                                  loading="lazy"
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <div className="flex h-full w-full items-center justify-center bg-pink-50 text-[#e6206b]">
                                  <svg
                                    className="h-6 w-6"
                                    fill="none"
                                    viewBox="0 0 24 24"
                                    stroke="currentColor"
                                    strokeWidth={1.8}
                                  >
                                    <path
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                      d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z"
                                    />
                                  </svg>
                                </div>
                              )}
                            </div>

                            <div className="min-w-0">
                              <h3 className="truncate text-sm font-extrabold text-[#2d2a4a]">
                                {item.nombre}
                              </h3>
                              <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] font-bold text-gray-500">
                                {item.formato && (
                                  <span className="rounded-lg border border-pink-100 bg-white px-2 py-0.5 text-[#e6206b]">
                                    {item.formato}
                                  </span>
                                )}
                                <span>
                                  {formatearMonto(item.precio, orden.moneda)}
                                  {item.cantidad && item.cantidad > 1 ? ` × ${item.cantidad}` : ''}
                                </span>
                                {puedeDescargar && typeof item.descargasRestantes === 'number' && (
                                  <span className="text-gray-400">
                                    • {item.descargasRestantes} descargas restantes
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="shrink-0">
                            {puedeDescargar && fileUrl ? (
                              <a
                                href={fileUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-linear-to-r from-[#e6206b] to-[#ff4b8b] px-4 py-2.5 text-xs font-extrabold text-white shadow-sm shadow-pink-200 transition-all hover:-translate-y-0.5 sm:w-auto"
                              >
                                <svg
                                  className="h-4 w-4"
                                  fill="none"
                                  viewBox="0 0 24 24"
                                  stroke="currentColor"
                                  strokeWidth={2.2}
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3"
                                  />
                                </svg>
                                Descargar
                              </a>
                            ) : puedeDescargar ? (
                              <span className="inline-flex items-center rounded-2xl border border-slate-200 bg-white px-4 py-2 text-[11px] font-bold text-gray-500">
                                Archivo en preparación
                              </span>
                            ) : estado === 'pendiente' ? (
                              <span className="inline-flex items-center rounded-2xl border border-amber-200 bg-amber-50 px-4 py-2 text-[11px] font-bold text-amber-700">
                                Esperando confirmación de pago
                              </span>
                            ) : (
                              <span className="inline-flex items-center rounded-2xl border border-rose-100 bg-rose-50 px-4 py-2 text-[11px] font-bold text-rose-500">
                                No disponible
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </article>
            );
          })}
      </section>
    </div>
  );
}
