import React from 'react';

type HomeSectionVariant = 'events' | 'brands' | 'news' | 'podcast' | 'jobs' | 'stats';

interface HomeSectionHeadingProps {
  title: string;
  variant?: HomeSectionVariant;
  className?: string;
}

const variantStyles: Record<
  HomeSectionVariant,
  { title: string; accent: string }
> = {
  events: {
    title: 'text-secondary-500',
    accent: 'from-primary-600 via-primary-500 to-primary-700',
  },
  brands: {
    title: 'text-primary-600',
    accent: 'from-secondary-500 via-secondary-400 to-primary-600',
  },
  news: {
    title: 'text-secondary-500',
    accent: 'from-accent-500 via-primary-600 to-secondary-500',
  },
  podcast: {
    title:
      'bg-gradient-to-r from-primary-600 via-primary-700 to-secondary-500 bg-clip-text text-transparent',
    accent: 'from-primary-600 via-accent-500 to-secondary-500',
  },
  jobs: {
    title: 'text-secondary-500',
    accent: 'from-primary-600 via-accent-500 to-primary-700',
  },
  stats: {
    title: 'text-primary-600',
    accent: 'from-secondary-500 via-primary-600 to-primary-700',
  },
};

const HomeSectionHeading: React.FC<HomeSectionHeadingProps> = ({
  title,
  variant = 'events',
  className = '',
}) => {
  const styles = variantStyles[variant];

  return (
    <div className={`text-center mb-12 ${className}`}>
      <h2
        className={`text-3xl md:text-4xl font-bold tracking-tight ${styles.title}`}
      >
        {title}
      </h2>
      <div
        className={`mt-4 mx-auto h-1 w-14 rounded-full bg-gradient-to-r ${styles.accent}`}
        aria-hidden
      />
    </div>
  );
};

export default HomeSectionHeading;
