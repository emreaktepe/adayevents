import { useState, useRef, useCallback } from 'react';
import { Upload, Link as LinkIcon, X, Image as ImageIcon, Loader2, CheckCircle, AlertCircle } from 'lucide-react';
import { storageService, StorageFolder } from '../../services/storageService';

interface ImageUploadProps {
  value: string;
  onChange: (url: string) => void;
  folder: StorageFolder;
  label?: string;
  placeholder?: string;
  helperText?: string;
  aspectRatio?: string;
  maxWidth?: number;
  disabled?: boolean;
  showPreview?: boolean;
  previewHeight?: string;
  className?: string;
}

type InputMode = 'url' | 'upload';

const ImageUpload: React.FC<ImageUploadProps> = ({
  value,
  onChange,
  folder,
  label,
  placeholder = 'https://example.com/image.jpg',
  helperText,
  aspectRatio,
  maxWidth = 1920,
  disabled = false,
  showPreview = true,
  previewHeight = 'h-48',
  className = ''
}) => {
  const [mode, setMode] = useState<InputMode>('url');
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleUrlChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    onChange(e.target.value);
  };

  const handleFileSelect = useCallback(async (file: File) => {
    if (disabled) return;
    
    setError(null);
    setUploading(true);
    setUploadProgress('Görsel hazırlanıyor...');

    try {
      // Görseli optimize et
      setUploadProgress('Görsel optimize ediliyor...');
      const optimizedFile = await storageService.optimizeImage(file, maxWidth);

      // Yükle
      setUploadProgress('Yükleniyor...');
      const result = await storageService.uploadFile(optimizedFile, { folder });

      if (result.success && result.url) {
        onChange(result.url);
        setUploadProgress('Başarıyla yüklendi!');
        setTimeout(() => setUploadProgress(null), 2000);
      } else {
        setError(result.error || 'Yükleme başarısız');
        setUploadProgress(null);
      }
    } catch (err: any) {
      setError(err.message || 'Yükleme sırasında hata oluştu');
      setUploadProgress(null);
    } finally {
      setUploading(false);
    }
  }, [folder, maxWidth, onChange, disabled]);

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileSelect(file);
    }
    // Input'u sıfırla (aynı dosyayı tekrar seçebilmek için)
    e.target.value = '';
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/')) {
      handleFileSelect(file);
    } else {
      setError('Lütfen bir görsel dosyası sürükleyin');
    }
  }, [handleFileSelect]);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = () => {
    setDragOver(false);
  };

  const clearImage = () => {
    onChange('');
    setError(null);
    setUploadProgress(null);
  };

  const isValidUrl = value && (value.startsWith('http://') || value.startsWith('https://'));

  return (
    <div className={`space-y-3 ${className}`}>
      {/* Label */}
      {label && (
        <label className="block text-sm font-medium text-gray-700">
          {label}
        </label>
      )}

      {/* Mode Switcher */}
      <div className="flex rounded-lg border border-gray-300 overflow-hidden">
        <button
          type="button"
          onClick={() => setMode('url')}
          disabled={disabled || uploading}
          className={`flex-1 flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium transition-colors ${
            mode === 'url'
              ? 'bg-blue-50 text-blue-700 border-r border-blue-200'
              : 'bg-white text-gray-600 hover:bg-gray-50 border-r border-gray-300'
          }`}
        >
          <LinkIcon className="w-4 h-4" />
          URL ile
        </button>
        <button
          type="button"
          onClick={() => setMode('upload')}
          disabled={disabled || uploading}
          className={`flex-1 flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium transition-colors ${
            mode === 'upload'
              ? 'bg-blue-50 text-blue-700'
              : 'bg-white text-gray-600 hover:bg-gray-50'
          }`}
        >
          <Upload className="w-4 h-4" />
          Dosya Yükle
        </button>
      </div>

      {/* URL Input */}
      {mode === 'url' && (
        <div className="relative">
          <input
            type="url"
            value={value}
            onChange={handleUrlChange}
            placeholder={placeholder}
            disabled={disabled}
            className="w-full px-4 py-2.5 pr-10 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
          />
          {value && (
            <button
              type="button"
              onClick={clearImage}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      )}

      {/* File Upload */}
      {mode === 'upload' && (
        <div
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          className={`relative border-2 border-dashed rounded-lg p-6 text-center transition-colors ${
            dragOver
              ? 'border-blue-500 bg-blue-50'
              : 'border-gray-300 hover:border-gray-400'
          } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
          onClick={() => !disabled && !uploading && fileInputRef.current?.click()}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/jpg,image/png,image/webp,image/gif"
            onChange={handleFileInputChange}
            disabled={disabled || uploading}
            className="hidden"
          />

          {uploading ? (
            <div className="flex flex-col items-center gap-2">
              <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
              <p className="text-sm text-blue-600 font-medium">{uploadProgress}</p>
            </div>
          ) : (
            <>
              <Upload className="w-10 h-10 text-gray-400 mx-auto mb-3" />
              <p className="text-sm text-gray-600 mb-1">
                <span className="font-medium text-blue-600">Dosya seçin</span> veya sürükleyip bırakın
              </p>
              <p className="text-xs text-gray-500">
                JPG, PNG, WebP veya GIF (max. 5MB)
              </p>
            </>
          )}
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="flex items-center gap-2 text-red-600 text-sm">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Success Message */}
      {uploadProgress && uploadProgress.includes('Başarı') && (
        <div className="flex items-center gap-2 text-green-600 text-sm">
          <CheckCircle className="w-4 h-4 flex-shrink-0" />
          <span>{uploadProgress}</span>
        </div>
      )}

      {/* Helper Text */}
      {helperText && !error && (
        <p className="text-xs text-gray-500">{helperText}</p>
      )}

      {/* Preview */}
      {showPreview && isValidUrl && (
        <div className="relative">
          <div className={`${previewHeight} bg-gray-100 rounded-lg overflow-hidden border border-gray-200`}>
            <img
              src={value}
              alt="Önizleme"
              className="w-full h-full object-cover"
              style={{ aspectRatio }}
              onError={(e) => {
                const img = e.target as HTMLImageElement;
                img.style.display = 'none';
              }}
            />
          </div>
          <button
            type="button"
            onClick={clearImage}
            className="absolute top-2 right-2 p-1.5 bg-red-500 hover:bg-red-600 text-white rounded-full shadow-lg transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Empty State Preview */}
      {showPreview && !isValidUrl && (
        <div className={`${previewHeight} bg-gray-100 rounded-lg border border-gray-200 flex items-center justify-center`}>
          <div className="text-center text-gray-400">
            <ImageIcon className="w-12 h-12 mx-auto mb-2" />
            <p className="text-sm">Görsel önizlemesi</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default ImageUpload;
