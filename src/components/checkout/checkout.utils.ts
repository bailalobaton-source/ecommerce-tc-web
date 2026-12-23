import { API_URL } from '../../../api';

export const AUTH_BASE_URL = `${API_URL}/users`;
export const ORDENES_BASE_URL = `${API_URL}/ordenes`;
export const SERVER_ORIGIN = API_URL.replace(/\/api\/v1\/?$/, '');
export const CULQI_PUBLIC_KEY = import.meta.env.PUBLIC_CULQI_PUBLIC_KEY || '';
export const PAYPAL_CLIENT_ID = import.meta.env.PUBLIC_PAYPAL_CLIENT_ID || '';

export type MetodoPago = 'culqi' | 'paypal';
export type Moneda = 'PEN' | 'USD';
export type AuthTab = 'login' | 'signup';

export interface BuyerFormData {
  nombre: string;
  apellidos: string;
  telefono: string;
  notas: string;
}

export interface CulqiPaymentMethods {
  tarjeta: boolean;
  yape: boolean;
  billetera: boolean;
  bancaMovil: boolean;
  agente: boolean;
  cuotealo: boolean;
}

export interface CulqiOrderResponse {
  orderId: string;
  amount: number;
  currency: Moneda;
  paymentMethods: CulqiPaymentMethods;
}

export interface OrdenConfirmada {
  codigo: string;
  total: number;
  moneda: Moneda;
  estado: 'pagado' | 'pendiente';
  metodoPago?: string;
}

export interface CulqiToken {
  id: string;
  email?: string;
  type?: string;
}

export interface CulqiOrderResult {
  id?: string;
  state?: string;
}

export interface CulqiError {
  user_message?: string;
  merchant_message?: string;
}

export interface CulqiCheckoutInstance {
  token?: CulqiToken;
  order?: CulqiOrderResult;
  error?: CulqiError;
  culqi: () => void | Promise<void>;
  open: () => void;
  close: () => void;
}

export interface CulqiCheckoutConfig {
  settings: {
    title: string;
    currency: Moneda;
    amount: number;
    order: string;
  };
  client: {
    email: string;
  };
  options: {
    lang: 'es' | 'en';
    modal: boolean;
    installments: boolean;
    paymentMethods: CulqiPaymentMethods;
  };
}

export interface PayPalButtonsInstance {
  render: (container: HTMLElement) => Promise<void>;
  close?: () => Promise<void>;
}

export interface PayPalNamespace {
  Buttons: (options: {
    style?: {
      layout?: 'vertical' | 'horizontal';
      color?: 'gold' | 'blue' | 'silver' | 'white' | 'black';
      shape?: 'rect' | 'pill';
      label?: 'paypal' | 'checkout' | 'buynow' | 'pay';
    };
    createOrder: () => Promise<string>;
    onApprove: (data: { orderID: string }) => Promise<void>;
    onCancel?: () => void | Promise<void>;
    onError?: (err: unknown) => void;
  }) => PayPalButtonsInstance;
}

declare global {
  interface Window {
    CulqiCheckout?: new (publicKey: string, config: CulqiCheckoutConfig) => CulqiCheckoutInstance;
    paypal?: PayPalNamespace;
  }
}

export function resolverUrl(ruta?: string | null): string | null {
  if (!ruta) return null;
  if (/^https?:\/\//i.test(ruta)) return ruta;
  const limpia = ruta.startsWith('/') ? ruta : `/${ruta}`;
  return `${SERVER_ORIGIN}${limpia}`;
}

export function formatearMonto(monto: number, moneda: Moneda): string {
  const valor = Number(monto) || 0;
  if (moneda === 'USD') {
    return `$${valor.toFixed(2)} USD`;
  }
  return `S/ ${valor.toFixed(2)}`;
}

export function calcularMetodosLocales(totalSoles: number): CulqiPaymentMethods {
  return {
    tarjeta: true,
    yape: totalSoles > 0 && totalSoles <= 2000,
    billetera: totalSoles >= 6 && totalSoles <= 500, // Plin / Yape QR
    bancaMovil: true,
    agente: true,
    cuotealo: totalSoles >= 100 && totalSoles <= 50000,
  };
}
