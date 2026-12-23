import { useEffect, useState } from 'react';
import { useStore } from '@nanostores/react';
import { API_URL, API_URL_UPLOADS } from '../../../api';
import { $authSession, cerrarSesionUsuario } from '../../stores/authStore';
import EfectoHover from '../ui/EfectoHover';

interface ProductoComprado {
  id: number;
  nombre_producto: string;
  imagen_principal: string;
  formato_nombre?: string;
  precio_pagado: number;
  archivo_digital_drive?: string | null;
}

interface OrdenCliente {
  id: number;
  codigo: string;
  estado: 'PENDIENTE' | 'PAGADO' | 'RECHAZADO';
  moneda: 'PEN' | 'USD';
  total: number;
  createdAt: string;
  fecha_expiracion_descarga?: string | null;
  productos: ProductoComprado[];
}

export default function MisComprasView() {
  const session = useStore($authSession);
  const [mounted, setMounted] = useState<boolean>(false);
  const [ordenes, setOrdenes] = useState<OrdenCliente[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted || !session) {
      setLoading(false);
      return;
    }

    const cargarCompras = async () => {
      setLoading(true);
      setError('');

      try {
        const res = await fetch(`${API_URL}/ordenes/mis-compras`, {
          headers: {
            Authorization: `Bearer ${session.token}`,
          },
        });

        if (res.status === 401) {
          cerrarSesionUsuario();
          return;
        }

        if (!res.ok) throw new Error('No pudimos cargar tus compras.');

        const data = await res.json();
        setOrdenes(data.ordenes ?? data.data ?? []);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Error al consultar tus compras.');
      } finally {
        setLoading(false);
      }
    };

    cargarCompras();
  }, [mounted, session]);

  if (!mounted || loading) {
    return (
      <div className="animate-pulse space-y-4 font-['Quicksand']">
        <div className="h-24 rounded-3xl border border-pink-100 bg-white" />
        <div className="h-48 rounded-3xl border border-pink-100 bg-white" />
      </div>
    );
  }

  if (!session) {
    return (
      <div className="mx-auto max-w-md rounded-3xl border border-pink-100 bg-white p-8 text-center font-['Quicksand'] shadow-[0_8px_30px_rgba(230,32,107,0.05)]">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-pink-50 text-[#e6206b]">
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
              d="M16.5 10.5V6.75a4.5 4.5 0 1 0-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 0 0 2.25-2.25v-6.75a2.25 2.25 0 0 0-2.25-2.25H6.75a2.25 2.25 0 0 0-2.25 2.25v6.75a2.25 2.25 0 0 0 2.25 2.25Z"
            />
          </svg>
        </div>
        <h2 className="text-xl font-extrabold text-[#2d2a4a]">
          Inicia sesión para ver tus compras
        </h2>
        <p className="mt-2 text-xs leading-relaxed text-gray-500">
          Aquí encontrarás todos los archivos digitales que compraste listos para descargar.
        </p>
        <a
          href="/checkout"
          className="mt-6 inline-flex items-center justify-center rounded-2xl bg-linear-to-r from-[#e6206b] to-[#ff4b8b] px-6 py-3 text-sm font-extrabold text-white shadow-md shadow-pink-200 transition-all hover:-translate-y-0.5"
        >
          Iniciar sesión / Registrarme
        </a>
      </div>
    );
  }

  const nombreCompleto =
    [session.user.nombre, session.user.apellidos].filter(Boolean).join(' ') || session.user.correo;

  return (
    <div className="space-y-6 font-['Quicksand']">
      {/* Cabecera de cuenta */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-pink-100/80 bg-white p-5 shadow-[0_8px_30px_rgba(230,32,107,0.04)] sm:p-6">
        <div className="flex items-center gap-3.5">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-linear-to-br from-[#e6206b] to-[#ff4b8b] text-lg font-extrabold text-white shadow-md shadow-pink-200/70">
            {nombreCompleto.charAt(0).toUpperCase()}
          </div>
          <div>
            <h2 className="text-base font-extrabold text-[#2d2a4a] sm:text-lg">
              Hola, {nombreCompleto}
            </h2>
            <p className="text-xs font-semibold text-gray-400">{session.user.correo}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={cerrarSesionUsuario}
          className="cursor-pointer rounded-xl border border-pink-100 px-4 py-2 text-xs font-extrabold text-gray-500 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
        >
          Cerrar sesión
        </button>
      </div>

      {error && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-center text-sm font-bold text-rose-600">
          {error}
        </div>
      )}

      {ordenes.length === 0 ? (
        <div className="rounded-3xl border border-pink-100/80 bg-white p-10 text-center">
          <p className="text-base font-extrabold text-[#2d2a4a]">Aún no tienes diseños comprados</p>
          <p className="mt-1.5 text-xs text-gray-500">
            Cuando realices una compra, todos tus archivos aparecerán aquí para descargarlos.
          </p>
          <a
            href="/"
            className="mt-5 inline-flex items-center justify-center rounded-2xl bg-pink-50 px-6 py-2.5 text-xs font-extrabold text-[#e6206b] transition-colors hover:bg-[#e6206b] hover:text-white"
          >
            Explorar catálogo
          </a>
        </div>
      ) : (
        <div className="space-y-5">
          {ordenes.map((orden) => {
            const pagado = orden.estado === 'PAGADO';
            const simbolo = orden.moneda === 'USD' ? '$' : 'S/';
            const fecha = new Date(orden.createdAt).toLocaleDateString('es-PE', {
              day: '2-digit',
              month: 'short',
              year: 'numeric',
            });

            return (
              <section
                key={orden.id}
                className="overflow-hidden rounded-3xl border border-pink-100/80 bg-white shadow-[0_8px_30px_rgba(230,32,107,0.04)]"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-pink-100/80 bg-pink-50/40 px-5 py-3.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="text-sm font-extrabold text-[#2d2a4a]">
                      Pedido #{orden.codigo}
                    </span>
                    <span className="text-xs font-semibold text-gray-400">· {fecha}</span>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="text-sm font-extrabold text-[#e6206b]">
                      {simbolo} {Number(orden.total).toFixed(2)}
                    </span>
                    <span
                      className={`rounded-full px-3 py-1 text-[11px] font-extrabold ${
                        pagado
                          ? 'bg-emerald-100 text-emerald-700'
                          : orden.estado === 'RECHAZADO'
                            ? 'bg-rose-100 text-rose-700'
                            : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {pagado
                        ? 'Pagado · Listo'
                        : orden.estado === 'RECHAZADO'
                          ? 'Rechazado'
                          : 'Pendiente de pago'}
                    </span>
                  </div>
                </div>

                <div className="divide-y divide-pink-100/60 p-5">
                  {orden.productos.map((prod) => (
                    <div
                      key={prod.id}
                      className="flex flex-col gap-4 py-3.5 first:pt-0 last:pb-0 sm:flex-row sm:items-center"
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-3.5">
                        <img
                          src={`${API_URL_UPLOADS}/${prod.imagen_principal}`}
                          alt={prod.nombre_producto}
                          className="h-16 w-16 shrink-0 rounded-2xl border border-pink-100 bg-pink-50 object-cover"
                        />
                        <div className="min-w-0">
                          <h3 className="line-clamp-2 text-sm font-extrabold text-[#2d2a4a]">
                            {prod.nombre_producto}
                          </h3>
                          {prod.formato_nombre && (
                            <span className="mt-1 inline-block rounded-md bg-pink-50 px-2 py-0.5 text-[10px] font-extrabold text-[#e6206b] uppercase">
                              {prod.formato_nombre}
                            </span>
                          )}
                        </div>
                      </div>

                      {pagado && prod.archivo_digital_drive ? (
                        <a
                          href={prod.archivo_digital_drive}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="group relative inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl bg-linear-to-r from-[#e6206b] via-[#ff4b8b] to-[#e6206b] bg-size-[200%_auto] px-5 py-2.5 text-xs font-extrabold text-white shadow-sm shadow-pink-200 transition-all hover:-translate-y-0.5 hover:bg-right"
                        >
                          <EfectoHover tipo="estrellas" conDestello roundedClass="rounded-2xl" />
                          <svg
                            className="relative z-10 h-4 w-4"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                            strokeWidth={2.3}
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3"
                            />
                          </svg>
                          <span className="relative z-10">Descargar archivo</span>
                        </a>
                      ) : (
                        <span className="inline-flex shrink-0 items-center justify-center rounded-xl bg-slate-100 px-4 py-2 text-xs font-bold text-gray-500">
                          {pagado ? 'Enlace expirado' : 'Esperando confirmación de pago'}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
