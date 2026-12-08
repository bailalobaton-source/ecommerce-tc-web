import { API_URL } from '../../api';

// src/utils/apiProductos.ts
export interface ImagenProducto {
  id: number;
  producto_id: number;
  imagen_producto?: string;
  url_banner?: string;
}

export interface ProductoBD {
  id: number;
  tematica_id: number;
  categoria_id: number;
  formato_id: number;
  imagen_principal: string;
  nombre_producto: string;
  descripcion_corta: string;
  descripcion_detallada: string;
  archivo_digital_drive?: string;
  video_referencia?: string | null;
  precio_soles?: number | string | null;
  precio_dolares?: number | string | null;
  importante_antes_comprar?: string | null;
  status: 'ACTIVO' | 'INACTIVO';
  mostrar_inicio: boolean;
  producto_destacado: boolean;
  imagenes_productos?: ImagenProducto[];
  formato?: { id: number; nombre: string };
  categoria?: { id: number; nombre: string };
  tematica?: { id: number; nombre_tematica: string };
}

let productosCache: ProductoBD[] | null = null;

export async function getProductosGlobales(): Promise<ProductoBD[]> {
  if (productosCache) return productosCache;

  try {
    const res = await fetch(`${API_URL}/productos/public`);
    if (!res.ok) throw new Error(`Error ${res.status} al obtener productos`);

    const data = await res.json();
    const lista: ProductoBD[] = data.productos ?? data.data ?? [];

    // Solo mostramos en la tienda los productos ACTIVOS
    productosCache = lista.filter((p) => p.status === 'ACTIVO');
    return productosCache;
  } catch (error) {
    console.error('Error cargando productos globales:', error);
    return [];
  }
}
