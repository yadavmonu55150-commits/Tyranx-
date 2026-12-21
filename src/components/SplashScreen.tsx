import React, { useEffect, useState } from 'react';
import { BrandLogo } from './BrandLogo';

interface SplashScreenProps {
  onFinish: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ onFinish }) => {
  const [fading, setFading] = useState(false);

  useEffect(() => {
    const fadeTimer = setTimeout(() => setFading(true), 1250);
    const doneTimer = setTimeout(() => onFinish(), 1650);
    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(doneTimer);
    };
  }, [onFinish]);

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#050506] text-white transition-opacity duration-400 ${
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div className="flex flex-col items-center px-6">
        <div className="w-52 h-52 sm:w-64 sm:h-64 flex items-center justify-center">
          <BrandLogo className="w-full h-full" alt="PRIME TYRANX official brand logo" />
        </div>

        <h1 className="mt-5 font-display text-4xl sm:text-5xl font-bold tracking-[0.18em] text-white">
          TYRANX
        </h1>
        <p className="mt-1.5 text-xs tracking-[0.22em] text-zinc-400 uppercase">
          PRIME TYRANX
        </p>

        <div className="mt-8 w-44 h-[2px] bg-zinc-800 overflow-hidden rounded-full">
          <div className="w-1/2 h-full bg-[#dc2626] animate-splash-bar rounded-full" />
        </div>
      </div>

      <button
        type="button"
        onClick={onFinish}
        className="absolute bottom-8 px-4 py-2 text-xs text-zinc-400 hover:text-white transition-colors min-h-[44px] cursor-pointer"
      >
        Skip
      </button>
    </div>
  );
};
