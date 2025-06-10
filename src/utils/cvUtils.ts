import { supabase } from '../lib/supabase';

// Change this if your bucket name is different
const CV_BUCKET_NAME = 'cv'; // Change to your actual bucket name

export const getCVDownloadUrl = async (cvFilePath: string): Promise<string | null> => {
  try {
    if (!cvFilePath) return null;

    console.log('Getting download URL for:', cvFilePath);

    // First try public URL since bucket is public
    const { data: publicData } = supabase.storage
      .from(CV_BUCKET_NAME)
      .getPublicUrl(cvFilePath);

    console.log('Public URL:', publicData.publicUrl);

    // If public URL fails, try signed URL
    if (publicData.publicUrl) {
      return publicData.publicUrl;
    }

    const { data, error } = await supabase.storage
      .from(CV_BUCKET_NAME)
      .createSignedUrl(cvFilePath, 3600); // 1 hour expiry

    if (error) {
      console.error('Error creating CV download URL:', error);
      return null;
    }

    console.log('Signed URL:', data.signedUrl);
    return data.signedUrl;
  } catch (error) {
    console.error('Error getting CV download URL:', error);
    return null;
  }
};

export const downloadCV = async (cvFilePath: string, applicantName?: string) => {
  try {
    console.log('Downloading CV:', cvFilePath);
    const url = await getCVDownloadUrl(cvFilePath);
    if (!url) {
      alert('CV dosyası bulunamadı.');
      return;
    }

    console.log('Download URL obtained:', url);

    // Create a temporary link to download the file
    const link = document.createElement('a');
    link.href = url;
    
    // Extract file extension from path
    const fileExt = cvFilePath.split('.').pop() || 'pdf';
    const fileName = applicantName 
      ? `${applicantName}_CV.${fileExt}` 
      : `CV_${Date.now()}.${fileExt}`;
    
    link.download = fileName;
    link.target = '_blank'; // Open in new tab if download fails
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  } catch (error) {
    console.error('Error downloading CV:', error);
    alert('CV indirilirken hata oluştu.');
  }
};

export const previewCV = async (cvFilePath: string) => {
  try {
    console.log('Previewing CV:', cvFilePath);
    const url = await getCVDownloadUrl(cvFilePath);
    if (!url) {
      alert('CV dosyası bulunamadı.');
      return;
    }

    console.log('Preview URL obtained:', url);

    // Open in new tab for preview
    window.open(url, '_blank');
  } catch (error) {
    console.error('Error previewing CV:', error);
    alert('CV önizlenirken hata oluştu.');
  }
};

export const getFileIcon = (filePath: string) => {
  const extension = filePath.split('.').pop()?.toLowerCase();
  
  switch (extension) {
    case 'pdf':
      return '📄';
    case 'doc':
    case 'docx':
      return '📝';
    default:
      return '📄';
  }
};

export const getFileSize = async (cvFilePath: string): Promise<string | null> => {
  try {
    const { data, error } = await supabase.storage
      .from(CV_BUCKET_NAME)
      .list('', {
        search: cvFilePath.split('/').pop()
      });

    if (error || !data || data.length === 0) {
      return null;
    }

    const file = data[0];
    const sizeInBytes = file.metadata?.size;
    
    if (!sizeInBytes) return null;

    // Convert to human readable format
    const sizeInMB = (sizeInBytes / (1024 * 1024)).toFixed(2);
    return `${sizeInMB} MB`;
  } catch (error) {
    console.error('Error getting file size:', error);
    return null;
  }
}; 