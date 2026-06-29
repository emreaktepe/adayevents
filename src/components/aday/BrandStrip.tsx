import React from 'react';

interface BrandStripProps {
  className?: string;
  height?: string;
}

/** A DAY imza renk şeridi — mavi / kırmızı / sarı / pembe */
const BrandStrip: React.FC<BrandStripProps> = ({ className = '', height = 'h-1' }) => (
  <div className={`flex w-full ${height} ${className}`} aria-hidden>
    <span className="flex-1 bg-aday-blue" />
    <span className="flex-1 bg-aday-red" />
    <span className="flex-1 bg-aday-yellow" />
    <span className="flex-1 bg-aday-pink" />
  </div>
);

export default BrandStrip;
