import React, { useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/authStore';
import { 
  Save, 
  X, 
  Building, 
  MapPin, 
  DollarSign, 
  Calendar, 
  FileText, 
  Mail, 
  Globe, 
  Clock,
  CheckCircle,
  AlertCircle,
  Tag
} from 'lucide-react';

interface JobCreateFormProps {
  onSuccess: () => void;
  onCancel: () => void;
}

const JobCreateForm: React.FC<JobCreateFormProps> = ({ onSuccess, onCancel }) => {
  const { user } = useAuthStore();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    company: '',
    description: '',
    requirements: '',
    location: '',
    work_type: 'full-time',
    experience_level: 'mid',
    salary_min: '',
    salary_max: '',
    currency: 'TRY',
    application_email: '',
    application_url: '',
    application_deadline: '',
    company_logo: '',
    benefits: '',
    tags: '',
    status: 'pending_approval'
  });

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    
    if (type === 'checkbox') {
      const checked = (e.target as HTMLInputElement).checked;
      setFormData(prev => ({
        ...prev,
        [name]: checked
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: value
      }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setLoading(true);
    try {
      // Prepare tags for PostgreSQL text[] format
      let tagsValue = null;
      if (formData.tags && formData.tags.trim()) {
        const cleanTags = formData.tags
          .split(',')
          .map(tag => tag.trim())
          .filter(tag => tag.length > 0);
        
        if (cleanTags.length > 0) {
          // Try PostgreSQL array string format: {tag1,tag2,tag3}
          tagsValue = `{${cleanTags.map(tag => `"${tag.replace(/"/g, '\\"')}"`).join(',')}}`;
        }
      }

      // Prepare benefits for PostgreSQL text[] format (if it contains commas)
      let benefitsValue = formData.benefits || null;
      if (formData.benefits && formData.benefits.includes(',')) {
        const cleanBenefits = formData.benefits
          .split(',')
          .map(benefit => benefit.trim())
          .filter(benefit => benefit.length > 0);
        
        if (cleanBenefits.length > 1) {
          // If multiple benefits, format as PostgreSQL array
          benefitsValue = `{${cleanBenefits.map(benefit => `"${benefit.replace(/"/g, '\\"')}"`).join(',')}}`;
        }
      }

      console.log('Form tags input:', formData.tags);
      console.log('PostgreSQL formatted tags:', tagsValue);
      console.log('Form benefits input:', formData.benefits);
      console.log('PostgreSQL formatted benefits:', benefitsValue);

      // Prepare data for insertion
      const jobData = {
        title: formData.title,
        company: formData.company,
        description: formData.description,
        location: formData.location,
        work_type: formData.work_type,
        experience_level: formData.experience_level,
        requirements: formData.requirements,
        salary_min: formData.salary_min ? parseInt(formData.salary_min) : null,
        salary_max: formData.salary_max ? parseInt(formData.salary_max) : null,
        currency: formData.currency,
        application_email: formData.application_email,
        application_url: formData.application_url || null,
        application_deadline: formData.application_deadline || null,
        company_logo: formData.company_logo || null,
        benefits: benefitsValue,
        tags: tagsValue,
        status: 'pending_approval',
        posted_by: user.id,
        featured: false,
        application_count: 0,
        view_count: 0,
        created_at: new Date().toISOString()
      };

      console.log('Job data being sent:', jobData);

      // Try insertion with tags and benefits
      let { data, error } = await supabase
        .from('job_postings')
        .insert([jobData])
        .select()
        .single();

      // If array format causes issues, retry with simpler format
      if (error && error.message?.includes('malformed array literal')) {
        console.log('Array format failed, retrying with text format...');
        
        const jobDataSimple = {
          ...jobData,
          benefits: formData.benefits || null,  // Keep as simple text
          tags: null  // Remove tags temporarily
        };
        
        const result = await supabase
          .from('job_postings')
          .insert([jobDataSimple])
          .select()
          .single();
          
        data = result.data;
        error = result.error;
        
        if (!error) {
          console.log('Job created successfully with simple text format.');
        }
      }

      if (error) {
        console.error('Supabase insertion error:', error);
        throw error;
      }

      console.log('Job posting created successfully:', data);
      alert('İş ilanınız başarıyla oluşturuldu! Admin onayından sonra yayınlanacaktır.');
      onSuccess();
    } catch (error: any) {
      console.error('Error creating job posting:', error);
      alert(`İş ilanı oluşturulurken hata oluştu: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="bg-white rounded-lg border border-gray-200 shadow-sm">
        <div className="px-6 py-4 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-gray-900 flex items-center gap-2">
              <Building className="w-5 h-5 text-blue-600" />
              Yeni İş İlanı Oluştur
            </h2>
            <button
              onClick={onCancel}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <X className="w-5 h-5 text-gray-500" />
            </button>
          </div>
          <p className="text-sm text-gray-600 mt-1">
            İlanınız admin onayından sonra sitede yayınlanacaktır.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Basic Information */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <FileText className="w-4 h-4 inline mr-1" />
                İş Pozisyonu *
              </label>
              <input
                type="text"
                name="title"
                value={formData.title}
                onChange={handleInputChange}
                required
                placeholder="örn: Senior Frontend Developer"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <Building className="w-4 h-4 inline mr-1" />
                Şirket Adı *
              </label>
              <input
                type="text"
                name="company"
                value={formData.company}
                onChange={handleInputChange}
                required
                placeholder="örn: Tech Solutions A.Ş."
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <MapPin className="w-4 h-4 inline mr-1" />
                Konum *
              </label>
              <input
                type="text"
                name="location"
                value={formData.location}
                onChange={handleInputChange}
                required
                placeholder="örn: İstanbul, Türkiye"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Çalışma Türü *
              </label>
              <select
                name="work_type"
                value={formData.work_type}
                onChange={handleInputChange}
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="full-time">Tam Zamanlı</option>
                <option value="part-time">Yarı Zamanlı</option>
                <option value="internship">Staj</option>
                <option value="freelance">Freelance</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Deneyim Seviyesi *
              </label>
              <select
                name="experience_level"
                value={formData.experience_level}
                onChange={handleInputChange}
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="entry">Giriş Seviyesi (0-2 yıl)</option>
                <option value="mid">Orta Seviye (2-5 yıl)</option>
                <option value="senior">Kıdemli (5+ yıl)</option>
                <option value="executive">Yönetici</option>
              </select>
            </div>
          </div>

          {/* Salary Information */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <DollarSign className="w-4 h-4 inline mr-1" />
                Minimum Maaş
              </label>
              <input
                type="number"
                name="salary_min"
                value={formData.salary_min}
                onChange={handleInputChange}
                placeholder="15000"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Maksimum Maaş
              </label>
              <input
                type="number"
                name="salary_max"
                value={formData.salary_max}
                onChange={handleInputChange}
                placeholder="25000"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Para Birimi
              </label>
              <select
                name="currency"
                value={formData.currency}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="TRY">TRY (₺)</option>
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (€)</option>
              </select>
            </div>
          </div>

          {/* Job Description */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              İş Tanımı *
            </label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleInputChange}
              required
              rows={4}
              placeholder="İş pozisyonunun detaylı açıklaması..."
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          {/* Requirements */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Gereksinimler *
            </label>
            <textarea
              name="requirements"
              value={formData.requirements}
              onChange={handleInputChange}
              required
              rows={4}
              placeholder="Aranan nitelikler, beceriler ve deneyim..."
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          {/* Benefits */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Yan Haklar
            </label>
            <textarea
              name="benefits"
              value={formData.benefits}
              onChange={handleInputChange}
              rows={3}
              placeholder="Sağlık sigortası, öğle yemeği, esnek çalışma saatleri, uzaktan çalışma..."
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            <p className="text-xs text-gray-500 mt-1">
              Birden fazla yan hak varsa virgülle ayırarak yazabilirsiniz
            </p>
          </div>

          {/* Tags */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <Tag className="w-4 h-4 inline mr-1" />
              Etiketler
            </label>
            <input
              type="text"
              name="tags"
              value={formData.tags}
              onChange={handleInputChange}
              placeholder="frontend, react, typescript, javascript (virgülle ayırın)"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            <p className="text-xs text-gray-500 mt-1">
              Etiketleri virgülle ayırarak yazın. Örnek: frontend, react, typescript
            </p>
          </div>

          {/* Application Information */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <Mail className="w-4 h-4 inline mr-1" />
                Başvuru E-postası *
              </label>
              <input
                type="email"
                name="application_email"
                value={formData.application_email}
                onChange={handleInputChange}
                required
                placeholder="hr@sirket.com"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <Globe className="w-4 h-4 inline mr-1" />
                Başvuru URL'si
              </label>
              <input
                type="url"
                name="application_url"
                value={formData.application_url}
                onChange={handleInputChange}
                placeholder="https://sirket.com/kariyer"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <Calendar className="w-4 h-4 inline mr-1" />
                Başvuru Son Tarihi
              </label>
              <input
                type="date"
                name="application_deadline"
                value={formData.application_deadline}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Şirket Logosu URL'si
              </label>
              <input
                type="url"
                name="company_logo"
                value={formData.company_logo}
                onChange={handleInputChange}
                placeholder="https://sirket.com/logo.png"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>

          {/* Form Actions */}
          <div className="flex items-center justify-between pt-6 border-t border-gray-200">
            <div className="flex items-center text-sm text-gray-600">
              <AlertCircle className="w-4 h-4 mr-2 text-yellow-500" />
              İlanınız yönetici onayından sonra yayınlanacaktır
            </div>
            
            <div className="flex gap-3">
              <button
                type="button"
                onClick={onCancel}
                className="px-4 py-2 text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
              >
                İptal
              </button>
              <button
                type="submit"
                disabled={loading}
                className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
              >
                {loading ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    Kaydediliyor...
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    İlanı Oluştur
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

export default JobCreateForm; 