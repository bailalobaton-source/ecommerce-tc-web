import './efectoHover.css';

interface Props {
  tipo?: 'estrellas' | 'corazones' | 'mixto';
  conDestello?: boolean;
  roundedClass?: string;
}

export default function EfectoHover({
  tipo = 'estrellas',
  conDestello = false,
  roundedClass = 'rounded-2xl',
}: Props) {
  const mostrarEstrellas = tipo === 'estrellas' || tipo === 'mixto';
  const mostrarCorazones = tipo === 'corazones' || tipo === 'mixto';

  return (
    <>
      {conDestello && (
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 overflow-hidden ${roundedClass}`}
        >
          <span className="efecto-shine absolute inset-y-0 -left-full w-1/2 -skew-x-25 bg-linear-to-r from-transparent via-white/40 to-transparent" />
        </span>
      )}

      {mostrarEstrellas && (
        <>
          <span aria-hidden="true" className="sparkle sp-1">
            ✦
          </span>
          <span aria-hidden="true" className="sparkle sp-2">
            ✧
          </span>
          <span aria-hidden="true" className="sparkle sp-3">
            ✦
          </span>
          <span aria-hidden="true" className="sparkle sp-4">
            ✧
          </span>
          <span aria-hidden="true" className="sparkle sp-5">
            ✦
          </span>
        </>
      )}

      {mostrarCorazones && (
        <>
          <span aria-hidden="true" className="floating-heart fh-1">
            ♥
          </span>
          <span aria-hidden="true" className="floating-heart fh-2">
            ♥
          </span>
          <span aria-hidden="true" className="floating-heart fh-3">
            ♥
          </span>
          <span aria-hidden="true" className="floating-heart fh-4">
            ♥
          </span>
        </>
      )}
    </>
  );
}
