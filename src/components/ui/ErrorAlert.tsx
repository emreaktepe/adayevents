import React from 'react';
import { AlertCircle, X, RefreshCw, Info, AlertTriangle, Zap } from 'lucide-react';
import { AppError } from '../../hooks/useError';
import Button from './Button';

interface ErrorAlertProps {
  error: AppError;
  onClose?: () => void;
  onRetry?: () => void;
  className?: string;
  showDetails?: boolean;
}

const ErrorAlert: React.FC<ErrorAlertProps> = ({
  error,
  onClose,
  onRetry,
  className = '',
  showDetails = false
}) => {
  const getSeverityColor = (severity: AppError['severity']) => {
    switch (severity) {
      case 'low':
        return 'bg-blue-50 border-blue-200 text-blue-800';
      case 'medium':
        return 'bg-yellow-50 border-yellow-200 text-yellow-800';
      case 'high':
        return 'bg-orange-50 border-orange-200 text-orange-800';
      case 'critical':
        return 'bg-red-50 border-red-200 text-red-800';
      default:
        return 'bg-red-50 border-red-200 text-red-800';
    }
  };

  const getSeverityIcon = (severity: AppError['severity']) => {
    switch (severity) {
      case 'low':
        return <Info className="h-5 w-5" />;
      case 'medium':
        return <AlertCircle className="h-5 w-5" />;
      case 'high':
        return <AlertTriangle className="h-5 w-5" />;
      case 'critical':
        return <Zap className="h-5 w-5" />;
      default:
        return <AlertCircle className="h-5 w-5" />;
    }
  };

  const getTypeMessage = (type: AppError['type']) => {
    switch (type) {
      case 'network':
        return 'Ağ bağlantısı ile ilgili bir sorun oluştu.';
      case 'auth':
        return 'Kimlik doğrulama hatası.';
      case 'permission':
        return 'Bu işlem için yetkiniz bulunmuyor.';
      case 'validation':
        return 'Girilen bilgilerde hata var.';
      case 'server':
        return 'Sunucu hatası oluştu.';
      case 'client':
        return 'Uygulama hatası oluştu.';
      default:
        return '';
    }
  };

  const getSeverityTitle = (severity: AppError['severity']) => {
    switch (severity) {
      case 'low':
        return 'Bilgi';
      case 'medium':
        return 'Uyarı';
      case 'high':
        return 'Hata';
      case 'critical':
        return 'Kritik Hata';
      default:
        return 'Hata';
    }
  };

  return (
    <div className={`rounded-lg border p-4 ${getSeverityColor(error.severity)} ${className}`}>
      <div className="flex">
        <div className="flex-shrink-0">
          {getSeverityIcon(error.severity)}
        </div>
        <div className="ml-3 flex-1">
          <div className="flex justify-between items-start">
            <div>
              <h3 className="text-sm font-medium">
                {getSeverityTitle(error.severity)}
                {error.code && ` (${error.code})`}
              </h3>
              <div className="mt-2 text-sm">
                <p>{error.message}</p>
                {getTypeMessage(error.type) && (
                  <p className="mt-1 opacity-75">{getTypeMessage(error.type)}</p>
                )}
              </div>

              {/* Error Details (expandable) */}
              {showDetails && error.details && (
                <details className="mt-3">
                  <summary className="text-xs font-medium cursor-pointer hover:underline">
                    Teknik Detaylar
                  </summary>
                  <div className="mt-2 text-xs font-mono bg-black bg-opacity-10 rounded p-2 overflow-auto max-h-32">
                    <pre>{JSON.stringify(error.details, null, 2)}</pre>
                  </div>
                </details>
              )}

              {/* Action Buttons */}
              {(onRetry || onClose) && (
                <div className="mt-4 flex gap-2">
                  {onRetry && (
                    <Button
                      onClick={onRetry}
                      variant="outline"
                      size="sm"
                      className="text-xs"
                    >
                      <RefreshCw className="h-3 w-3 mr-1" />
                      Tekrar Dene
                    </Button>
                  )}
                  {onClose && (
                    <Button
                      onClick={onClose}
                      variant="outline"
                      size="sm"
                      className="text-xs"
                    >
                      Kapat
                    </Button>
                  )}
                </div>
              )}

              {/* Timestamp */}
              <div className="mt-2 text-xs opacity-60">
                {error.timestamp.toLocaleString('tr-TR')}
              </div>
            </div>

            {/* Close Button */}
            {onClose && (
              <button
                onClick={onClose}
                className="ml-4 flex-shrink-0 p-1 rounded hover:bg-black hover:bg-opacity-10 transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ErrorAlert;
