import { useState } from 'react';
import { OFFICIAL_ASSETS } from '../../constants/modules';

interface BrandMarkProps {
  variant?: 'icon' | 'wordmark';
  className?: string;
}

export function BrandMark({ variant = 'wordmark', className = '' }: BrandMarkProps) {
  const [imgError, setImgError] = useState(false);

  if (variant === 'icon') {
    if (imgError) {
      return (
        <svg
          viewBox="0 0 40 40"
          className={`w-8 h-8 shrink-0 ${className}`}
          fill="none"
          aria-label="REGISTRO CERO"
        >
          <rect
            x="11"
            y="7"
            width="18"
            height="26"
            rx="8"
            stroke="#F2F0E9"
            strokeWidth="3.5"
          />
          <line
            x1="5"
            y1="34"
            x2="35"
            y2="6"
            stroke="#F5C400"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </svg>
      );
    }

    return (
      <img
        src={OFFICIAL_ASSETS.logoIcon}
        alt="REGISTRO CERO"
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className={`object-contain shrink-0 select-none ${className}`}
      />
    );
  }

  if (imgError) {
    return (
      <div className={`flex items-center gap-3 select-none ${className}`}>
        <BrandMark variant="icon" className="w-8 h-8" />
        <div className="h-7 w-px bg-[#F5C400]" aria-hidden="true" />
        <div className="flex flex-col leading-none">
          <span className="font-sans font-bold text-sm tracking-[0.18em] text-[#F2F0E9]">
            REGISTRO
          </span>
          <span className="font-sans font-bold text-sm tracking-[0.22em] text-[#F5C400] mt-0.5">
            CERO
          </span>
        </div>
      </div>
    );
  }

  return (
    <img
      src={OFFICIAL_ASSETS.logoWordmark}
      alt="REGISTRO CERO — Dejar de perseguir. Empezar a observar."
      referrerPolicy="no-referrer"
      onError={() => setImgError(true)}
      className={`object-contain shrink-0 select-none ${className}`}
    />
  );
}
