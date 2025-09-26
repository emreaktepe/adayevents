import React from 'react';
import { cn, getInitials } from '../../lib/utils';

interface AvatarProps extends React.HTMLAttributes<HTMLDivElement> {
  src?: string;
  alt?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  name?: string;
  status?: 'online' | 'offline' | 'away' | 'busy';
}

const Avatar = React.forwardRef<HTMLDivElement, AvatarProps>(
  ({ className, src, alt = '', size = 'md', name, status, ...props }, ref) => {
    const [imageError, setImageError] = React.useState(false);
    
    const sizeClasses = {
      xs: 'h-6 w-6 text-xs',
      sm: 'h-8 w-8 text-sm',
      md: 'h-10 w-10 text-base',
      lg: 'h-12 w-12 text-lg',
      xl: 'h-16 w-16 text-xl',
    };
    
    const statusClasses = {
      online: 'bg-success',
      offline: 'bg-gray-400',
      away: 'bg-warning',
      busy: 'bg-error',
    };
    
    const statusSizes = {
      xs: 'h-1.5 w-1.5',
      sm: 'h-2 w-2',
      md: 'h-2.5 w-2.5',
      lg: 'h-3 w-3',
      xl: 'h-3.5 w-3.5',
    };
    
    const initials = name ? getInitials(name.split(' ')[0], name.split(' ')[1] || '') : '';
    
    return (
      <div
        ref={ref}
        className={cn('relative inline-flex items-center justify-center rounded-full bg-gray-200 overflow-hidden', sizeClasses[size], className)}
        {...props}
      >
        {src && !imageError ? (
          <img
            src={src}
            alt={alt}
            className="h-full w-full object-cover"
            onError={() => setImageError(true)}
          />
        ) : (
          <span className="font-medium text-gray-700">{initials}</span>
        )}
        
        {status && (
          <span className={cn(
            'absolute bottom-0 right-0 block rounded-full ring-2 ring-white',
            statusClasses[status],
            statusSizes[size]
          )} />
        )}
      </div>
    );
  }
);

Avatar.displayName = 'Avatar';

export default Avatar;
