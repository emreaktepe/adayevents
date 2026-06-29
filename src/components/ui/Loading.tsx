import React from 'react';

interface LoadingProps {
  fullScreen?: boolean;
}

const Spinner: React.FC = () => (
  <div className="text-center">
    <div className="relative inline-flex items-center justify-center">
      <div className="w-14 h-14 rounded-full border-4 border-aday-blue/15 border-t-aday-blue animate-spin" />
      <div className="absolute w-9 h-9 rounded-full bg-aday-blue flex flex-col items-center justify-center leading-none text-aday-red font-display font-extrabold">
        <span className="text-[10px]">A</span>
        <span className="text-[8px] tracking-tight">DAY</span>
      </div>
    </div>
    <p className="mt-3 text-sm text-aday-ink/60 font-medium">Yükleniyor…</p>
  </div>
);

const Loading: React.FC<LoadingProps> = ({ fullScreen = false }) => {
  if (fullScreen) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-aday-cream/80 backdrop-blur-sm z-50">
        <Spinner />
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center p-8">
      <Spinner />
    </div>
  );
};

export default Loading;
