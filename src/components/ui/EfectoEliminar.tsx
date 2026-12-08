import './efectoEliminar.css';

interface Props {
  activo: boolean;
}

export default function EfectoEliminar({ activo }: Props) {
  if (!activo) return null;

  return (
    <>
      <span aria-hidden="true" className="efecto-eliminar-particle ee-1">
        🥺
      </span>
      <span aria-hidden="true" className="efecto-eliminar-particle ee-2">
        😢
      </span>
      <span aria-hidden="true" className="efecto-eliminar-particle ee-3">
        💔
      </span>
      <span aria-hidden="true" className="efecto-eliminar-particle ee-4">
        💧
      </span>
      <span aria-hidden="true" className="efecto-eliminar-particle ee-5">
        💔
      </span>
      <span aria-hidden="true" className="efecto-eliminar-particle ee-6">
        ✦
      </span>
      <span aria-hidden="true" className="efecto-eliminar-particle ee-7">
        ✧
      </span>
    </>
  );
}
