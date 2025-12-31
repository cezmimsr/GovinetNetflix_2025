import React from 'react';

interface RevealProps {
  children: React.ReactNode;
  delay?: number;
}

export const Reveal: React.FC<RevealProps> = ({ children, delay = 0 }) => {
  return (
    <div
      className="opacity-0 translate-y-6 animate-reveal"
      style={{ animationDelay: `${delay}ms` }}
    >
      {children}
    </div>
  );
};
