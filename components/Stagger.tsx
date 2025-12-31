import React from 'react';

interface StaggerProps {
  children: React.ReactNode[];
  step?: number;
}

export const Stagger: React.FC<StaggerProps> = ({ children, step = 120 }) => {
  return (
    <>
      {React.Children.map(children, (child, i) => (
        <div
          className="opacity-0 translate-y-6 animate-reveal"
          style={{ animationDelay: `${i * step}ms` }}
        >
          {child}
        </div>
      ))}
    </>
  );
};
