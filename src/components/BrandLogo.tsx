import React, { useState } from 'react';
import { BRAND_LOGO_URL } from '../data/modes';

interface BrandLogoProps {
  className?: string;
  alt?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  className = 'w-10 h-10',
  alt = 'PRIME TYRANX official logo',
}) => {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`${className} flex items-center justify-center rounded-xl bg-black text-white font-display font-bold tracking-wider border border-zinc-800`}
        aria-label={alt}
      >
        TX
      </div>
    );
  }

  return (
    <img
      src={BRAND_LOGO_URL}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${className} object-contain select-none`}
    />
  );
};
