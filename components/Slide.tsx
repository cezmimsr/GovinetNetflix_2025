import React from 'react';

interface SlideProps {
  children: React.ReactNode;
  isActive: boolean;
}

export const Slide: React.FC<SlideProps> = ({ children, isActive }) => {
  return (
    <div
      className={`
        absolute inset-0
        flex flex-col items-center justify-center
        p-4 sm:p-8
        slide-safe

        /* visibility */
        transition-opacity duration-500
        ${isActive ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}

        /* slide easing */
        transition-transform duration-700
        ease-[cubic-bezier(0.22,1,0.36,1)]
        ${isActive ? 'translate-y-0 scale-100' : 'translate-y-6 scale-[0.98]'}
      `}
    >
      <div
        className={`
          w-full max-w-5xl mx-auto
          flex flex-col items-center justify-center
          h-full
          ${isActive ? 'animate-reveal' : ''}
        `}
      >
        {children}
      </div>
    </div>
  );
};
