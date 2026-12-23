import EfectoHover from '../ui/EfectoHover';

export default function CheckoutEmptyState() {
  return (
    <div className="mx-auto max-w-lg rounded-3xl border border-pink-100/80 bg-white p-10 text-center font-['Quicksand'] shadow-[0_12px_40px_rgba(230,32,107,0.08)]">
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
            d="M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 0 0-3 3h15.75m-12.75-3h11.218c1.121-2.3 2.1-4.684 2.924-7.138a60.114 60.114 0 0 0-16.536-1.84M7.5 14.25 5.106 5.272M6 20.25a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0Zm12.75 0a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0Z"
          />
        </svg>
      </div>

      <h1 className="text-2xl font-extrabold text-[#2d2a4a]">Tu carrito está vacío</h1>
      <p className="mt-2 text-sm font-semibold text-gray-500">
        Agrega tus diseños digitales favoritos para continuar con la compra.
      </p>

      <a
        href="/"
        className="group relative mt-6 inline-flex items-center justify-center rounded-2xl bg-linear-to-r from-[#e6206b] via-[#ff4b8b] to-[#e6206b] bg-size-[200%_auto] px-7 py-3.5 text-sm font-extrabold text-white shadow-md shadow-pink-200/80 transition-all hover:-translate-y-0.5 hover:bg-right"
      >
        <EfectoHover tipo="estrellas" conDestello roundedClass="rounded-2xl" />
        <span className="relative z-10">Explorar diseños</span>
      </a>
    </div>
  );
}
