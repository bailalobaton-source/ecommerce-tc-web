import './efectoAgregar.css';

interface Props {
  activo?: boolean;
  id?: string;
}

export default function EfectoAgregar({ activo = false, id }: Props) {
  return (
    <span id={id} aria-hidden="true" className={`efecto-agregar-wrap ${activo ? 'activo' : ''}`}>
      <span className="efecto-agregar-particle ea-1">🎉</span>
      <span className="efecto-agregar-particle ea-2">✨</span>
      <span className="efecto-agregar-particle ea-3">💖</span>
      <span className="efecto-agregar-particle ea-4">🛍️</span>
      <span className="efecto-agregar-particle ea-5">⭐</span>
      <span className="efecto-agregar-particle ea-6">✦</span>
      <span className="efecto-agregar-particle ea-7">✧</span>
    </span>
  );
}
