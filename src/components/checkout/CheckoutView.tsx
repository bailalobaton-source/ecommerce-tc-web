import { useEffect, useMemo, useState } from 'react';
import { useStore } from '@nanostores/react';
import { $authSession, cerrarSesionUsuario } from '../../stores/authStore';
import {
  $cartItems,
  eliminarDelCarrito,
  vaciarCarrito,
  type CartItem,
} from '../../stores/cartStore';
import CheckoutAuthCard from './CheckoutAuthCard';
import CheckoutBuyerForm from './CheckoutBuyerForm';
import CheckoutEmptyState from './CheckoutEmptyState';
import CheckoutOrderSummary from './CheckoutOrderSummary';
import CheckoutSuccessCard from './CheckoutSuccessCard';
import {
  CULQI_PUBLIC_KEY,
  ORDENES_BASE_URL,
  type BuyerFormData,
  type CulqiOrderResponse,
  type MetodoPago,
  type Moneda,
  type OrdenConfirmada,
} from './checkout.utils';

export default function CheckoutView() {
  const session = useStore($authSession);
  const rawCart = useStore($cartItems);
  const [mounted, setMounted] = useState(false);

  const [initialAuthError, setInitialAuthError] = useState('');
  const [buyerForm, setBuyerForm] = useState<BuyerFormData>({
    nombre: '',
    apellidos: '',
    telefono: '',
    notas: '',
  });
  const [metodoPago, setMetodoPago] = useState<MetodoPago>('culqi');

  const [submitting, setSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [checkoutError, setCheckoutError] = useState('');
  const [ordenCreada, setOrdenCreada] = useState<OrdenConfirmada | null>(null);

  useEffect(() => {
    setMounted(true);

    const params = new URLSearchParams(window.location.search);
    if (params.get('error') === 'google') {
      setInitialAuthError('No se pudo iniciar sesión con Google. Inténtalo nuevamente.');
    }
  }, []);

  useEffect(() => {
    if (!session?.user) return;
    setBuyerForm((prev) => ({
      ...prev,
      nombre: prev.nombre || session.user.nombre || '',
      apellidos: prev.apellidos || session.user.apellidos || '',
      telefono: prev.telefono || session.user.telefono || '',
    }));
  }, [session?.user]);

  const items = useMemo<CartItem[]>(() => {
    return Array.isArray(rawCart) ? rawCart : [];
  }, [rawCart]);

  const subtotalSoles = useMemo(() => {
    const suma = items.reduce((acc, item) => acc + (Number(item.precioSoles) || 0), 0);
    return Number(suma.toFixed(2));
  }, [items]);

  const subtotalDolares = useMemo(() => {
    if (items.length === 0) return null;
    let suma = 0;
    for (const item of items) {
      const precio = Number(item.precioDolares);
      if (!Number.isFinite(precio) || precio <= 0) return null;
      suma += precio;
    }
    return Number(suma.toFixed(2));
  }, [items]);

  const monedaActiva: Moneda = metodoPago === 'paypal' && subtotalDolares !== null ? 'USD' : 'PEN';

  // Si algún ítem del carrito no tiene precio en USD mientras PayPal está elegido, volver a Culqi
  useEffect(() => {
    if (metodoPago === 'paypal' && subtotalDolares === null) {
      setMetodoPago('culqi');
    }
  }, [metodoPago, subtotalDolares]);

  const handleBuyerChange = (field: keyof BuyerFormData, value: string) => {
    setBuyerForm((prev) => ({ ...prev, [field]: value }));
    if (checkoutError) setCheckoutError('');
  };

  const handleChangeMetodoPago = (metodo: MetodoPago) => {
    setMetodoPago(metodo);
    if (checkoutError) setCheckoutError('');
  };

  const handlePayPalSuccess = (orden: OrdenConfirmada) => {
    setOrdenCreada(orden);
    vaciarCarrito();
    setSubmitting(false);
    setStatusMessage('');
    setCheckoutError('');
  };

  const handlePayPalBusy = (busy: boolean, message = '') => {
    setSubmitting(busy);
    setStatusMessage(message);
  };

  const abrirModalCulqi = (
    ordenLocal: { id: string; codigo: string; total: number },
    culqiData: CulqiOrderResponse
  ) => {
    if (!window.CulqiCheckout) {
      setCheckoutError(
        'No se pudo cargar la pasarela de Culqi. Recarga la página o desactiva tu bloqueador de scripts.'
      );
      setSubmitting(false);
      setStatusMessage('');
      return;
    }

    if (!CULQI_PUBLIC_KEY) {
      setCheckoutError('Falta configurar PUBLIC_CULQI_PUBLIC_KEY en el .env del frontend.');
      setSubmitting(false);
      setStatusMessage('');
      return;
    }

    if (!session) return;

    const culqi = new window.CulqiCheckout(CULQI_PUBLIC_KEY, {
      settings: {
        title: 'Team Crafter',
        currency: culqiData.currency,
        amount: culqiData.amount,
        order: culqiData.orderId,
      },
      client: {
        email: session.user.correo,
      },
      options: {
        lang: 'es',
        modal: true,
        installments: false,
        paymentMethods: culqiData.paymentMethods,
      },
    });

    culqi.culqi = async () => {
      // Caso 1: Tarjeta o Yape con código de aprobación (cargo inmediato)
      if (culqi.token?.id) {
        const tokenId = culqi.token.id;
        const email = culqi.token.email || session.user.correo;
        const esYape = culqi.token.type === 'yape' || String(tokenId).startsWith('ype_');

        culqi.close();
        setSubmitting(true);
        setStatusMessage('Confirmando tu pago con Culqi...');
        setCheckoutError('');

        try {
          const payRes = await fetch(`${ORDENES_BASE_URL}/${ordenLocal.id}/pagar-token`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${session.token}`,
            },
            body: JSON.stringify({
              tokenId,
              email,
              metodo: esYape ? 'yape' : 'tarjeta',
            }),
          });

          const payData = await payRes.json().catch(() => ({}));

          if (payRes.status === 401) {
            cerrarSesionUsuario();
            window.location.replace('/login?redirect=/checkout');
            return;
          }

          if (!payRes.ok) {
            throw new Error(payData.message || 'El pago fue rechazado. Intenta con otro medio.');
          }

          const ordenFinal = payData.orden || ordenLocal;
          setOrdenCreada({
            codigo: ordenFinal.codigo || ordenLocal.codigo,
            total: Number(ordenFinal.total ?? ordenLocal.total),
            moneda: 'PEN',
            estado: 'pagado',
            metodoPago: ordenFinal.metodoPago,
          });
          vaciarCarrito();
        } catch (err) {
          setCheckoutError(
            err instanceof Error
              ? err.message
              : 'No se pudo completar el cobro. Inténtalo nuevamente.'
          );
        } finally {
          setSubmitting(false);
          setStatusMessage('');
        }
        return;
      }

      // Caso 2: Plin / Yape QR, PagoEfectivo o Cuotéalo BCP (flujo con orden Culqi)
      if (culqi.order) {
        const estadoPagado = culqi.order.state === 'paid';
        if (estadoPagado) {
          culqi.close();
        }

        setOrdenCreada({
          codigo: ordenLocal.codigo,
          total: Number(ordenLocal.total),
          moneda: 'PEN',
          estado: estadoPagado ? 'pagado' : 'pendiente',
          metodoPago: 'Culqi',
        });
        vaciarCarrito();
        setSubmitting(false);
        setStatusMessage('');
        return;
      }

      // Caso 3: Error devuelto por el modal de Culqi
      if (culqi.error) {
        setCheckoutError(culqi.error.user_message || 'Ocurrió un problema en la ventana de pago.');
        setSubmitting(false);
        setStatusMessage('');
      }
    };

    // El modal de Culqi ya está abierto; liberamos el botón para que el usuario pueda reintentar si lo cierra
    setSubmitting(false);
    setStatusMessage('');
    culqi.open();
  };

  const handlePagar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session || items.length === 0 || submitting || metodoPago !== 'culqi') return;

    setCheckoutError('');

    const nombre = buyerForm.nombre.trim();
    const apellidos = buyerForm.apellidos.trim();
    const telefono = buyerForm.telefono.trim();

    if (!nombre || !apellidos) {
      setCheckoutError('Ingresa tus nombres y apellidos para continuar.');
      return;
    }

    if (session.user.emailVerified !== true) {
      window.location.href = '/verificar-correo?redirect=/checkout';
      return;
    }

    if (!window.CulqiCheckout) {
      setCheckoutError(
        'La pasarela de Culqi todavía no está disponible. Verifica que el script esté cargado en /checkout.'
      );
      return;
    }

    setSubmitting(true);
    setStatusMessage('Creando tu orden de pago...');

    try {
      const res = await fetch(ORDENES_BASE_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.token}`,
        },
        body: JSON.stringify({
          cliente: {
            nombre,
            apellidos,
            correo: session.user.correo,
            telefono,
          },
          notas: buyerForm.notas.trim() || undefined,
          items: items.map((item) => ({
            productoId: item.id,
            cantidad: 1,
          })),
        }),
      });

      const data = await res.json().catch(() => ({}));

      if (res.status === 401) {
        cerrarSesionUsuario();
        window.location.replace('/login?redirect=/checkout');
        return;
      }

      if (res.status === 403 && data.code === 'EMAIL_NOT_VERIFIED') {
        window.location.href = '/verificar-correo?redirect=/checkout';
        return;
      }

      if (!res.ok) {
        throw new Error(
          data.message || 'No pudimos inicializar tu pedido en Culqi. Inténtalo nuevamente.'
        );
      }

      if (!data.orden?.id || !data.culqi?.orderId) {
        throw new Error('La respuesta del servidor no incluyó la orden de Culqi.');
      }

      abrirModalCulqi(
        {
          id: data.orden.id,
          codigo: data.orden.codigo,
          total: Number(data.orden.total ?? subtotalSoles),
        },
        data.culqi as CulqiOrderResponse
      );
    } catch (err) {
      setCheckoutError(
        err instanceof Error ? err.message : 'Ocurrió un error al conectar con el servidor.'
      );
      setSubmitting(false);
      setStatusMessage('');
    }
  };

  if (!mounted) {
    return (
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="h-115 animate-pulse rounded-3xl border border-pink-100 bg-white lg:col-span-7" />
        <div className="h-95 animate-pulse rounded-3xl border border-pink-100 bg-white lg:col-span-5" />
      </div>
    );
  }

  if (ordenCreada) {
    return <CheckoutSuccessCard orden={ordenCreada} />;
  }

  if (items.length === 0) {
    return <CheckoutEmptyState />;
  }

  return (
    <div className="space-y-6 font-['Quicksand']">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="inline-flex items-center rounded-full border border-pink-200/70 bg-pink-50 px-3 py-1 text-[11px] font-extrabold tracking-wide text-[#e6206b]">
            Entrega digital inmediata
          </span>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-[#2d2a4a] sm:text-3xl">
            Finalizar compra
          </h1>
        </div>

        <a
          href="/"
          className="text-xs font-extrabold text-gray-500 transition-colors hover:text-[#e6206b]"
        >
          ← Seguir comprando
        </a>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-7">
          {!session ? (
            <CheckoutAuthCard initialError={initialAuthError} />
          ) : (
            <CheckoutBuyerForm
              token={session.token}
              correo={session.user.correo}
              buyerForm={buyerForm}
              onChange={handleBuyerChange}
              items={items}
              metodoPago={metodoPago}
              onChangeMetodoPago={handleChangeMetodoPago}
              totalSoles={subtotalSoles}
              subtotalDolares={subtotalDolares}
              submitting={submitting}
              statusMessage={statusMessage}
              errorMessage={checkoutError}
              onSubmit={handlePagar}
              onPayPalSuccess={handlePayPalSuccess}
              onPayPalError={setCheckoutError}
              onPayPalBusy={handlePayPalBusy}
            />
          )}
        </div>

        <CheckoutOrderSummary
          items={items}
          subtotalSoles={subtotalSoles}
          subtotalDolares={subtotalDolares}
          monedaActiva={monedaActiva}
          onRemove={eliminarDelCarrito}
          disabled={submitting}
        />
      </div>
    </div>
  );
}
