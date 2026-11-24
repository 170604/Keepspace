import React from 'react';

interface AnimatedForkliftProps {
  className?: string;
}

export function AnimatedForklift({ className = '' }: AnimatedForkliftProps) {
  return (
    <div
      className={`w-full overflow-hidden select-none pointer-events-none relative py-3 ${className}`}
      aria-label="Decorative warehouse forklift moving pallets"
      role="region"
    >
      <div className="container mx-auto px-4 relative">
        {/* Subtle ground guideline simulating warehouse floor path */}
        <div className="relative w-full h-14 sm:h-16 md:h-18">
          <div className="absolute bottom-1 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-rose-200/70 to-transparent" />
          
          {/* Animated Forklift Element */}
          <div
            className="forklift-animated absolute bottom-1 flex items-end will-change-transform"
            style={{ width: 'var(--forklift-width, 105px)' }}
          >
            <img
              src="/images/forklift-operator.png"
              alt="KeepSpace Logistics Forklift"
              className="h-11 sm:h-13 md:h-16 w-auto max-w-none object-contain drop-shadow-xs"
              loading="lazy"
              draggable={false}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export default AnimatedForklift;
