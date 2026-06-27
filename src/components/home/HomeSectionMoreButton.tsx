import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

interface HomeSectionMoreButtonProps {
  to: string;
  children: React.ReactNode;
  className?: string;
}

const HomeSectionMoreButton: React.FC<HomeSectionMoreButtonProps> = ({
  to,
  children,
  className = '',
}) => (
  <Link
    to={to}
    className={`inline-flex items-center gap-2 rounded-full border border-primary-600 px-6 py-2.5 text-sm font-semibold tracking-wide text-primary-600 transition-colors duration-200 hover:bg-primary-600 hover:text-white ${className}`}
  >
    {children}
    <ArrowRight className="h-4 w-4" aria-hidden />
  </Link>
);

export default HomeSectionMoreButton;
