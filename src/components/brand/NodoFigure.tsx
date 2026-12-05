import type { CSSProperties } from 'react';

export type NodoVariant = 'idle' | 'observing' | 'empty' | 'focus' | 'confirmed';

export interface NodoFigureProps {
  variant?: NodoVariant;
  size?: 'sm' | 'md' | 'lg';
  animated?: boolean;
  caption?: string;
  /**
   * Reservado para futura integración de Lottie JSON sin romper la API del componente.
   * Cuando se provea en fases posteriores, un adaptador Lottie puede reemplazar el SVG.
   */
  lottieAnimationData?: Record<string, unknown> | null;
  className?: string;
  style?: CSSProperties;
}

const SIZE_MAP: Record<NonNullable<NodoFigureProps['size']>, string> = {
  sm: 'w-16 h-20',
  md: 'w-24 h-32',
  lg: 'w-32 h-44',
};

export function NodoFigure({
  variant = 'idle',
  size = 'md',
  animated = true,
  caption,
  lottieAnimationData = null,
  className = '',
  style,
}: NodoFigureProps) {
  const dimensionClass = SIZE_MAP[size];

  // Preparación estructural para futuro reproductor Lottie
  if (lottieAnimationData) {
    return (
      <div
        data-nodo-renderer="lottie-ready"
        className={`flex flex-col items-center justify-center ${className}`}
        style={style}
      >
        <NodoSvg variant={variant} dimensionClass={dimensionClass} animated={animated} />
        {caption && (
          <span className="mt-3 font-mono text-[11px] tracking-[0.14em] text-[#777777] text-center">
            {caption}
          </span>
        )}
      </div>
    );
  }

  return (
    <div
      className={`inline-flex flex-col items-center justify-center select-none ${className}`}
      style={style}
      aria-label="NODO — Silueta de observación REGISTRO CERO"
    >
      <NodoSvg variant={variant} dimensionClass={dimensionClass} animated={animated} />
      {caption && (
        <span className="mt-3 font-mono text-[11px] tracking-[0.14em] text-[#777777] text-center max-w-[220px]">
          {caption}
        </span>
      )}
    </div>
  );
}

interface NodoSvgProps {
  variant: NodoVariant;
  dimensionClass: string;
  animated: boolean;
}

function NodoSvg({ variant, dimensionClass, animated }: NodoSvgProps) {
  const isObserving = variant === 'observing' || variant === 'focus';
  const isConfirmed = variant === 'confirmed';

  return (
    <svg
      viewBox="0 0 120 160"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${dimensionClass} ${animated ? 'animate-nodo-breathe' : ''}`}
      role="img"
      aria-hidden="true"
    >
      {/* Plano base horizontal discreto */}
      <line
        x1="20"
        y1="148"
        x2="100"
        y2="148"
        stroke="#F2F0E9"
        strokeOpacity="0.16"
        strokeWidth="1"
      />

      {/* Eje vertical sutil detrás de la figura en modo enfoque u observación */}
      {isObserving && (
        <line
          x1="60"
          y1="8"
          x2="60"
          y2="148"
          stroke="#F2F0E9"
          strokeOpacity="0.08"
          strokeWidth="1"
          strokeDasharray="2 4"
        />
      )}

      {/*
        Silueta masculina anónima en trazo único continuo:
        Hombros rectilíneos, cuello estilizado y cabeza cuya propia línea
        se deforma hacia el interior para formar un cero (0) geométrico sin rasgos faciales.
      */}
      <path
        d="M 26 148
           L 28 98
           C 28 84 36 77 48 75
           L 52 74
           L 52 64
           C 44 60 41 51 41 38
           C 41 21 49 14 60 14
           C 71 14 79 21 79 38
           C 79 51 76 60 68 64
           L 68 74
           L 72 75
           C 84 77 92 84 92 98
           L 94 148"
        stroke="#F2F0E9"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Deformación interna continua formando el cero (0) del rostro sin ojos/nariz/boca */}
      <rect
        x="50.5"
        y="24.5"
        width="19"
        height="28"
        rx="9.5"
        stroke="#F2F0E9"
        strokeWidth="1.5"
      />

      {/* Acento experimental amarillo: corte diagonal mínimo sobre el cero o marca de confirmación */}
      <line
        x1={isConfirmed ? '45' : '46'}
        y1={isConfirmed ? '52' : '50'}
        x2={isConfirmed ? '75' : '74'}
        y2={isConfirmed ? '24' : '27'}
        stroke="#F5C400"
        strokeWidth="1.6"
        strokeLinecap="round"
      />

      {/* Trazo vertical mínimo de torso estructural (sin detalles anatómicos) */}
      <line
        x1="60"
        y1="84"
        x2="60"
        y2="132"
        stroke="#F2F0E9"
        strokeOpacity="0.22"
        strokeWidth="1"
      />

      {/* Pequeño indicador amarillo en clavícula */}
      <line
        x1="56"
        y1="78"
        x2="64"
        y2="78"
        stroke="#F5C400"
        strokeOpacity="0.85"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  );
}
