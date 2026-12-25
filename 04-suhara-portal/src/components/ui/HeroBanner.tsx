import React, { useState, useEffect } from 'react';

const BANNERS = [
  {
    id: 'coastal',
    src: '/banner-mediterranean.png',
    alt: 'Suhara Foreign Employment Agency - European Coastal & Mediterranean Jobs (L.L. 2185)'
  },
  {
    id: 'alpine',
    src: '/banner-alpine.png',
    alt: 'Suhara Foreign Employment Agency - European Alpine & Mountain Jobs (L.L. 2185)'
  }
];

export const HeroBanner: React.FC<{ className?: string }> = ({ className = '' }) => {
  // Split traffic: deterministic 50/50 starting variant per visitor
  const [currentIndex, setCurrentIndex] = useState(() => Math.floor(Math.random() * BANNERS.length));
  const [isPaused, setIsPaused] = useState(false);

  // Preload both images immediately so crossfades are 100% instantaneous and smooth
  useEffect(() => {
    BANNERS.forEach((banner) => {
      const img = new Image();
      img.src = banner.src;
    });
  }, []);

  // Smooth periodic crossfade (every 8 seconds), paused on user hover/touch
  useEffect(() => {
    if (isPaused) return;

    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % BANNERS.length);
    }, 8000);

    return () => clearInterval(interval);
  }, [isPaused]);

  return (
    <div
      className={`relative w-full overflow-hidden bg-[#07153b] border-b border-slate-100 select-none ${className}`}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={() => setIsPaused(true)}
      onTouchEnd={() => setIsPaused(false)}
      style={{ aspectRatio: '1024 / 440' }}
    >
      {BANNERS.map((banner, index) => {
        const isActive = index === currentIndex;
        return (
          <img
            key={banner.id}
            src={banner.src}
            alt={banner.alt}
            className={`absolute inset-0 w-full h-full object-contain object-center transition-opacity duration-1200 ease-in-out pointer-events-none will-change-[opacity] ${
              isActive ? 'opacity-100 z-10' : 'opacity-0 z-0'
            }`}
            loading={index === 0 ? 'eager' : 'lazy'}
          />
        );
      })}
    </div>
  );
};

export default HeroBanner;
