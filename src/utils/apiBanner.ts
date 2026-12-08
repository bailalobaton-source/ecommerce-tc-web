// src/utils/apiBanners.ts
import { API_URL } from '../../api';

export interface Banner {
  id: number;
  url_banner: string;
}

let bannerCache: Banner[] | null = null;

export async function getBanners(): Promise<Banner[]> {
  if (bannerCache && !import.meta.env.DEV) {
    console.log('⚡ Devolviendo banners desde la caché');
    return bannerCache;
  }

  console.log('🌐 Haciendo fetch de banners al backend...');
  try {
    const response = await fetch(`${API_URL}/banner`);

    if (!response.ok) throw new Error(`Error HTTP: ${response.status}`);

    const result = await response.json();

    bannerCache = result.data || result.banners || [];

    return bannerCache || [];
  } catch (error) {
    console.error('Error obteniendo banners:', error);
    return [];
  }
}
