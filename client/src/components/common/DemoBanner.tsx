import React from 'react';

export const DemoBanner: React.FC = () => {
  return (
    <div className="bg-brand-ink text-brand-ivory text-xs px-4 py-2 border-b border-brand-ink/20 shadow-sm flex flex-wrap items-center justify-between gap-2">
      <div className="flex items-center gap-2">
        <span className="flex h-2 w-2 rounded-full bg-emerald-400 animate-pulse"></span>
        <span className="font-semibold text-brand-yellow tracking-wide uppercase">Planora Live Environment</span>
        <span className="hidden sm:inline text-brand-ivory/70">• Real MongoDB Persistence • Demo Payments Active</span>
      </div>
    </div>
  );
};
