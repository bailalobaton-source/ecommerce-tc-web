import { useEffect, useMemo, useRef, useState } from 'react';

export interface SearchProducto {
  id: number;
  nombre: string;
  imagen: string;
  precioSoles: number;
  formato?: string;
  slug: string;
  categoriaNombre?: string;
  tematicaNombre?: string;
}

export interface SearchCategoria {
  id: number;
  nombre: string;
  href: string;
}

export interface SearchTematica {
  id: number;
  nombre: string;
  href: string;
}

interface Props {
  productos?: SearchProducto[];
  categorias?: SearchCategoria[];
  tematicas?: SearchTematica[];
}

const normalizar = (texto: string) =>
  texto
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();

export default function SearchBar({ productos = [], categorias = [], tematicas = [] }: Props) {
  const [query, setQuery] = useState<string>('');
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Cerrar al hacer clic fuera o presionar Escape
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };

    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const resultados = useMemo(() => {
    const q = normalizar(query);
    if (q.length < 2) {
      return { categorias: [], tematicas: [], productos: [] };
    }

    const cats = categorias.filter((c) => normalizar(c.nombre).includes(q)).slice(0, 4);

    const tems = tematicas.filter((t) => normalizar(t.nombre).includes(q)).slice(0, 5);

    const prods = productos
      .filter(
        (p) =>
          normalizar(p.nombre).includes(q) ||
          (p.categoriaNombre && normalizar(p.categoriaNombre).includes(q)) ||
          (p.tematicaNombre && normalizar(p.tematicaNombre).includes(q)) ||
          (p.formato && normalizar(p.formato).includes(q))
      )
      .slice(0, 6);

    return { categorias: cats, tematicas: tems, productos: prods };
  }, [query, productos, categorias, tematicas]);

  const totalResultados =
    resultados.categorias.length + resultados.tematicas.length + resultados.productos.length;

  const mostrarDropdown = isOpen && query.trim().length >= 2;

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;
    setIsOpen(false);
    window.location.href = `/busqueda?q=${encodeURIComponent(q)}`;
  };

  return (
    <div
      ref={containerRef}
      className="relative order-last w-full font-['Quicksand'] md:order-0 md:flex-1"
    >
      <form onSubmit={handleSearch} className="group relative w-full">
        <input
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsOpen(true);
          }}
          onFocus={() => setIsOpen(true)}
          placeholder="Buscar productos, temáticas o categorías..."
          aria-label="Buscar productos, temáticas o categorías"
          autoComplete="off"
          className="w-full rounded-full bg-white py-2.5 pr-20 pl-5 text-sm font-semibold text-gray-700 shadow-inner transition-shadow placeholder:font-normal placeholder:text-gray-400 focus:ring-4 focus:ring-pink-300 focus:outline-none sm:py-3"
        />

        {/* Botón limpiar texto */}
        {query.length > 0 && (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setIsOpen(false);
            }}
            aria-label="Limpiar búsqueda"
            className="absolute top-1/2 right-12 -translate-y-1/2 cursor-pointer rounded-full p-1 text-gray-400 transition-colors hover:bg-pink-50 hover:text-[#e6206b]"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={2.5}
              stroke="currentColor"
              className="h-4 w-4"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
            </svg>
          </button>
        )}

        <button
          type="submit"
          aria-label="Buscar"
          className="absolute top-1/2 right-1.5 -translate-y-1/2 cursor-pointer rounded-full bg-pink-100 p-2 text-[#ff4b8b] transition-colors hover:bg-pink-200"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={2.5}
            stroke="currentColor"
            className="h-4 w-4 sm:h-5 sm:w-5"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z"
            />
          </svg>
        </button>
      </form>

      {/* Dropdown de resultados */}
      {mostrarDropdown && (
        <div className="absolute top-full right-0 left-0 z-100 mt-2 max-h-[75vh] overflow-y-auto rounded-3xl border border-pink-100 bg-white text-gray-700 shadow-[0_16px_40px_rgba(45,42,74,0.16)]">
          {totalResultados === 0 ? (
            <div className="px-5 py-8 text-center">
              <p className="text-sm font-extrabold text-[#2d2a4a]">
                No encontramos resultados para "{query}"
              </p>
              <p className="mt-1 text-xs text-gray-400">
                Prueba con otra palabra, temática (ej. Stitch, Capibara) o categoría.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-pink-100/70">
              {/* CATEGORÍAS */}
              {resultados.categorias.length > 0 && (
                <div className="p-3.5">
                  <p className="mb-2 px-1 text-[10px] font-extrabold tracking-wider text-gray-400 uppercase">
                    Categorías
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {resultados.categorias.map((cat) => (
                      <a
                        key={cat.id}
                        href={cat.href}
                        onClick={() => setIsOpen(false)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-pink-200/70 bg-pink-50/70 px-3 py-1.5 text-xs font-extrabold text-[#e6206b] transition-colors hover:bg-[#e6206b] hover:text-white"
                      >
                        <svg
                          className="h-3.5 w-3.5"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                          strokeWidth={2.2}
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M9.568 3H5.25A2.25 2.25 0 0 0 3 5.25v4.318c0 .597.237 1.17.659 1.591l9.581 9.581c.699.699 1.78.872 2.607.33a18.095 18.095 0 0 0 5.223-5.223c.542-.827.369-1.908-.33-2.607L11.16 3.66A2.25 2.25 0 0 0 9.568 3Z"
                          />
                        </svg>
                        {cat.nombre}
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {/* TEMÁTICAS */}
              {resultados.tematicas.length > 0 && (
                <div className="p-3.5">
                  <p className="mb-2 px-1 text-[10px] font-extrabold tracking-wider text-gray-400 uppercase">
                    Temáticas
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {resultados.tematicas.map((tem) => (
                      <a
                        key={tem.id}
                        href={tem.href}
                        onClick={() => setIsOpen(false)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-purple-200/70 bg-purple-50/70 px-3 py-1.5 text-xs font-extrabold text-[#2d2a4a] transition-colors hover:border-[#e6206b] hover:bg-pink-50 hover:text-[#e6206b]"
                      >
                        <span>✨</span>
                        {tem.nombre}
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {/* PRODUCTOS */}
              {resultados.productos.length > 0 && (
                <div className="p-3.5">
                  <p className="mb-2 px-1 text-[10px] font-extrabold tracking-wider text-gray-400 uppercase">
                    Productos
                  </p>
                  <div className="space-y-1.5">
                    {resultados.productos.map((prod) => (
                      <a
                        key={prod.id}
                        href={prod.slug}
                        onClick={() => setIsOpen(false)}
                        className="flex items-center gap-3 rounded-2xl p-2 transition-colors hover:bg-pink-50/70"
                      >
                        <img
                          src={prod.imagen}
                          alt={prod.nombre}
                          className="h-12 w-12 shrink-0 rounded-xl border border-pink-100 bg-pink-50 object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="line-clamp-1 text-sm font-extrabold text-[#2d2a4a]">
                            {prod.nombre}
                          </p>
                          <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] font-bold text-gray-400">
                            {prod.formato && (
                              <span className="rounded bg-pink-50 px-1.5 py-0.5 text-[10px] font-extrabold text-[#e6206b] uppercase">
                                {prod.formato}
                              </span>
                            )}
                            {prod.tematicaNombre && <span>· {prod.tematicaNombre}</span>}
                          </div>
                        </div>
                        <span className="shrink-0 text-sm font-extrabold text-[#e6206b]">
                          S/ {Number(prod.precioSoles).toFixed(2)}
                        </span>
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {/* Pie para ver todos los resultados */}
              <div className="bg-slate-50/70 p-2.5 text-center">
                <button
                  type="button"
                  onClick={handleSearch}
                  className="w-full cursor-pointer rounded-xl py-1.5 text-xs font-extrabold text-[#e6206b] transition-colors hover:bg-pink-100/60"
                >
                  Ver todos los resultados para "{query}" →
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
