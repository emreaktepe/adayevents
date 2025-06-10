import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/authStore';

const JobApplicationForm = ({ job, onSubmit, onCancel }) => {
  const { user } = useAuthStore();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    current_company: '',
    years_of_experience: '',
    cover_letter: '',
    resume: null,
  });

  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [existingCV, setExistingCV] = useState(null);
  const [useExistingCV, setUseExistingCV] = useState(false);

  useEffect(() => {
    if (user) {
      fetchExistingCV();
    }
  }, [user]);

  const fetchExistingCV = async () => {
    if (!user) return;

    try {
      // Get alumni info first
      const { data: alumniData, error: alumniError } = await supabase
        .from('alumni')
        .select('member_id, first_name, last_name')
        .eq('user_id', user.id)
        .single();

      if (alumniError) {
        console.error('Error fetching alumni info:', alumniError);
        return;
      }

      if (!alumniData?.member_id) {
        console.log('No member_id found for user');
        return;
      }

      console.log('Looking for CV with member_id:', alumniData.member_id);

      // Check for existing CV files with this member_id (root level, not temp)
      const { data: files, error: storageError } = await supabase.storage
        .from('cv')
        .list('', {
          search: `${alumniData.member_id}_cv`
        });

      console.log('CV search result:', files, storageError);

      if (storageError) {
        console.error('Error checking existing CV:', storageError);
        return;
      }

      // Find the CV file
      if (files && files.length > 0) {
        const cvFile = files.find(file => 
          file.name.startsWith(`${alumniData.member_id}_cv.`) && 
          (file.name.endsWith('.pdf') || file.name.endsWith('.doc') || file.name.endsWith('.docx'))
        );
        
        console.log('Found CV file:', cvFile);
        
        if (cvFile) {
          setExistingCV({
            ...alumniData,
            cv_file_name: cvFile.name
          });
          setUseExistingCV(true); // Default to using existing CV if available
          console.log('Set existing CV:', cvFile.name);
        } else {
          console.log('No matching CV file found');
        }
      } else {
        console.log('No files found in CV bucket');
      }
    } catch (error) {
      console.error('Error fetching existing CV:', error);
    }
  };

  const validateForm = () => {
    const newErrors = {};
    if (!formData.name.trim()) {
      newErrors.name = 'Name is required';
    }
    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Email is invalid';
    }
    if (!formData.phone.trim()) {
      newErrors.phone = 'Phone number is required';
    }
    if (!formData.cover_letter.trim()) {
      newErrors.cover_letter = 'Cover letter is required';
    }
    if (!useExistingCV && !formData.resume) {
      newErrors.resume = 'Resume is required';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const uploadCV = async (file) => {
    try {
      // Get alumni info for proper naming
      const { data: alumniData, error: alumniError } = await supabase
        .from('alumni')
        .select('member_id, first_name, last_name')
        .eq('user_id', user.id)
        .single();

      if (alumniError || !alumniData?.member_id) {
        throw new Error('Alumni bilgisi bulunamadı. Önce profil bilgilerinizi tamamlayın.');
      }

      const fileExt = file.name.split('.').pop();
      const fileName = `${alumniData.member_id}_cv.${fileExt}`;
      const filePath = fileName; // Root'a kaydet, temp klasörüne değil

      console.log('Uploading CV:', fileName);
      setUploadProgress(20);

      // Check if CV already exists and remove it
      const { data: existingFiles } = await supabase.storage
        .from('cv')
        .list('', { search: `${alumniData.member_id}_cv` });

      if (existingFiles && existingFiles.length > 0) {
        // Remove existing CV
        const existingCV = existingFiles.find(f => 
          f.name.startsWith(`${alumniData.member_id}_cv.`)
        );
        if (existingCV) {
          await supabase.storage
            .from('cv')
            .remove([existingCV.name]);
        }
      }

      setUploadProgress(50);

      const { data, error } = await supabase.storage
        .from('cv')
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: true // Overwrite if exists
        });

      setUploadProgress(100);

      if (error) {
        console.error('CV upload error:', error);
        throw error;
      }

      console.log('CV uploaded successfully:', data);
      console.log('CV saved as:', fileName);
      return filePath;
    } catch (error) {
      console.error('CV upload failed:', error);
      setUploadProgress(0);
      throw new Error('CV upload failed: ' + error.message);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setIsSubmitting(true);
    try {
      let cvFilePath = null;
      
      // Use existing CV or upload new one
      if (useExistingCV && existingCV?.cv_file_name) {
        cvFilePath = existingCV.cv_file_name;
      } else if (formData.resume) {
        setUploadProgress(10);
        cvFilePath = await uploadCV(formData.resume);
      }

      // Prepare application data
      const applicationData = {
        ...formData,
        cv_file_path: cvFilePath
      };

      await onSubmit(applicationData);
      setUploadProgress(0);
    } catch (error) {
      console.error('Application submission error:', error);
      setErrors({ submit: 'Failed to submit application. Please try again.' });
      setUploadProgress(0);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
    // Clear error when user starts typing
    if (errors[name]) {
      setErrors((prev) => ({
        ...prev,
        [name]: '',
      }));
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      // Check file size (5MB limit)
      if (file.size > 5 * 1024 * 1024) {
        setErrors((prev) => ({
          ...prev,
          resume: 'File size should be less than 5MB',
        }));
        return;
      }

      // Check file type
      const allowedTypes = [
        'application/pdf',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      ];
      
      if (!allowedTypes.includes(file.type)) {
        setErrors((prev) => ({
          ...prev,
          resume: 'Only PDF, DOC, and DOCX files are allowed',
        }));
        return;
      }

      setFormData((prev) => ({
        ...prev,
        resume: file,
      }));
      setErrors((prev) => ({
        ...prev,
        resume: '',
      }));
      setUploadProgress(0);
      setUseExistingCV(false); // Switch to new CV when file selected
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <h2 className="text-2xl font-semibold mb-4">Apply for {job.title}</h2>
      
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Name Field */}
        <div>
          <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">
            Full Name *
          </label>
          <input
            type="text"
            id="name"
            name="name"
            value={formData.name}
            onChange={handleChange}
            className={`w-full px-4 py-2 border rounded-md focus:ring-blue-500 focus:border-blue-500 ${
              errors.name ? 'border-red-500' : 'border-gray-300'
            }`}
          />
          {errors.name && <p className="mt-1 text-sm text-red-600">{errors.name}</p>}
        </div>

        {/* Email Field */}
        <div>
          <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
            Email *
          </label>
          <input
            type="email"
            id="email"
            name="email"
            value={formData.email}
            onChange={handleChange}
            className={`w-full px-4 py-2 border rounded-md focus:ring-blue-500 focus:border-blue-500 ${
              errors.email ? 'border-red-500' : 'border-gray-300'
            }`}
          />
          {errors.email && <p className="mt-1 text-sm text-red-600">{errors.email}</p>}
        </div>

        {/* Phone Field */}
        <div>
          <label htmlFor="phone" className="block text-sm font-medium text-gray-700 mb-1">
            Phone Number *
          </label>
          <input
            type="tel"
            id="phone"
            name="phone"
            value={formData.phone}
            onChange={handleChange}
            className={`w-full px-4 py-2 border rounded-md focus:ring-blue-500 focus:border-blue-500 ${
              errors.phone ? 'border-red-500' : 'border-gray-300'
            }`}
          />
          {errors.phone && <p className="mt-1 text-sm text-red-600">{errors.phone}</p>}
        </div>

        {/* Current Company Field */}
        <div>
          <label htmlFor="current_company" className="block text-sm font-medium text-gray-700 mb-1">
            Current Company
          </label>
          <input
            type="text"
            id="current_company"
            name="current_company"
            value={formData.current_company}
            onChange={handleChange}
            className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
          />
        </div>

        {/* Years of Experience Field */}
        <div>
          <label htmlFor="years_of_experience" className="block text-sm font-medium text-gray-700 mb-1">
            Years of Experience
          </label>
          <input
            type="number"
            id="years_of_experience"
            name="years_of_experience"
            value={formData.years_of_experience}
            onChange={handleChange}
            min="0"
            className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
          />
        </div>

        {/* Cover Letter Field */}
        <div>
          <label htmlFor="cover_letter" className="block text-sm font-medium text-gray-700 mb-1">
            Cover Letter *
          </label>
          <textarea
            id="cover_letter"
            name="cover_letter"
            value={formData.cover_letter}
            onChange={handleChange}
            rows="5"
            className={`w-full px-4 py-2 border rounded-md focus:ring-blue-500 focus:border-blue-500 ${
              errors.cover_letter ? 'border-red-500' : 'border-gray-300'
            }`}
            placeholder="Tell us why you're interested in this position..."
          />
          {errors.cover_letter && (
            <p className="mt-1 text-sm text-red-600">{errors.cover_letter}</p>
          )}
        </div>

        {/* CV Selection */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-3">
            CV Seçimi *
          </label>
          
          {/* Existing CV Option */}
          {existingCV && (
            <div className="mb-4">
              <label className="flex items-center space-x-3 p-3 border border-gray-300 rounded-lg hover:bg-gray-50 cursor-pointer">
                <input
                  type="radio"
                  name="cvChoice"
                  checked={useExistingCV}
                  onChange={() => {
                    setUseExistingCV(true);
                    setFormData(prev => ({ ...prev, resume: null }));
                    setErrors(prev => ({ ...prev, resume: '' }));
                  }}
                  className="w-4 h-4 text-blue-600 focus:ring-blue-500"
                />
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-gray-900">Mevcut CV'mi Kullan</span>
                    <span className="px-2 py-1 bg-green-100 text-green-800 text-xs rounded-full">📄 Kayıtlı</span>
                  </div>
                  <p className="text-xs text-gray-500 mt-1">
                    {existingCV.first_name} {existingCV.last_name} - {existingCV.cv_file_name}
                  </p>
                </div>
              </label>
            </div>
          )}

          {/* New CV Upload Option */}
          <div className="mb-4">
            <label className="flex items-start space-x-3 p-3 border border-gray-300 rounded-lg hover:bg-gray-50 cursor-pointer">
              <input
                type="radio"
                name="cvChoice"
                checked={!useExistingCV}
                onChange={() => setUseExistingCV(false)}
                className="w-4 h-4 text-blue-600 focus:ring-blue-500 mt-1"
              />
              <div className="flex-1">
                <span className="text-sm font-medium text-gray-900">Yeni CV Yükle</span>
                <p className="text-xs text-gray-500 mt-1">
                  Bu başvuru için farklı bir CV kullanmak istiyorsanız
                </p>
                
                {!useExistingCV && (
                  <div className="mt-3">
                    <input
                      type="file"
                      id="resume"
                      name="resume"
                      onChange={handleFileChange}
                      accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                      className={`w-full px-3 py-2 border rounded-md focus:ring-blue-500 focus:border-blue-500 text-sm ${
                        errors.resume ? 'border-red-500' : 'border-gray-300'
                      }`}
                    />
                    {formData.resume && (
                      <p className="mt-2 text-sm text-green-600 flex items-center gap-1">
                        ✓ Seçilen: {formData.resume.name}
                      </p>
                    )}
                    {uploadProgress > 0 && uploadProgress < 100 && (
                      <div className="mt-2">
                        <div className="bg-gray-200 rounded-full h-2">
                          <div 
                            className="bg-blue-600 h-2 rounded-full transition-all duration-300" 
                            style={{ width: `${uploadProgress}%` }}
                          ></div>
                        </div>
                        <p className="text-xs text-gray-500 mt-1">Yükleniyor... {uploadProgress}%</p>
                      </div>
                    )}
                    <p className="mt-1 text-xs text-gray-500">Maksimum 5MB. PDF, DOC, DOCX formatları desteklenir</p>
                  </div>
                )}
              </div>
            </label>
          </div>

          {errors.resume && <p className="mt-1 text-sm text-red-600">{errors.resume}</p>}

          {!existingCV && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
              <p className="text-sm text-blue-700">
                💡 <strong>İpucu:</strong> Alumni Dashboard'da CV'nizi kaydettiğinizde, gelecekteki başvurularınızda hızlıca kullanabilirsiniz.
              </p>
            </div>
          )}
        </div>

        {/* Error Message */}
        {errors.submit && (
          <p className="text-sm text-red-600">{errors.submit}</p>
        )}

        {/* Form Actions */}
        <div className="flex space-x-4">
          <button
            type="submit"
            disabled={isSubmitting}
            className="flex-1 bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 disabled:opacity-50"
          >
            {isSubmitting ? 'Başvuru Gönderiliyor...' : 'Başvuruyu Gönder'}
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 bg-gray-100 text-gray-700 px-4 py-2 rounded-md hover:bg-gray-200"
          >
            İptal
          </button>
        </div>
      </form>
    </div>
  );
};

export default JobApplicationForm; 