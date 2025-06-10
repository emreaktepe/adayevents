import { useState, useCallback } from 'react';

export interface AppError {
  message: string;
  code?: string;
  details?: any;
  timestamp: Date;
  severity: 'low' | 'medium' | 'high' | 'critical';
  type: 'network' | 'validation' | 'auth' | 'permission' | 'server' | 'client' | 'unknown';
}

export interface ErrorState {
  error: AppError | null;
  isError: boolean;
  hasShownError: boolean;
}

export const useError = () => {
  const [errorState, setErrorState] = useState<ErrorState>({
    error: null,
    isError: false,
    hasShownError: false
  });

  const setError = useCallback((error: string | Error | AppError, options?: {
    code?: string;
    details?: any;
    severity?: AppError['severity'];
    type?: AppError['type'];
  }) => {
    let appError: AppError;

    if (typeof error === 'string') {
      appError = {
        message: error,
        code: options?.code,
        details: options?.details,
        timestamp: new Date(),
        severity: options?.severity || 'medium',
        type: options?.type || 'unknown'
      };
    } else if (error instanceof Error) {
      appError = {
        message: error.message,
        code: options?.code || 'ERROR',
        details: {
          stack: error.stack,
          name: error.name,
          ...options?.details
        },
        timestamp: new Date(),
        severity: options?.severity || 'medium',
        type: options?.type || 'client'
      };
    } else {
      appError = {
        ...error,
        timestamp: error.timestamp || new Date()
      };
    }

    setErrorState({
      error: appError,
      isError: true,
      hasShownError: false
    });

    // Auto-log errors to console
    console.error('Application Error:', appError);

    // In production, send to error tracking service
    if (process.env.NODE_ENV === 'production') {
      reportError(appError);
    }
  }, []);

  const clearError = useCallback(() => {
    setErrorState({
      error: null,
      isError: false,
      hasShownError: false
    });
  }, []);

  const markErrorAsShown = useCallback(() => {
    setErrorState(prev => ({
      ...prev,
      hasShownError: true
    }));
  }, []);

  const handleAsyncError = useCallback(async <T>(
    asyncFn: () => Promise<T>,
    fallbackValue?: T,
    errorOptions?: {
      code?: string;
      severity?: AppError['severity'];
      type?: AppError['type'];
    }
  ): Promise<T | undefined> => {
    try {
      return await asyncFn();
    } catch (error) {
      setError(error as Error, errorOptions);
      return fallbackValue;
    }
  }, [setError]);

  return {
    ...errorState,
    setError,
    clearError,
    markErrorAsShown,
    handleAsyncError
  };
};

// Error utility functions
export const getErrorMessage = (error: unknown): string => {
  if (typeof error === 'string') return error;
  if (error instanceof Error) return error.message;
  if (error && typeof error === 'object' && 'message' in error) {
    return String(error.message);
  }
  return 'Bilinmeyen bir hata oluştu';
};

export const getErrorCode = (error: unknown): string => {
  if (error && typeof error === 'object') {
    if ('code' in error && typeof error.code === 'string') return error.code;
    if ('status' in error && typeof error.status === 'number') return String(error.status);
    if ('statusCode' in error && typeof error.statusCode === 'number') return String(error.statusCode);
  }
  return 'UNKNOWN';
};

export const isNetworkError = (error: unknown): boolean => {
  if (error instanceof Error) {
    return error.message.includes('fetch') ||
           error.message.includes('network') ||
           error.message.includes('Network') ||
           error.message.includes('ERR_NETWORK');
  }
  return false;
};

export const isAuthError = (error: unknown): boolean => {
  const code = getErrorCode(error);
  return ['401', '403', 'UNAUTHORIZED', 'FORBIDDEN', 'AUTH_ERROR'].includes(code);
};

export const isValidationError = (error: unknown): boolean => {
  const code = getErrorCode(error);
  return ['400', 'VALIDATION_ERROR', 'INVALID_INPUT'].includes(code);
};

// Error reporting function (to be implemented with your error tracking service)
const reportError = (error: AppError) => {
  // Example implementation for error tracking service
  // Replace with your actual error tracking service (Sentry, LogRocket, etc.)
  
  try {
    // For now, just log to console in production
    // In real implementation, send to your error tracking service
    console.error('Production Error Report:', {
      message: error.message,
      code: error.code,
      severity: error.severity,
      type: error.type,
      timestamp: error.timestamp,
      url: window.location.href,
      userAgent: navigator.userAgent,
      details: error.details
    });

    // Example: Send to external service
    // fetch('/api/errors', {
    //   method: 'POST',
    //   headers: { 'Content-Type': 'application/json' },
    //   body: JSON.stringify({
    //     message: error.message,
    //     code: error.code,
    //     severity: error.severity,
    //     type: error.type,
    //     timestamp: error.timestamp,
    //     url: window.location.href,
    //     userAgent: navigator.userAgent,
    //     details: error.details
    //   })
    // }).catch(console.error);
  } catch (reportingError) {
    console.error('Failed to report error:', reportingError);
  }
}; 