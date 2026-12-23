import EfectoHover from '../ui/EfectoHover';
import { formatearMonto, type OrdenConfirmada } from './checkout.utils';

interface CheckoutSuccessCardProps {
  orden: OrdenConfirmada;
}

export default function CheckoutSuccessCard({ orden }: CheckoutSuccessCardProps) {
  const estaPagada = orden.estado === 'pagado';
  const esPayPal = orden.metodoPago?.toLowerCase().includes('paypal') || orden.moneda === 'USD';

  const textoEstado = estaPagada
    ? 'ya está confirmado y tus archivos están listos para descargar.'
    : esPayPal
      ? 'está registrado. En cuanto PayPal confirme tu pago, se habilitarán tus descargas en Mis Compras.'
      : 'está registrado. En cuanto Culqi confirme tu pago por QR, PagoEfectivo o Cuotéalo, se habilitarán tus descargas en Mis Compras.';

  return (
    <div
      className={`mx-auto max-w-lg rounded-3xl border bg-white p-8 text-center font-['Quicksand'] shadow-[0_12px_40px_rgba(230,32,107,0.08)] sm:p-10 ${
        estaPagada ? 'border-emerald-100' : 'border-amber-100'
      }`}
    >
      <div
        className={`mx-auto mb-5 flex h-18 w-18 items-center justify-center rounded-3xl ${
          estaPagada ? 'bg-emerald-50 text-emerald-500' : 'bg-amber-50 text-amber-500'
        }`}
      >
        {estaPagada ? (
          <svg
            className="h-9 w-9"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2.4}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
          </svg>
        ) : (
          <svg
            className="h-9 w-9"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M12 6v6h4.5m4.5 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"
            />
          </svg>
        )}
      </div>

      <span
        className={`inline-block rounded-full border px-3.5 py-1 text-[11px] font-extrabold tracking-wide ${
          estaPagada
            ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
            : 'border-amber-200 bg-amber-50 text-amber-700'
        }`}
      >
        {estaPagada ? 'Pago confirmado' : 'Esperando confirmación de pago'}
      </span>

      <h1 className="mt-3 text-2xl font-extrabold text-[#2d2a4a]">
        {estaPagada ? '¡Gracias por tu compra!' : '¡Pedido registrado!'}
      </h1>

      <p className="mt-2 text-sm font-semibold text-gray-500">
        Tu pedido <span className="font-extrabold text-[#e6206b]">#{orden.codigo}</span> por{' '}
        <span className="font-extrabold text-[#2d2a4a]">
          {formatearMonto(orden.total, orden.moneda)}
        </span>
        {orden.metodoPago ? (
          <>
            {' '}
            vía <span className="font-extrabold text-[#2d2a4a]">{orden.metodoPago}</span>
          </>
        ) : null}{' '}
        {textoEstado}
      </p>

      <div className="mt-6 space-y-2.5">
        <a
          href="/mis-compras"
          className="group relative flex w-full items-center justify-center rounded-2xl bg-linear-to-r from-[#e6206b] via-[#ff4b8b] to-[#e6206b] bg-size-[200%_auto] px-6 py-3.5 text-sm font-extrabold text-white shadow-md shadow-pink-200/80 transition-all hover:-translate-y-0.5 hover:bg-right"
        >
          <EfectoHover tipo="estrellas" conDestello roundedClass="rounded-2xl" />
          <span className="relative z-10">
            {estaPagada ? 'Ir a descargar mis archivos' : 'Ver estado en Mis Compras'}
          </span>
        </a>

        <a
          href="/"
          className="flex w-full items-center justify-center rounded-2xl border border-pink-100 bg-white px-6 py-3 text-xs font-extrabold text-gray-500 transition-colors hover:bg-pink-50 hover:text-[#e6206b]"
        >
          Seguir explorando la tienda
        </a>
      </div>
    </div>
  );
}
