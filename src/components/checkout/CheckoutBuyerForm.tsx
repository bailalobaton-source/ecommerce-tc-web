import type { CartItem } from '../../stores/cartStore';
import EfectoHover from '../ui/EfectoHover';
import CheckoutPayPalButtons from './CheckoutPayPalButtons';
import {
  calcularMetodosLocales,
  formatearMonto,
  type BuyerFormData,
  type MetodoPago,
  type OrdenConfirmada,
} from './checkout.utils';

interface CheckoutBuyerFormProps {
  token: string;
  correo: string;
  buyerForm: BuyerFormData;
  onChange: (field: keyof BuyerFormData, value: string) => void;
  items: CartItem[];
  metodoPago: MetodoPago;
  onChangeMetodoPago: (metodo: MetodoPago) => void;
  totalSoles: number;
  subtotalDolares: number | null;
  submitting: boolean;
  statusMessage?: string;
  errorMessage?: string;
  onSubmit: (e: React.FormEvent) => void;
  onPayPalSuccess: (orden: OrdenConfirmada) => void;
  onPayPalError: (mensaje: string) => void;
  onPayPalBusy: (busy: boolean, message?: string) => void;
}

export default function CheckoutBuyerForm({
  token,
  correo,
  buyerForm,
  onChange,
  items,
  metodoPago,
  onChangeMetodoPago,
  totalSoles,
  subtotalDolares,
  submitting,
  statusMessage = '',
  errorMessage = '',
  onSubmit,
  onPayPalSuccess,
  onPayPalError,
  onPayPalBusy,
}: CheckoutBuyerFormProps) {
  const metodos = calcularMetodosLocales(totalSoles);
  const puedeUsarPayPal = subtotalDolares !== null && subtotalDolares > 0;
  const esPayPal = metodoPago === 'paypal' && puedeUsarPayPal;

  const canales = [
    {
      id: 'tarjeta',
      nombre: 'Tarjeta',
      detalle: 'Crédito / débito',
      habilitado: metodos.tarjeta,
      badge: 'Inmediato',
    },
    {
      id: 'yape',
      nombre: 'Yape',
      detalle: 'Código de aprobación',
      habilitado: metodos.yape,
      badge: 'Inmediato',
    },
    {
      id: 'billetera',
      nombre: 'Plin / Yape QR',
      detalle: 'S/ 6 a S/ 500',
      habilitado: metodos.billetera,
      badge: 'QR',
    },
    {
      id: 'pagoefectivo',
      nombre: 'PagoEfectivo',
      detalle: 'Banca móvil y agentes',
      habilitado: metodos.bancaMovil || metodos.agente,
      badge: 'CIP',
    },
    {
      id: 'cuotealo',
      nombre: 'Cuotéalo BCP',
      detalle: 'Desde S/ 100',
      habilitado: metodos.cuotealo,
      badge: 'Cuotas',
    },
  ];

  const handleFormSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    if (esPayPal) {
      e.preventDefault();
      return;
    }
    onSubmit(e);
  };

  return (
    <form id="checkout-form" onSubmit={handleFormSubmit} className="space-y-5">
      {/* Bloque 1: Datos del comprador */}
      <section className="rounded-3xl border border-pink-100/80 bg-white p-6 shadow-[0_12px_40px_rgba(230,32,107,0.08)] sm:p-7">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2 border-b border-pink-100/80 pb-4">
          <div>
            <span className="text-[11px] font-extrabold tracking-wide text-[#e6206b] uppercase">
              Paso 1
            </span>
            <h2 className="text-lg font-extrabold text-[#2d2a4a]">Datos del comprador</h2>
          </div>

          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-extrabold text-emerald-700">
            Correo verificado
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="co-nombre"
              className="mb-1.5 block text-xs font-extrabold text-[#2d2a4a]"
            >
              Nombres <span className="text-[#e6206b]">*</span>
            </label>
            <input
              id="co-nombre"
              type="text"
              required
              value={buyerForm.nombre}
              onChange={(e) => onChange('nombre', e.target.value)}
              className="w-full rounded-2xl border border-pink-100 bg-slate-50/70 px-4 py-3 text-sm font-semibold text-gray-700 focus:border-[#ff4b8b] focus:bg-white focus:ring-4 focus:ring-pink-100 focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="co-apellidos"
              className="mb-1.5 block text-xs font-extrabold text-[#2d2a4a]"
            >
              Apellidos <span className="text-[#e6206b]">*</span>
            </label>
            <input
              id="co-apellidos"
              type="text"
              required
              value={buyerForm.apellidos}
              onChange={(e) => onChange('apellidos', e.target.value)}
              className="w-full rounded-2xl border border-pink-100 bg-slate-50/70 px-4 py-3 text-sm font-semibold text-gray-700 focus:border-[#ff4b8b] focus:bg-white focus:ring-4 focus:ring-pink-100 focus:outline-none"
            />
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="co-correo"
              className="mb-1.5 block text-xs font-extrabold text-[#2d2a4a]"
            >
              Correo de entrega
            </label>
            <input
              id="co-correo"
              type="email"
              value={correo}
              readOnly
              disabled
              className="w-full cursor-not-allowed rounded-2xl border border-slate-200 bg-slate-100/80 px-4 py-3 text-sm font-semibold text-gray-500"
            />
          </div>
          <div>
            <label
              htmlFor="co-telefono"
              className="mb-1.5 block text-xs font-extrabold text-[#2d2a4a]"
            >
              Teléfono / WhatsApp <span className="font-semibold text-gray-400">(Opcional)</span>
            </label>
            <input
              id="co-telefono"
              type="tel"
              value={buyerForm.telefono}
              onChange={(e) => onChange('telefono', e.target.value)}
              placeholder="Ej. 987654321"
              className="w-full rounded-2xl border border-pink-100 bg-slate-50/70 px-4 py-3 text-sm font-semibold text-gray-700 placeholder:font-normal placeholder:text-gray-400 focus:border-[#ff4b8b] focus:bg-white focus:ring-4 focus:ring-pink-100 focus:outline-none"
            />
          </div>
        </div>

        <div className="mt-4">
          <label htmlFor="co-notas" className="mb-1.5 block text-xs font-extrabold text-[#2d2a4a]">
            Nota adicional <span className="font-semibold text-gray-400">(Opcional)</span>
          </label>
          <textarea
            id="co-notas"
            rows={2}
            value={buyerForm.notas}
            onChange={(e) => onChange('notas', e.target.value)}
            placeholder="¿Algún comentario sobre tu compra?"
            className="w-full resize-none rounded-2xl border border-pink-100 bg-slate-50/70 px-4 py-3 text-sm font-semibold text-gray-700 placeholder:font-normal placeholder:text-gray-400 focus:border-[#ff4b8b] focus:bg-white focus:ring-4 focus:ring-pink-100 focus:outline-none"
          />
        </div>
      </section>

      {/* Bloque 2: Selector de pasarela y pago (Culqi / PayPal) */}
      <section className="rounded-3xl border border-pink-100/80 bg-white p-6 shadow-[0_12px_40px_rgba(230,32,107,0.08)] sm:p-7">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="text-[11px] font-extrabold tracking-wide text-[#e6206b] uppercase">
              Paso 2
            </span>
            <h2 className="text-lg font-extrabold text-[#2d2a4a]">Método de pago</h2>
          </div>

          <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[11px] font-extrabold text-slate-600">
            <svg
              className="h-3.5 w-3.5 text-emerald-500"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2.2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M16.5 10.5V6.75a4.5 4.5 0 1 0-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 0 0 2.25-2.25v-6.75a2.25 2.25 0 0 0-2.25-2.25H6.75a2.25 2.25 0 0 0-2.25 2.25v6.75a2.25 2.25 0 0 0 2.25 2.25Z"
              />
            </svg>
            {esPayPal ? 'Dólares (USD)' : 'Soles (PEN)'}
          </span>
        </div>

        {/* Selector de pasarela */}
        <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            type="button"
            disabled={submitting}
            onClick={() => onChangeMetodoPago('culqi')}
            className={`cursor-pointer rounded-2xl border-2 p-4 text-left transition-all disabled:cursor-not-allowed disabled:opacity-60 ${
              !esPayPal
                ? 'border-[#e6206b] bg-pink-50/45 shadow-2xs'
                : 'border-slate-200 bg-white hover:border-pink-200'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-extrabold text-[#2d2a4a]">Perú • Soles</p>
              <span className="rounded-md bg-white px-2 py-0.5 text-[10px] font-extrabold text-[#e6206b] shadow-2xs">
                PEN
              </span>
            </div>
            <p className="mt-1 text-[11px] font-semibold text-gray-500">
              Tarjeta, Yape, Plin QR, PagoEfectivo o Cuotéalo vía Culqi.
            </p>
          </button>

          <button
            type="button"
            disabled={submitting || !puedeUsarPayPal}
            onClick={() => onChangeMetodoPago('paypal')}
            className={`rounded-2xl border-2 p-4 text-left transition-all ${
              !puedeUsarPayPal
                ? 'cursor-not-allowed border-slate-100 bg-slate-50 opacity-60'
                : esPayPal
                  ? 'cursor-pointer border-[#0070ba] bg-sky-50/50 shadow-2xs'
                  : 'cursor-pointer border-slate-200 bg-white hover:border-sky-200'
            } disabled:opacity-60`}
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-extrabold text-[#2d2a4a]">Internacional • Dólares</p>
              <span className="rounded-md bg-white px-2 py-0.5 text-[10px] font-extrabold text-[#0070ba] shadow-2xs">
                USD
              </span>
            </div>
            <p className="mt-1 text-[11px] font-semibold text-gray-500">
              {puedeUsarPayPal
                ? 'Saldo PayPal o tarjeta internacional.'
                : 'Uno o más productos no tienen precio en USD.'}
            </p>
          </button>
        </div>

        {/* Contenido dinámico según pasarela elegida */}
        {!esPayPal ? (
          <>
            <p className="mb-4 text-xs font-semibold text-gray-500">
              Al hacer clic en pagar se abrirá la ventana segura de Culqi para que elijas tu medio
              de pago preferido:
            </p>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {canales.map((canal) => (
                <div
                  key={canal.id}
                  className={`rounded-2xl border p-3 transition-colors ${
                    canal.habilitado
                      ? 'border-pink-100 bg-pink-50/35'
                      : 'border-slate-100 bg-slate-50/70 opacity-55'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <p className="text-xs font-extrabold text-[#2d2a4a]">{canal.nombre}</p>
                    <span
                      className={`rounded-md px-1.5 py-0.5 text-[10px] font-extrabold ${
                        canal.habilitado
                          ? 'bg-white text-[#e6206b] shadow-2xs'
                          : 'bg-slate-200/70 text-slate-500'
                      }`}
                    >
                      {canal.habilitado ? canal.badge : 'No disp.'}
                    </span>
                  </div>
                  <p className="mt-1 text-[10px] font-semibold text-gray-500">{canal.detalle}</p>
                </div>
              ))}
            </div>
          </>
        ) : (
          <div className="space-y-4">
            <p className="text-xs font-semibold text-gray-500">
              Se cobrarán{' '}
              <span className="font-extrabold text-[#2d2a4a]">
                {formatearMonto(subtotalDolares ?? 0, 'USD')}
              </span>{' '}
              a través de PayPal. Al aprobarse el pago, tus archivos se habilitarán al instante en
              Mis Compras.
            </p>

            {subtotalDolares !== null && (
              <div
                className={submitting ? 'pointer-events-none opacity-60 transition-opacity' : ''}
              >
                <CheckoutPayPalButtons
                  token={token}
                  correo={correo}
                  buyerForm={buyerForm}
                  items={items}
                  subtotalDolares={subtotalDolares}
                  onSuccess={onPayPalSuccess}
                  onError={onPayPalError}
                  onBusyChange={onPayPalBusy}
                />
              </div>
            )}
          </div>
        )}

        {/* Mensajes compartidos de estado y error */}
        {statusMessage && (
          <div className="mt-4 flex items-center justify-center gap-2 rounded-2xl border border-pink-100 bg-pink-50/60 px-4 py-3 text-xs font-bold text-[#e6206b]">
            <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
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
            <span>{statusMessage}</span>
          </div>
        )}

        {errorMessage && (
          <div className="mt-4 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-bold text-rose-600">
            {errorMessage}
          </div>
        )}

        {/* Botón principal solo visible para Culqi (PayPal renderiza sus propios botones) */}
        {!esPayPal && (
          <>
            <button
              type="submit"
              disabled={submitting}
              className="group relative mt-6 flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-linear-to-r from-[#e6206b] via-[#ff4b8b] to-[#e6206b] bg-size-[200%_auto] px-6 py-4 text-sm font-extrabold text-white shadow-md shadow-pink-200/80 transition-all duration-300 hover:-translate-y-0.5 hover:bg-right disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
            >
              <EfectoHover tipo="estrellas" conDestello roundedClass="rounded-2xl" />
              <span className="relative z-10">
                {submitting
                  ? statusMessage || 'Preparando pago...'
                  : `Pagar ${formatearMonto(totalSoles, 'PEN')} con Culqi`}
              </span>
            </button>

            <p className="mt-3 text-center text-[11px] font-semibold text-gray-400">
              Con tarjeta o Yape el acceso es inmediato. Con Plin/Yape QR, PagoEfectivo o Cuotéalo
              se activa al confirmarse el pago.
            </p>
          </>
        )}
      </section>
    </form>
  );
}
