import { useEffect, useRef, useState } from 'react';
import type { CartItem } from '../../stores/cartStore';
import { cerrarSesionUsuario } from '../../stores/authStore';
import {
  ORDENES_BASE_URL,
  PAYPAL_CLIENT_ID,
  type BuyerFormData,
  type OrdenConfirmada,
} from './checkout.utils';

interface CheckoutPayPalButtonsProps {
  token: string;
  correo: string;
  buyerForm: BuyerFormData;
  items: CartItem[];
  subtotalDolares: number;
  onSuccess: (orden: OrdenConfirmada) => void;
  onError: (mensaje: string) => void;
  onBusyChange: (busy: boolean, message?: string) => void;
}

let paypalScriptPromise: Promise<void> | null = null;

function cargarScriptPayPal(clientId: string): Promise<void> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Entorno sin navegador.'));
  }

  if (window.paypal?.Buttons) {
    return Promise.resolve();
  }

  if (paypalScriptPromise) {
    return paypalScriptPromise;
  }

  paypalScriptPromise = new Promise<void>((resolve, reject) => {
    const src = `https://www.paypal.com/sdk/js?client-id=${encodeURIComponent(
      clientId
    )}&currency=USD&intent=capture`;

    const existing = document.querySelector<HTMLScriptElement>('script[data-paypal-sdk="true"]');
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener(
        'error',
        () => {
          paypalScriptPromise = null;
          reject(new Error('No se pudo cargar el SDK de PayPal.'));
        },
        { once: true }
      );
      return;
    }

    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    script.dataset.paypalSdk = 'true';
    script.onload = () => resolve();
    script.onerror = () => {
      paypalScriptPromise = null;
      reject(
        new Error(
          'No se pudo cargar la pasarela de PayPal. Verifica tu conexión o bloqueador de scripts.'
        )
      );
    };
    document.body.appendChild(script);
  });

  return paypalScriptPromise;
}

export default function CheckoutPayPalButtons({
  token,
  correo,
  buyerForm,
  items,
  subtotalDolares,
  onSuccess,
  onError,
  onBusyChange,
}: CheckoutPayPalButtonsProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [loadingSdk, setLoadingSdk] = useState(true);

  // Refs para mantener siempre datos actualizados sin remontar los botones de PayPal al escribir
  const latestRef = useRef({
    token,
    correo,
    buyerForm,
    items,
    subtotalDolares,
    onSuccess,
    onError,
    onBusyChange,
  });
  latestRef.current = {
    token,
    correo,
    buyerForm,
    items,
    subtotalDolares,
    onSuccess,
    onError,
    onBusyChange,
  };

  const ordenLocalIdRef = useRef<string | null>(null);
  const ordenCodigoRef = useRef<string>('');
  const customErrorRef = useRef<string>('');

  useEffect(() => {
    if (!PAYPAL_CLIENT_ID) {
      setLoadingSdk(false);
      latestRef.current.onError(
        'Falta configurar PUBLIC_PAYPAL_CLIENT_ID en el .env del frontend.'
      );
      return;
    }

    let cancelled = false;
    let buttonsInstance: { close?: () => Promise<void> } | null = null;

    const inicializar = async () => {
      setLoadingSdk(true);
      try {
        await cargarScriptPayPal(PAYPAL_CLIENT_ID);
        if (cancelled || !containerRef.current || !window.paypal?.Buttons) return;

        containerRef.current.innerHTML = '';

        const buttons = window.paypal.Buttons({
          style: {
            layout: 'vertical',
            color: 'gold',
            shape: 'rect',
            label: 'paypal',
          },

          createOrder: async () => {
            const ctx = latestRef.current;
            customErrorRef.current = '';
            ctx.onError('');

            const nombre = ctx.buyerForm.nombre.trim();
            const apellidos = ctx.buyerForm.apellidos.trim();
            const telefono = ctx.buyerForm.telefono.trim();

            if (!nombre || !apellidos) {
              const msg = 'Ingresa tus nombres y apellidos antes de pagar con PayPal.';
              customErrorRef.current = msg;
              ctx.onError(msg);
              throw new Error(msg);
            }

            ctx.onBusyChange(true, 'Creando orden en PayPal...');

            try {
              const res = await fetch(`${ORDENES_BASE_URL}/paypal`, {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  Authorization: `Bearer ${ctx.token}`,
                },
                body: JSON.stringify({
                  cliente: {
                    nombre,
                    apellidos,
                    correo: ctx.correo,
                    telefono,
                  },
                  notas: ctx.buyerForm.notas.trim() || undefined,
                  items: ctx.items.map((item) => ({
                    productoId: item.id,
                    cantidad: 1,
                  })),
                }),
              });

              const data = await res.json().catch(() => ({}));

              if (res.status === 401) {
                cerrarSesionUsuario();
                window.location.replace('/login?redirect=/checkout');
                throw new Error('Sesión expirada.');
              }

              if (res.status === 403 && data.code === 'EMAIL_NOT_VERIFIED') {
                window.location.href = '/verificar-correo?redirect=/checkout';
                throw new Error('Correo no verificado.');
              }

              if (!res.ok || !data.paypalOrderId || !data.orden?.id) {
                throw new Error(data.message || 'No se pudo inicializar el pago con PayPal.');
              }

              ordenLocalIdRef.current = data.orden.id;
              ordenCodigoRef.current = data.orden.codigo || '';
              ctx.onBusyChange(false);
              return data.paypalOrderId;
            } catch (err) {
              const msg = err instanceof Error ? err.message : 'Error al crear la orden de PayPal.';
              customErrorRef.current = msg;
              ctx.onBusyChange(false);
              ctx.onError(msg);
              throw err;
            }
          },

          onApprove: async (data) => {
            const ctx = latestRef.current;
            const ordenLocalId = ordenLocalIdRef.current;
            if (!ordenLocalId) {
              ctx.onError('No encontramos la orden local para confirmar el pago.');
              return;
            }

            ctx.onBusyChange(true, 'Confirmando tu pago con PayPal...');

            try {
              const res = await fetch(`${ORDENES_BASE_URL}/paypal/${ordenLocalId}/capturar`, {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  Authorization: `Bearer ${ctx.token}`,
                },
                body: JSON.stringify({
                  paypalOrderId: data.orderID,
                }),
              });

              const capData = await res.json().catch(() => ({}));

              if (res.status === 401) {
                cerrarSesionUsuario();
                window.location.replace('/login?redirect=/checkout');
                return;
              }

              if (!res.ok) {
                throw new Error(capData.message || 'No se pudo confirmar tu pago en PayPal.');
              }

              const ordenFinal = capData.orden || {};
              const estado: 'pagado' | 'pendiente' =
                String(ordenFinal.estado).toLowerCase() === 'pendiente' ? 'pendiente' : 'pagado';

              ordenLocalIdRef.current = null;
              ctx.onSuccess({
                codigo: ordenFinal.codigo || ordenCodigoRef.current,
                total: Number(ordenFinal.total ?? ctx.subtotalDolares),
                moneda: 'USD',
                estado,
                metodoPago: 'PayPal',
              });
            } catch (err) {
              ctx.onError(
                err instanceof Error
                  ? err.message
                  : 'Ocurrió un error al capturar tu pago con PayPal.'
              );
            } finally {
              ctx.onBusyChange(false);
            }
          },

          onCancel: async () => {
            const ctx = latestRef.current;
            const ordenLocalId = ordenLocalIdRef.current;
            ordenLocalIdRef.current = null;
            ctx.onBusyChange(false);

            if (ordenLocalId) {
              await fetch(`${ORDENES_BASE_URL}/${ordenLocalId}/cancelar`, {
                method: 'PATCH',
                headers: { Authorization: `Bearer ${ctx.token}` },
              }).catch(() => {});
            }
          },

          onError: () => {
            const ctx = latestRef.current;
            ctx.onBusyChange(false);
            if (!customErrorRef.current) {
              ctx.onError('Ocurrió un error en la ventana de PayPal. Inténtalo nuevamente.');
            }
          },
        });

        buttonsInstance = buttons;
        await buttons.render(containerRef.current);
      } catch (err) {
        if (!cancelled) {
          latestRef.current.onError(
            err instanceof Error ? err.message : 'No se pudo cargar el botón de PayPal.'
          );
        }
      } finally {
        if (!cancelled) setLoadingSdk(false);
      }
    };

    void inicializar();

    return () => {
      cancelled = true;
      buttonsInstance?.close?.().catch(() => {});
    };
  }, []);

  return (
    <div className="space-y-2">
      {loadingSdk && <div className="h-12 w-full animate-pulse rounded-2xl bg-slate-100" />}
      <div ref={containerRef} className={loadingSdk ? 'hidden' : 'min-h-11.25'} />
    </div>
  );
}
