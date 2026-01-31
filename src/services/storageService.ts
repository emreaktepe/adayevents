import { supabase } from '../lib/supabase';

// Supabase Storage bucket ve klasör yapısı
export type StorageBucket = 'images';
export type StorageFolder = 'hero' | 'events' | 'news' | 'podcast' | 'profiles' | 'documents';

interface UploadResult {
  success: boolean;
  url?: string;
  error?: string;
  path?: string;
}

interface UploadOptions {
  bucket?: StorageBucket;
  folder: StorageFolder;
  fileName?: string;
  upsert?: boolean;
}

export const storageService = {
  /**
   * Dosya yükle
   * @param file - Yüklenecek dosya
   * @param options - Yükleme seçenekleri
   * @returns Yükleme sonucu (URL veya hata)
   */
  async uploadFile(file: File, options: UploadOptions): Promise<UploadResult> {
    try {
      const bucket = options.bucket || 'images';
      const folder = options.folder;
      
      // Dosya adını oluştur (benzersiz olması için timestamp ekle)
      const fileExt = file.name.split('.').pop()?.toLowerCase();
      const timestamp = Date.now();
      const randomStr = Math.random().toString(36).substring(2, 8);
      const fileName = options.fileName 
        ? `${options.fileName}.${fileExt}`
        : `${timestamp}-${randomStr}.${fileExt}`;
      
      const filePath = `${folder}/${fileName}`;

      // Dosya boyutu kontrolü (max 5MB)
      const maxSize = 5 * 1024 * 1024; // 5MB
      if (file.size > maxSize) {
        return {
          success: false,
          error: 'Dosya boyutu 5MB\'dan büyük olamaz'
        };
      }

      // Desteklenen formatlar
      const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'];
      if (!allowedTypes.includes(file.type)) {
        return {
          success: false,
          error: 'Desteklenmeyen dosya formatı. Sadece JPG, PNG, WebP ve GIF desteklenir.'
        };
      }

      // Supabase Storage'a yükle
      const { data, error } = await supabase.storage
        .from(bucket)
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: options.upsert ?? false
        });

      if (error) {
        console.error('Storage upload error:', error);
        return {
          success: false,
          error: error.message || 'Dosya yüklenirken hata oluştu'
        };
      }

      // Public URL oluştur
      const { data: urlData } = supabase.storage
        .from(bucket)
        .getPublicUrl(filePath);

      return {
        success: true,
        url: urlData.publicUrl,
        path: data.path
      };

    } catch (error: any) {
      console.error('Upload error:', error);
      return {
        success: false,
        error: error.message || 'Dosya yüklenirken beklenmeyen hata oluştu'
      };
    }
  },

  /**
   * Dosya sil
   * @param path - Silinecek dosyanın yolu
   * @param bucket - Bucket adı
   */
  async deleteFile(path: string, bucket: StorageBucket = 'images'): Promise<boolean> {
    try {
      const { error } = await supabase.storage
        .from(bucket)
        .remove([path]);

      if (error) {
        console.error('Storage delete error:', error);
        return false;
      }

      return true;
    } catch (error) {
      console.error('Delete error:', error);
      return false;
    }
  },

  /**
   * Dosya listele
   * @param folder - Klasör adı
   * @param bucket - Bucket adı
   */
  async listFiles(folder: StorageFolder, bucket: StorageBucket = 'images') {
    try {
      const { data, error } = await supabase.storage
        .from(bucket)
        .list(folder, {
          limit: 100,
          sortBy: { column: 'created_at', order: 'desc' }
        });

      if (error) {
        console.error('Storage list error:', error);
        return [];
      }

      return data || [];
    } catch (error) {
      console.error('List error:', error);
      return [];
    }
  },

  /**
   * URL'den dosya yolunu çıkar
   * @param url - Supabase Storage URL'i
   */
  getPathFromUrl(url: string): string | null {
    try {
      const match = url.match(/\/storage\/v1\/object\/public\/images\/(.+)$/);
      return match ? match[1] : null;
    } catch {
      return null;
    }
  },

  /**
   * Görsel boyutunu optimize et (client-side)
   * @param file - Optimize edilecek dosya
   * @param maxWidth - Maksimum genişlik
   * @param quality - Kalite (0-1 arası)
   */
  async optimizeImage(file: File, maxWidth: number = 1920, quality: number = 0.85): Promise<File> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;

        // Boyutlandırma
        if (width > maxWidth) {
          height = (height * maxWidth) / width;
          width = maxWidth;
        }

        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(file);
          return;
        }

        ctx.drawImage(img, 0, 0, width, height);

        canvas.toBlob(
          (blob) => {
            if (blob) {
              const optimizedFile = new File([blob], file.name, {
                type: 'image/jpeg',
                lastModified: Date.now()
              });
              resolve(optimizedFile);
            } else {
              resolve(file);
            }
          },
          'image/jpeg',
          quality
        );
      };

      img.onerror = () => reject(new Error('Görsel yüklenemedi'));
      img.src = URL.createObjectURL(file);
    });
  }
};
