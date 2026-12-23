import type { CartItem } from '../../stores/cartStore';
import { formatearMonto, resolverUrl, type Moneda } from './checkout.utils';

interface CheckoutOrderSummaryProps {
  items: CartItem[];
  subtotalSoles: number;
  subtotalDolares: number | null;
  monedaActiva?: Moneda;
  onRemove: (id: number) => void;
  disabled?: boolean;
}

export default function CheckoutOrderSummary({
  items,
  subtotalSoles,
  subtotalDolares,
  monedaActiva = 'PEN',
  onRemove,
  disabled = false,
}: CheckoutOrderSummaryProps) {
  const esUsd = monedaActiva === 'USD' && subtotalDolares !== null;
  const moneda: Moneda = esUsd ? 'USD' : 'PEN';
  const totalActivo = esUsd && subtotalDolares !== null ? subtotalDolares : subtotalSoles;

  return (
    <aside className="lg:sticky lg:top-24 lg:col-span-5">
      <div className="rounded-3xl border border-pink-100/80 bg-white p-6 shadow-[0_12px_40px_rgba(230,32,107,0.08)] sm:p-7">
        <div className="mb-4 flex items-center justify-between border-b border-pink-100/80 pb-4">
          <h2 className="text-lg font-extrabold text-[#2d2a4a]">Resumen del pedido</h2>
          <span className="rounded-full bg-pink-50 px-2.5 py-1 text-[11px] font-extrabold text-[#e6206b]">
            {items.length} {items.length === 1 ? 'ítem' : 'ítems'}
          </span>
        </div>

        <div className="max-h-85 divide-y divide-pink-100/70 overflow-y-auto pr-1">
          {items.map((item) => {
            const imgUrl = resolverUrl(item.imagen);
            const precioItem = esUsd
              ? Number(item.precioDolares) || 0
              : Number(item.precioSoles) || 0;

            return (
              <div key={item.id} className="flex items-center gap-3.5 py-3.5">
                <div className="h-14 w-14 shrink-0 overflow-hidden rounded-2xl border border-pink-100 bg-slate-50">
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

                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-extrabold text-[#2d2a4a] sm:text-sm">
                    {item.nombre}
                  </p>
                  {item.formato && (
                    <span className="mt-0.5 inline-block rounded-md bg-pink-50 px-1.5 py-0.5 text-[11px] font-bold text-[#e6206b]">
                      {item.formato}
                    </span>
                  )}
                </div>

                <div className="flex flex-col items-end gap-1">
                  <span className="text-xs font-extrabold text-[#2d2a4a] sm:text-sm">
                    {formatearMonto(precioItem, moneda)}
                  </span>
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => onRemove(item.id)}
                    className="cursor-pointer text-[11px] font-bold text-gray-400 transition-colors hover:text-rose-500 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Quitar
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-4 space-y-2.5 border-t border-pink-100/80 pt-4 text-xs font-bold text-gray-500">
          <div className="flex items-center justify-between">
            <span>Subtotal</span>
            <span className="text-[#2d2a4a]">{formatearMonto(totalActivo, moneda)}</span>
          </div>
          <div className="flex items-center justify-between">
            <span>Entrega digital</span>
            <span className="text-emerald-600">Gratis</span>
          </div>
          <div className="flex items-center justify-between border-t border-pink-100/80 pt-3 text-base font-extrabold text-[#2d2a4a]">
            <span>Total a pagar</span>
            <span className={esUsd ? 'text-[#0070ba]' : 'text-[#e6206b]'}>
              {formatearMonto(totalActivo, moneda)}
            </span>
          </div>

          {esUsd ? (
            <p className="text-right text-[11px] font-semibold text-gray-400">
              Referencia en soles: {formatearMonto(subtotalSoles, 'PEN')}
            </p>
          ) : (
            subtotalDolares !== null && (
              <p className="text-right text-[11px] font-semibold text-gray-400">
                Referencia en dólares: {formatearMonto(subtotalDolares, 'USD')}
              </p>
            )
          )}
        </div>
      </div>
    </aside>
  );
}
