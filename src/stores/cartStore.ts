// src/stores/cartStore.ts
import { persistentAtom } from '@nanostores/persistent';
import { atom } from 'nanostores';

export interface CartItem {
  id: number;
  nombre: string;
  imagen: string;
  precioSoles: number;
  precioDolares: number | null;
  formato?: string;
  slug: string;
}

// Estado persistente en localStorage (se sincroniza entre pestañas)
export const $cartItems = persistentAtom<CartItem[]>('tc_carrito_v1', [], {
  encode: JSON.stringify,
  decode: (value) => {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  },
});

// Estado para abrir/cerrar el Drawer lateral del carrito
export const $isCartOpen = atom<boolean>(false);

export function agregarAlCarrito(item: CartItem): boolean {
  const actuales = $cartItems.get();
  const yaExiste = actuales.some((p) => p.id === item.id);

  if (yaExiste) {
    return false; // No duplicar archivos digitales
  }

  $cartItems.set([...actuales, item]);
  return true;
}

export function eliminarDelCarrito(id: number) {
  $cartItems.set($cartItems.get().filter((item) => item.id !== id));
}

export function vaciarCarrito() {
  $cartItems.set([]);
}

export function abrirCarrito() {
  $isCartOpen.set(true);
}

export function cerrarCarrito() {
  $isCartOpen.set(false);
}

export function toggleCarrito() {
  $isCartOpen.set(!$isCartOpen.get());
}
