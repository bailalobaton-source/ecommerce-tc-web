import { useEffect, useState } from 'react';
import { useStore } from '@nanostores/react';
import {
  $cartItems,
  $isCartOpen,
  cerrarCarrito,
  eliminarDelCarrito,
  vaciarCarrito,
  type CartItem,
} from '../../stores/cartStore';
import EfectoHover from '../ui/EfectoHover';
import EfectoEliminar from '../ui/EfectoEliminar';

export default function CartDrawer() {
  const isOpen = useStore($isCartOpen);
  const items = useStore($cartItems);
  const [mounted, setMounted] = useState<boolean>(false);
  const [removingIds, setRemovingIds] = useState<number[]>([]);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') cerrarCarrito();
    };

    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const handleEliminar = (id: number) => {
    if (removingIds.includes(id)) return;
    setRemovingIds((prev) => [...prev, id]);

    // Tiempo suficiente para ver el destello de caritas tristes + colapso suave
    setTimeout(() => {
      eliminarDelCarrito(id);
      setRemovingIds((prev) => prev.filter((itemId) => itemId !== id));
    }, 620);
  };

  if (!mounted) return null;

  const totalSoles = items.reduce(
    (acc, item: CartItem) => acc + (Number(item.precioSoles) || 0),
    0
  );
  const totalDolares = items.reduce(
    (acc, item: CartItem) => acc + (Number(item.precioDolares) || 0),
    0
  );

  return (
    <>
      <div
        className={`fixed inset-0 z-100 font-['Quicksand'] transition-[visibility] duration-300 ${
          isOpen ? 'pointer-events-auto visible' : 'pointer-events-none invisible'
        }`}
        role="dialog"
        aria-modal="true"
        aria-label="Carrito de compras"
      >
        {/* Fondo oscuro con desenfoque */}
        <div
          onClick={cerrarCarrito}
          className={`absolute inset-0 bg-[#2d2a4a]/50 backdrop-blur-sm transition-opacity duration-350 ${
            isOpen ? 'opacity-100' : 'opacity-0'
          }`}
        />

        {/* Panel lateral derecho */}
        <aside
          className={`absolute top-0 right-0 flex h-full w-full max-w-md flex-col bg-white shadow-[-12px_0_40px_rgba(45,42,74,0.18)] transition-transform duration-400 ease-[cubic-bezier(0.16,1,0.3,1)] sm:rounded-l-3xl ${
            isOpen ? 'translate-x-0' : 'translate-x-full'
          }`}
        >
          {/* Cabecera */}
          <div className="relative flex items-center justify-between border-b border-pink-100/90 bg-linear-to-r from-pink-50 via-rose-50/40 to-white px-5 py-4 sm:rounded-tl-3xl">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-linear-to-br from-[#e6206b] to-[#ff4b8b] text-white shadow-md shadow-pink-200/80">
                <svg
                  className="h-5 w-5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2.2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M15.75 10.5V6a3.75 3.75 0 1 0-7.5 0v4.5m11.356-1.993 1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 0 1-1.12-1.243l1.264-12A1.125 1.125 0 0 1 5.513 7.5h12.974c.576 0 1.059.435 1.119 1.007Z"
                  />
                </svg>
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base leading-tight font-extrabold text-[#2d2a4a]">
                    Tu carrito
                  </h2>
                  {items.length > 0 && (
                    <span className="rounded-full bg-pink-100 px-2 py-0.5 text-[11px] font-extrabold text-[#e6206b]">
                      {items.length}
                    </span>
                  )}
                </div>
                <p className="text-xs font-semibold text-gray-400">
                  {items.length === 0
                    ? 'Aún no agregas diseños'
                    : items.length === 1
                      ? '1 archivo digital listo'
                      : `${items.length} archivos digitales listos`}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={cerrarCarrito}
              aria-label="Cerrar carrito"
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-pink-100 bg-white text-gray-500 transition-all duration-200 hover:rotate-90 hover:border-pink-300 hover:bg-pink-50 hover:text-[#e6206b]"
            >
              <svg
                className="h-5 w-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2.3}
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Cinta informativa de entrega digital */}
          {items.length > 0 && (
            <div className="flex items-center justify-center gap-2 border-b border-emerald-100/80 bg-emerald-50/70 px-4 py-2 text-[11px] font-bold text-emerald-700">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
              <span>Descarga inmediata al confirmar tu pago · 30 días de acceso</span>
            </div>
          )}

          {/* Lista de productos */}
          <div className="flex-1 overflow-y-auto bg-slate-50/40 p-5">
            {items.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center px-4 text-center">
                <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-3xl bg-linear-to-br from-pink-50 to-rose-100/70 text-[#e6206b] shadow-inner">
                  <svg
                    className="h-9 w-9"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={1.7}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 0 0-3 3h15.75m-12.75-3h11.218c1.121-2.3 2.1-4.684 2.924-7.138a60.114 60.114 0 0 0-16.536-1.84M7.5 14.25 5.106 5.272M6 20.25a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0Zm12.75 0a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0Z"
                    />
                  </svg>
                </div>
                <p className="text-base font-extrabold text-[#2d2a4a]">Tu carrito está vacío</p>
                <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-gray-500">
                  Agrega tus diseños favoritos y descárgalos al instante después de confirmar tu
                  pago.
                </p>
                <button
                  type="button"
                  onClick={cerrarCarrito}
                  className="mt-5 cursor-pointer rounded-2xl bg-pink-50 px-6 py-2.5 text-xs font-extrabold text-[#e6206b] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#e6206b] hover:text-white hover:shadow-md hover:shadow-pink-200"
                >
                  Seguir explorando
                </button>
              </div>
            ) : (
              items.map((item, index) => {
                const isRemoving = removingIds.includes(item.id);

                return (
                  /* Wrapper exterior relative para que las caritas salgan sin cortarse */
                  <div
                    key={item.id}
                    className={`relative grid transition-[grid-template-rows,margin] delay-150 duration-450 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      isRemoving ? 'mb-0 grid-rows-[0fr]' : 'mb-3 grid-rows-[1fr] last:mb-0'
                    }`}
                  >
                    {/* Destello de caritas tristes y corazones rotos */}
                    <EfectoEliminar activo={isRemoving} />

                    <div className="overflow-hidden">
                      <div
                        style={{
                          animationDelay: isOpen && !isRemoving ? `${index * 45}ms` : '0ms',
                        }}
                        className={`group flex items-center gap-3.5 rounded-2xl border p-3 shadow-[0_4px_16px_rgba(230,32,107,0.04)] ${
                          isRemoving
                            ? 'cart-item-exit pointer-events-none border-rose-200 bg-rose-50/80'
                            : 'cart-item-enter border-pink-100/80 bg-white transition-all duration-250 hover:-translate-y-0.5 hover:border-pink-200 hover:shadow-[0_8px_20px_rgba(230,32,107,0.09)]'
                        }`}
                      >
                        <a
                          href={item.slug}
                          onClick={cerrarCarrito}
                          className="h-18 w-18 shrink-0 overflow-hidden rounded-xl border border-pink-100/60 bg-pink-50"
                        >
                          <img
                            src={item.imagen}
                            alt={item.nombre}
                            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                        </a>

                        <div className="min-w-0 flex-1">
                          <a
                            href={item.slug}
                            onClick={cerrarCarrito}
                            className="line-clamp-2 text-sm leading-snug font-extrabold text-[#2d2a4a] transition-colors hover:text-[#e6206b]"
                          >
                            {item.nombre}
                          </a>

                          {item.formato && (
                            <span className="mt-1 inline-block rounded-md bg-pink-50 px-2 py-0.5 text-[10px] font-extrabold tracking-wide text-[#e6206b] uppercase">
                              {item.formato}
                            </span>
                          )}

                          <div className="mt-1.5 flex items-baseline gap-2">
                            <span className="text-sm font-extrabold text-[#e6206b]">
                              S/ {Number(item.precioSoles).toFixed(2)}
                            </span>
                            {item.precioDolares && (
                              <span className="text-[11px] font-bold text-gray-400">
                                ($ {Number(item.precioDolares).toFixed(2)})
                              </span>
                            )}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleEliminar(item.id)}
                          aria-label={`Quitar ${item.nombre} del carrito`}
                          className="shrink-0 cursor-pointer rounded-xl p-2 text-gray-400 transition-all duration-200 hover:scale-110 hover:rotate-6 hover:bg-rose-50 hover:text-rose-600 active:scale-90"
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
                              d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0"
                            />
                          </svg>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Footer con totales y botón de compra */}
          {items.length > 0 && (
            <div className="space-y-4 border-t border-pink-100 bg-white p-5 shadow-[0_-8px_24px_rgba(45,42,74,0.04)] sm:rounded-bl-3xl">
              <div className="rounded-2xl border border-pink-100/70 bg-pink-50/40 px-4 py-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-gray-600">Total a pagar</span>
                  <span className="text-2xl font-extrabold text-[#e6206b]">
                    S/ {totalSoles.toFixed(2)}
                  </span>
                </div>
                {totalDolares > 0 && (
                  <div className="mt-0.5 flex items-center justify-end">
                    <span className="text-xs font-bold text-gray-400">
                      Aprox. $ {totalDolares.toFixed(2)} USD
                    </span>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <a
                  href="/checkout"
                  onClick={cerrarCarrito}
                  className="group relative flex w-full items-center justify-center gap-2.5 rounded-2xl bg-linear-to-r from-[#e6206b] via-[#ff4b8b] to-[#e6206b] bg-size-[200%_auto] px-6 py-3.5 text-sm font-extrabold text-white shadow-md shadow-pink-200/80 transition-all duration-300 hover:-translate-y-1 hover:bg-right hover:shadow-[0_14px_30px_-6px_rgba(230,32,107,0.6)] active:translate-y-0 active:scale-[0.98]"
                >
                  <EfectoHover tipo="corazones" conDestello roundedClass="rounded-2xl" />

                  <span className="relative z-10 tracking-wide">Finalizar compra</span>
                  <svg
                    className="relative z-10 h-4 w-4 transition-transform duration-300 group-hover:translate-x-1"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2.5}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3"
                    />
                  </svg>
                </a>

                <button
                  type="button"
                  onClick={vaciarCarrito}
                  className="w-full cursor-pointer py-1.5 text-xs font-bold text-gray-400 transition-colors hover:text-rose-600"
                >
                  Vaciar carrito
                </button>
              </div>
            </div>
          )}
        </aside>
      </div>

      {/* Animaciones de entrada y salida de tarjetas */}
      <style>{`
        .cart-item-enter {
          animation: cartItemIn 0.35s cubic-bezier(0.16, 1, 0.3, 1) backwards;
        }

        .cart-item-exit {
          animation: cartItemOut 0.48s cubic-bezier(0.4, 0, 0.2, 1) forwards;
        }

        @keyframes cartItemIn {
          from {
            opacity: 0;
            transform: translateX(22px) scale(0.98);
          }
          to {
            opacity: 1;
            transform: translateX(0) scale(1);
          }
        }

        @keyframes cartItemOut {
          0% {
            opacity: 1;
            transform: scale(1);
            filter: blur(0px);
          }
          35% {
            opacity: 0.85;
            transform: scale(0.96);
            filter: blur(0px);
          }
          100% {
            opacity: 0;
            transform: scale(0.88) translateY(-6px);
            filter: blur(3px);
          }
        }
      `}</style>
    </>
  );
}
