import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/authStore';
import { downloadCV, previewCV, getFileIcon } from '../../utils/cvUtils';
import { 
  FileText, 
  Upload, 
  Eye, 
  Download, 
  Trash2, 
  Check, 
  X, 
  Clock,
  AlertCircle,
  Plus
} from 'lucide-react';

interface AlumniInfo {
  member_id: string;
  first_name: string;
  last_name: string;
}

const CVManagement: React.FC = () => {
  const { user } = useAuthStore();
  const [alumniInfo, setAlumniInfo] = useState<AlumniInfo | null>(null);
  const [currentCV, setCurrentCV] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      fetchAlumniInfo();
    }
  }, [user]);

  const fetchAlumniInfo = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('alumni')
        .select('member_id, first_name, last_name')
        .eq('user_id', user.id)
        .single();

      if (error) throw error;

      setAlumniInfo(data);
      await checkExistingCV(data.member_id);
    } catch (error) {
      console.error('Error fetching alumni info:', error);
      setError('Kullanıcı bilgileri yüklenirken hata oluştu');
    } finally {
      setLoading(false);
    }
  };

  const checkExistingCV = async (memberId: string) => {
    try {
      // Check for existing CV files with this member_id
      const { data: files, error } = await supabase.storage
        .from('cv') // Change this to your actual bucket name
        .list('', {
          search: `${memberId}_cv`
        });

      if (error) {
        console.error('Error checking existing CV:', error);
        return;
      }

      // Find the most recent CV file
      if (files && files.length > 0) {
        const cvFile = files.find(file => 
          file.name.startsWith(`${memberId}_cv.`) && 
          (file.name.endsWith('.pdf') || file.name.endsWith('.doc') || file.name.endsWith('.docx'))
        );
        
        if (cvFile) {
          setCurrentCV(cvFile.name);
        }
      }
    } catch (error) {
      console.error('Error checking existing CV:', error);
    }
  };

  const uploadCV = async (file: File): Promise<string> => {
    if (!alumniInfo) throw new Error('Alumni bilgisi bulunamadı');

    const fileExt = file.name.split('.').pop();
    const fileName = `${alumniInfo.member_id}_cv.${fileExt}`;
    const filePath = fileName;

    setUploadProgress(20);

    // Delete existing CV if any
    if (currentCV) {
      await supabase.storage
        .from('cv') // Change this to your actual bucket name
        .remove([currentCV]);
    }

    setUploadProgress(50);

    const { data, error } = await supabase.storage
      .from('cv') // Change this to your actual bucket name
      .upload(filePath, file, {
        cacheControl: '3600',
        upsert: true // Overwrite if exists
      });

    setUploadProgress(100);

    if (error) {
      console.error('Upload error:', error);
      throw error;
    }

    console.log('File uploaded successfully:', data);
    console.log('Original file size:', file.size, 'bytes');
    
    // Verify upload by checking file exists
    const { data: checkData, error: checkError } = await supabase.storage
      .from('cv') // Change this to your actual bucket name
      .list('', { search: fileName });
    
    console.log('File verification:', checkData, checkError);

    return fileName;
  };

  const handleFileUpload = async () => {
    if (!selectedFile || !alumniInfo) return;

    setUploading(true);
    setError(null);

    try {
      const newFileName = await uploadCV(selectedFile);
      setCurrentCV(newFileName);
      setSelectedFile(null);
      setUploadProgress(0);
      
      alert('CV başarıyla yüklendi!');
    } catch (error: any) {
      console.error('CV upload error:', error);
      setError('CV yüklenirken hata oluştu: ' + error.message);
      setUploadProgress(0);
    } finally {
      setUploading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // File size check (5MB)
    if (file.size > 5 * 1024 * 1024) {
      setError('Dosya boyutu 5MB\'dan küçük olmalıdır');
      return;
    }

    // File type check
    const allowedTypes = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ];

    if (!allowedTypes.includes(file.type)) {
      setError('Sadece PDF, DOC ve DOCX dosyaları kabul edilir');
      return;
    }

    setSelectedFile(file);
    setError(null);
  };

  const handleDeleteCV = async () => {
    if (!currentCV || !alumniInfo) return;

    if (!confirm('CV\'nizi silmek istediğinizden emin misiniz?')) {
      return;
    }

    try {
      setLoading(true);

      await supabase.storage
        .from('cv') // Change this to your actual bucket name
        .remove([currentCV]);

      setCurrentCV(null);
      alert('CV başarıyla silindi!');
    } catch (error: any) {
      console.error('CV delete error:', error);
      setError('CV silinirken hata oluştu: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handlePreviewCV = () => {
    if (currentCV) {
      previewCV(currentCV);
    }
  };

  const handleDownloadCV = () => {
    if (currentCV && alumniInfo) {
      downloadCV(currentCV, `${alumniInfo.first_name}_${alumniInfo.last_name}`);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200">
        <div className="p-6 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
            <FileText className="w-5 h-5 text-blue-600" />
            CV Yönetimi
          </h3>
          <p className="text-sm text-gray-600 mt-1">
            CV'nizi yükleyip yönetin ve iş başvurularınızda kullanın
          </p>
          {alumniInfo && (
            <p className="text-xs text-gray-500 mt-1">
              Üye ID: {alumniInfo.member_id}
            </p>
          )}
        </div>

        {/* Current CV Section */}
        <div className="p-6">
          {currentCV ? (
            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-green-100 text-green-600 rounded-lg flex items-center justify-center">
                    <FileText className="w-6 h-6" />
                  </div>
                  <div>
                    <h4 className="font-medium text-green-900">
                      {getFileIcon(currentCV)} Mevcut CV: {currentCV}
                    </h4>
                    <p className="text-sm text-green-600">
                      {alumniInfo?.first_name} {alumniInfo?.last_name}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={handlePreviewCV}
                    className="flex items-center gap-2 px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    <Eye className="w-4 h-4" />
                    Görüntüle
                  </button>
                  <button
                    onClick={handleDownloadCV}
                    className="flex items-center gap-2 px-3 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                  >
                    <Download className="w-4 h-4" />
                    İndir
                  </button>
                  <button
                    onClick={handleDeleteCV}
                    className="flex items-center gap-2 px-3 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                    Sil
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-8 text-center">
              <FileText className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <h4 className="text-lg font-medium text-gray-900 mb-2">Henüz CV Yok</h4>
              <p className="text-gray-600">
                CV'nizi yükleyerek iş başvurularınızda kullanabilirsiniz
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Upload Section */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200">
        <div className="p-6 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
            <Upload className="w-5 h-5 text-blue-600" />
            {currentCV ? 'CV Güncelle' : 'CV Yükle'}
          </h3>
        </div>

        <div className="p-6">
          {/* File Selection */}
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                CV Dosyası Seç (PDF, DOC, DOCX)
              </label>
              <input
                type="file"
                accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                onChange={handleFileChange}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
              <p className="mt-1 text-sm text-gray-500">
                Maksimum dosya boyutu: 5MB. Desteklenen formatlar: PDF, DOC, DOCX
              </p>
              <p className="mt-1 text-xs text-blue-600">
                💡 Dosya adı: {alumniInfo?.member_id}_cv.{selectedFile ? selectedFile.name.split('.').pop() : '[uzantı]'}
              </p>
            </div>

            {selectedFile && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-blue-100 text-blue-600 rounded flex items-center justify-center">
                      {getFileIcon(selectedFile.name)}
                    </div>
                    <div>
                      <p className="font-medium text-blue-900">{selectedFile.name}</p>
                      <p className="text-sm text-blue-600">
                        {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => setSelectedFile(null)}
                    className="p-1 text-gray-400 hover:text-gray-600"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* Upload Progress */}
            {uploadProgress > 0 && uploadProgress < 100 && (
              <div className="space-y-2">
                <div className="bg-gray-200 rounded-full h-2">
                  <div 
                    className="bg-blue-600 h-2 rounded-full transition-all duration-300" 
                    style={{ width: `${uploadProgress}%` }}
                  ></div>
                </div>
                <p className="text-xs text-gray-500">Yükleniyor... {uploadProgress}%</p>
              </div>
            )}

            {/* Error Message */}
            {error && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                <div className="flex items-center gap-2">
                  <AlertCircle className="w-5 h-5 text-red-500" />
                  <p className="text-sm text-red-700">{error}</p>
                </div>
              </div>
            )}

            {/* Upload Button */}
            <button
              onClick={handleFileUpload}
              disabled={!selectedFile || uploading}
              className={`w-full flex items-center justify-center gap-2 px-4 py-3 rounded-lg font-medium transition-colors ${
                selectedFile && !uploading
                  ? 'bg-blue-600 text-white hover:bg-blue-700'
                  : 'bg-gray-300 text-gray-500 cursor-not-allowed'
              }`}
            >
              {uploading ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                  Yükleniyor...
                </>
              ) : (
                <>
                  <Upload className="w-4 h-4" />
                  {currentCV ? 'CV\'yi Güncelle' : 'CV\'yi Yükle'}
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Info Section */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <div className="flex items-start gap-3">
          <div className="w-6 h-6 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
            <Check className="w-4 h-4" />
          </div>
          <div>
            <h4 className="font-medium text-blue-900 mb-1">CV Yönetimi Hakkında</h4>
            <ul className="text-sm text-blue-700 space-y-1">
              <li>• CV'niz {alumniInfo?.member_id}_cv.{'{uzantı}'} formatında saklanır</li>
              <li>• İş başvuru formunda mevcut CV'nizi otomatik kullanabilirsiniz</li>
              <li>• CV'nizi istediğiniz zaman güncelleyebilir veya silebilirsiniz</li>
              <li>• Eski CV'niz silinip yerine yenisi yüklenir</li>
              <li>• CV'nizi başkaları görememez, sadece başvuru yaptığınız işverenler erişebilir</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CVManagement; 