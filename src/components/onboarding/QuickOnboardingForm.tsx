import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabaseClient';

interface FormData {
  firstName: string;
  lastName: string;
  phoneNumber: string;
  birthDate: string;
  nationality: string;
  tcNo: string;
  company: string;
  jobTitle: string;
  educationLevel: string;
  department: string;
  graduationYear: string;
  referenceMemberIDs: string[];
  kvkkAccepted: boolean;
  termsConditionsAccepted: boolean;
  privacyPolicyAccepted: boolean;
  // Document uploads
  membershipForm: File | null;
  diplomaDocument: File | null;
}

// Helper function to generate unique member ID
const generateUniqueMemberId = async (): Promise<string> => {
  const memberIdPrefix = 'BM';
  const year = new Date().getFullYear().toString().slice(-2);
  
  try {
    // Get the highest existing member ID for this year
    const { data: existingMembers, error } = await supabase
      .from('alumni')
      .select('member_id')
      .like('member_id', `${memberIdPrefix}${year}%`)
      .order('member_id', { ascending: false })
      .limit(1);

    if (error) {
      console.error('Error fetching existing member IDs:', error);
      // Fallback to timestamp-based unique ID
      const timestamp = Date.now().toString().slice(-4);
      return `${memberIdPrefix}${year}${timestamp}`;
    }

    let nextSequence = 1;
    if (existingMembers && existingMembers.length > 0) {
      const lastMemberId = existingMembers[0].member_id;
      // Extract sequence from member ID (last 4 digits)
      const sequenceMatch = lastMemberId.match(/\d{4}$/);
      if (sequenceMatch) {
        const lastSequence = parseInt(sequenceMatch[0]) || 0;
        nextSequence = lastSequence + 1;
      }
    }

    const sequence = String(nextSequence).padStart(4, '0');
    const newMemberId = `${memberIdPrefix}${year}${sequence}`;
    
    // Double-check uniqueness
    const { data: duplicate, error: duplicateError } = await supabase
      .from('alumni')
      .select('member_id')
      .eq('member_id', newMemberId)
      .maybeSingle(); // Use maybeSingle instead of single to avoid error if not found

    if (duplicateError) {
      console.error('Error checking duplicate member ID:', duplicateError);
      // Add random suffix to ensure uniqueness
      const randomSuffix = Math.floor(Math.random() * 999).toString().padStart(3, '0');
      return `${memberIdPrefix}${year}${randomSuffix}`;
    }

    if (duplicate) {
      // If still duplicate, add timestamp suffix
      const timestamp = Date.now().toString().slice(-3);
      return `${memberIdPrefix}${year}${sequence.slice(0, 1)}${timestamp}`;
    }

    return newMemberId;

  } catch (error) {
    console.error('Unexpected error in generateUniqueMemberId:', error);
    // Ultimate fallback: timestamp-based ID
    const timestamp = Date.now().toString().slice(-4);
    return `${memberIdPrefix}${year}${timestamp}`;
  }
};

const QuickOnboardingForm: React.FC = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>('');
  const [success, setSuccess] = useState<string>('');
  
  const [formData, setFormData] = useState<FormData>({
    firstName: '',
    lastName: '',
    phoneNumber: '',
    birthDate: '',
    nationality: 'Türkiye',
    tcNo: '',
    company: '',
    jobTitle: '',
    educationLevel: 'bachelor',
    department: '',
    graduationYear: '',
    referenceMemberIDs: [],
    kvkkAccepted: false,
    termsConditionsAccepted: false,
    privacyPolicyAccepted: false,
    membershipForm: null,
    diplomaDocument: null,
  });

  // Load existing profile data for reapplication
  useEffect(() => {
    // Initialize with one empty reference field if none exist
    if (formData.referenceMemberIDs.length === 0) {
      setFormData(prev => ({ ...prev, referenceMemberIDs: [''] }));
    }
    
    const loadExistingProfile = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        const { data: existingAlumni, error } = await supabase
          .from('alumni')
          .select('*')
          .eq('user_id', user.id)
          .single();

        if (existingAlumni && existingAlumni.admin_approval_status === 'rejected') {
          console.log('Loading existing profile for reapplication:', existingAlumni);
          setFormData({
            firstName: existingAlumni.first_name || '',
            lastName: existingAlumni.last_name || '',
            phoneNumber: existingAlumni.phone_number || '',
            birthDate: existingAlumni.birth_date || '',
            nationality: existingAlumni.nationality || '',
            tcNo: existingAlumni.tc_no || '',
            company: existingAlumni.current_job?.company || '',
            jobTitle: existingAlumni.current_job?.title || '',
            educationLevel: existingAlumni.education_level || 'bachelor',
            department: existingAlumni.department || '',
            graduationYear: existingAlumni.graduation_year?.toString() || '',
            referenceMemberIDs: existingAlumni.reference_member_ids ? (() => {
              try {
                return JSON.parse(existingAlumni.reference_member_ids);
              } catch (e) {
                // If JSON parse fails, try comma-separated string
                if (typeof existingAlumni.reference_member_ids === 'string') {
                  return existingAlumni.reference_member_ids.split(',').map((id: string) => id.trim()).filter((id: string) => id.length > 0);
                }
                return [];
              }
            })() : [],
            kvkkAccepted: false, // Always require re-acceptance
            termsConditionsAccepted: false,
            privacyPolicyAccepted: false,
            membershipForm: null, // Documents need to be re-uploaded
            diplomaDocument: null
          });
        }
      } catch (error) {
        console.error('Error loading existing profile:', error);
      }
    };

    loadExistingProfile();
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    if (type === 'checkbox') {
      const checked = (e.target as HTMLInputElement).checked;
      setFormData(prev => ({ ...prev, [name]: checked }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, fieldName: 'membershipForm' | 'diplomaDocument') => {
    const file = e.target.files?.[0] || null;
    if (file) {
      // Validate file type (PDF only)
      if (file.type !== 'application/pdf') {
        alert('Lütfen sadece PDF dosyası yükleyiniz.');
        e.target.value = '';
        return;
      }
      // Validate file size (max 10MB)
      if (file.size > 10 * 1024 * 1024) {
        alert('Dosya boyutu 10MB\'dan küçük olmalıdır.');
        e.target.value = '';
        return;
      }
    }
    setFormData(prev => ({ ...prev, [fieldName]: file }));
  };

  const downloadMembershipForm = () => {
    // Create a download link for the membership form
    const link = document.createElement('a');
    link.href = '/Bilgi Mezun Üyelik Formu.pdf';
    link.download = 'Bilgi Mezun Üyelik Formu.pdf';
    link.target = '_blank';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Belgeleri Supabase Storage'a yükle
  const uploadDocuments = async (alumniId: string, userId: string, memberId: string) => {
    const uploadedDocuments = [];

    try {
      console.log('📂 Belgeler yükleniyor...', { alumniId, userId });

      // Mezuniyet belgesi yükleme
      if (formData.diplomaDocument) {
        const diplomaFileName = `${memberId}_diploma_${Date.now()}.${formData.diplomaDocument.name.split('.').pop()}`;
        const diplomaPath = `${memberId}/mezuniyetbelgeleri/${diplomaFileName}`;
        
        console.log('🎓 Mezuniyet belgesi yükleniyor:', diplomaPath);
        
        const { data: diplomaUpload, error: diplomaError } = await supabase.storage
          .from('graduation-documents')
          .upload(diplomaPath, formData.diplomaDocument, {
            upsert: true // Aynı dosya adında dosya varsa üzerine yaz
          });

        if (diplomaError) {
          console.error('❌ Mezuniyet belgesi yükleme hatası:', diplomaError);
          throw new Error(`Mezuniyet belgesi yükleme hatası: ${diplomaError.message}`);
        }

        console.log('✅ Mezuniyet belgesi yüklendi:', diplomaUpload);

        // application_documents tablosuna kaydet
        const { data: diplomaDoc, error: diplomaDocError } = await supabase
          .from('application_documents')
          .insert({
            alumni_id: alumniId,
            document_type: 'diplomaDocument',
            document_name: formData.diplomaDocument.name,
            file_path: diplomaUpload.path,
            file_size: formData.diplomaDocument.size,
            mime_type: formData.diplomaDocument.type,
            verification_status: 'pending',
            is_required: true,
            upload_date: new Date().toISOString(),
            metadata: {
              original_name: formData.diplomaDocument.name,
              uploaded_by: userId,
              member_id: memberId,
              upload_timestamp: new Date().toISOString()
            }
          })
          .select()
          .single();

        if (diplomaDocError) {
          console.error('❌ Mezuniyet belgesi kaydı hatası:', diplomaDocError);
          throw new Error(`Mezuniyet belgesi kaydı hatası: ${diplomaDocError.message}`);
        }
        
        uploadedDocuments.push(diplomaDoc);
        console.log('✅ Mezuniyet belgesi kaydedildi:', diplomaDoc);
      }

      // Üyelik formu yükleme
      if (formData.membershipForm) {
        const formFileName = `${memberId}_membership_form_${Date.now()}.${formData.membershipForm.name.split('.').pop()}`;
        const formPath = `${memberId}/form/${formFileName}`;
        
        console.log('📋 Üyelik formu yükleniyor:', formPath);
        
        const { data: formUpload, error: formError } = await supabase.storage
          .from('graduation-documents')
          .upload(formPath, formData.membershipForm, {
            upsert: true // Aynı dosya adında dosya varsa üzerine yaz
          });

        if (formError) {
          console.error('❌ Üyelik formu yükleme hatası:', formError);
          throw new Error(`Üyelik formu yükleme hatası: ${formError.message}`);
        }

        console.log('✅ Üyelik formu yüklendi:', formUpload);

        // application_documents tablosuna kaydet
        const { data: formDoc, error: formDocError } = await supabase
          .from('application_documents')
          .insert({
            alumni_id: alumniId,
            document_type: 'membershipForm',
            document_name: formData.membershipForm.name,
            file_path: formUpload.path,
            file_size: formData.membershipForm.size,
            mime_type: formData.membershipForm.type,
            verification_status: 'pending',
            is_required: true,
            upload_date: new Date().toISOString(),
            metadata: {
              original_name: formData.membershipForm.name,
              uploaded_by: userId,
              member_id: memberId,
              upload_timestamp: new Date().toISOString()
            }
          })
          .select()
          .single();

        if (formDocError) {
          console.error('❌ Üyelik formu kaydı hatası:', formDocError);
          throw new Error(`Üyelik formu kaydı hatası: ${formDocError.message}`);
        }
        
        uploadedDocuments.push(formDoc);
        console.log('✅ Üyelik formu kaydedildi:', formDoc);
      }

      console.log('🎉 Tüm belgeler başarıyla yüklendi:', uploadedDocuments);
      return uploadedDocuments;
      
    } catch (error) {
      console.error('❌ Belge yükleme hatası:', error);
      
      // Hata durumunda yüklenen dosyaları temizle
      for (const doc of uploadedDocuments) {
        try {
          if (doc.file_path) {
            console.log('🧹 Temizleniyor:', doc.file_path);
            await supabase.storage
              .from('graduation-documents')
              .remove([doc.file_path]);
          }
        } catch (cleanupError) {
          console.error('🚨 Belge temizleme hatası:', cleanupError);
        }
      }
      throw error;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      // Validation
      const requiredFields = [
        'firstName', 'lastName', 'phoneNumber', 'birthDate', 'nationality', 'tcNo',
        'company', 'jobTitle', 'educationLevel', 'department', 'graduationYear',
        'referenceMemberIDs'
      ];

      const missingFields = requiredFields.filter(field => {
        if (field === 'referenceMemberIDs') {
          return formData.referenceMemberIDs.length === 0 || formData.referenceMemberIDs.every(ref => ref.trim() === '');
        }
        return !formData[field as keyof FormData];
      });
      if (missingFields.length > 0) {
        throw new Error(`Eksik alanlar: ${missingFields.join(', ')}`);
      }

      // Validate references
      const validRefs = formData.referenceMemberIDs.filter(ref => ref.trim() !== '');
      if (validRefs.length === 0) {
        throw new Error('En az bir referans üye ID girmelisiniz');
      }

      if (!formData.kvkkAccepted || !formData.termsConditionsAccepted) {
        throw new Error('KVKK ve kullanım şartlarını kabul etmelisiniz');
      }

      if (!formData.membershipForm) {
        throw new Error('Üyelik formu yüklemeniz gereklidir');
      }

      if (!formData.diplomaDocument) {
        throw new Error('Mezuniyet belgesi yüklemeniz gereklidir');
      }

      // Get current user
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Kullanıcı oturumu bulunamadı');

      // Check for existing profile
      const { data: existingProfile } = await supabase
        .from('alumni')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .single();

      if (existingProfile) {
        console.log('Updating existing profile for reapplication...');
        
        // Determine new approval status
        let newApprovalStatus = existingProfile.admin_approval_status;
        if (existingProfile.admin_approval_status === 'rejected') {
          newApprovalStatus = 'pending';
        }

        // Direct UPDATE without CASE statements
        const { data: updatedProfile, error: updateError } = await supabase
          .from('alumni')
          .update({
            first_name: formData.firstName,
            last_name: formData.lastName,
            phone_number: formData.phoneNumber,
            birth_date: formData.birthDate,
            nationality: formData.nationality,
            tc_no: formData.tcNo,
            current_job: {
              company: formData.company,
              title: formData.jobTitle
            },
            education_level: formData.educationLevel,
            department: formData.department,
            graduation_year: parseInt(formData.graduationYear),
                            reference_member_ids: JSON.stringify(formData.referenceMemberIDs),
            admin_approval_status: newApprovalStatus,
            onboarding_status: 'completed',
            onboarding_completed_at: new Date().toISOString(),
            kvkk_accepted: formData.kvkkAccepted,
            terms_conditions_accepted: formData.termsConditionsAccepted,
            privacy_policy_accepted: formData.privacyPolicyAccepted,
            rejection_reason: null, // Clear rejection reason
            updated_at: new Date().toISOString()
          })
          .eq('id', existingProfile.id)
          .select()
          .single();

        if (updateError) {
          console.error('Alumni profile update error:', updateError);
          throw new Error(`Profil güncellenemedi: ${updateError.message}`);
        }

        console.log('Profile updated successfully:', updatedProfile);
        
        // Mevcut profil güncellendikten sonra belgeleri yükle
        try {
          const uploadedDocs = await uploadDocuments(updatedProfile.id, user.id, updatedProfile.member_id);
          console.log('📎 Belgeler yüklendi:', uploadedDocs);
          alert(`Yeniden başvurunuz başarıyla güncellendi! ${uploadedDocs.length} belge yüklendi. Başvurunuz yöneticiler tarafından değerlendirilecektir.`);
        } catch (uploadError) {
          console.error('Belge yükleme hatası:', uploadError);
          alert('Profil güncellendi ancak belgeler yüklenirken hata oluştu. Lütfen belgelerinizi yeniden yükleyin.');
        }
        
        navigate('/pending-approval');
        
      } else {
        console.log('Creating new profile using safe database function...');
        
        // Use the safe database function to create profile
        const profileData = {
          first_name: formData.firstName,
          last_name: formData.lastName,
          phone_number: formData.phoneNumber,
          birth_date: formData.birthDate,
          nationality: formData.nationality,
          tc_no: formData.tcNo,
          current_job: {
            company: formData.company,
            title: formData.jobTitle
          },
          education_level: formData.educationLevel,
          department: formData.department,
          graduation_year: parseInt(formData.graduationYear),
          reference_member_ids: JSON.stringify(formData.referenceMemberIDs),
          kvkk_accepted: formData.kvkkAccepted,
          terms_conditions_accepted: formData.termsConditionsAccepted,
          privacy_policy_accepted: formData.privacyPolicyAccepted
        };

        const { data: functionResult, error: functionError } = await supabase
          .rpc('safe_create_alumni_profile', {
            p_user_id: user.id,
            p_profile_data: profileData
          });

        if (functionError) {
          console.error('Safe profile creation error:', functionError);
          throw new Error(`Profil oluşturulamadı: ${functionError.message}`);
        }

        // Get the created profile
        const { data: newProfile, error: profileError } = await supabase
          .from('alumni')
          .select('*')
          .eq('id', functionResult.alumni_id)
          .single();

        if (profileError || !newProfile) {
          console.error('Error fetching created profile:', profileError);
          throw new Error('Profil oluşturuldu ancak bilgiler alınamadı');
        }

        console.log('Profile created successfully:', newProfile);
        
        // Yeni profil oluşturulduktan sonra belgeleri yükle
        try {
          const uploadedDocs = await uploadDocuments(newProfile.id, user.id, newProfile.member_id);
          console.log('📎 Belgeler yüklendi:', uploadedDocs);
          alert(`Üyelik başvurunuz başarıyla tamamlandı! ${uploadedDocs.length} belge yüklendi. Başvurunuz yöneticiler tarafından değerlendirilecektir.`);
        } catch (uploadError) {
          console.error('Belge yükleme hatası:', uploadError);
          alert('Profil oluşturuldu ancak belgeler yüklenirken hata oluştu. Lütfen belgelerinizi yeniden yükleyin.');
        }
        
        navigate('/pending-approval');
      }

    } catch (error: any) {
      console.error('Onboarding submission error:', error);
      setError(error.message || 'Bir hata oluştu');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto p-6">
      <div className="bg-white shadow-lg rounded-lg p-8">
        <h2 className="text-2xl font-bold text-center mb-6">Üyelik Başvuru Formu</h2>

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-md p-4 mb-4">
            <p className="text-red-800">{error}</p>
          </div>
        )}
        
        {success && (
          <div className="bg-green-50 border border-green-200 rounded-md p-4 mb-4">
            <p className="text-green-800">{success}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Kişisel Bilgiler */}
          <div>
            <h3 className="text-lg font-semibold mb-4">Kişisel Bilgiler</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">Ad *</label>
                <input
                  type="text"
                  name="firstName"
                  value={formData.firstName}
                  onChange={handleChange}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Soyad *</label>
                <input
                  type="text"
                  name="lastName"
                  value={formData.lastName}
                  onChange={handleChange}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Telefon *</label>
                <input
                  type="tel"
                  name="phoneNumber"
                  value={formData.phoneNumber}
                  onChange={handleChange}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Doğum Tarihi *</label>
                <input
                  type="date"
                  name="birthDate"
                  value={formData.birthDate}
                  onChange={handleChange}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">TC Kimlik No *</label>
                <input
                  type="text"
                  name="tcNo"
                  value={formData.tcNo}
                  onChange={handleChange}
                  required
                  maxLength={11}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Uyruk *</label>
                <input
                  type="text"
                  name="nationality"
                  value={formData.nationality}
                  onChange={handleChange}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
          </div>

          {/* Eğitim Bilgileri */}
          <div>
            <h3 className="text-lg font-semibold mb-4">Eğitim Bilgileri</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">Eğitim Seviyesi *</label>
                <select
                  name="educationLevel"
                  value={formData.educationLevel}
                  onChange={handleChange}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="bachelor">Lisans</option>
                  <option value="master">Yüksek Lisans</option>
                  <option value="phd">Doktora</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Bölüm *</label>
                <input
                  type="text"
                  name="department"
                  value={formData.department}
                  onChange={handleChange}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Mezuniyet Yılı *</label>
                <input
                  type="number"
                  name="graduationYear"
                  value={formData.graduationYear}
                  onChange={handleChange}
                  required
                  min="1950"
                  max={new Date().getFullYear()}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
          </div>

          {/* İş Bilgileri */}
          <div>
            <h3 className="text-lg font-semibold mb-4">İş Bilgileri</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">Şirket *</label>
                <input
                  type="text"
                  name="company"
                  value={formData.company}
                  onChange={handleChange}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">İş Unvanı *</label>
                <input
                  type="text"
                  name="jobTitle"
                  value={formData.jobTitle}
                  onChange={handleChange}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
          </div>

          {/* Referans */}
          <div>
            <h3 className="text-lg font-semibold mb-4">Referanslar</h3>
            <div className="space-y-3">
              <label className="block text-sm font-medium mb-1">Referans Üye ID'leri * (En az 1, en fazla 3)</label>
              
              {formData.referenceMemberIDs.map((refId, index) => (
                <div key={index} className="flex gap-2">
                  <input
                    type="text"
                    value={refId}
                    onChange={(e) => {
                      const newRefs = [...formData.referenceMemberIDs];
                      newRefs[index] = e.target.value;
                      setFormData(prev => ({ ...prev, referenceMemberIDs: newRefs }));
                    }}
                    placeholder={`Referans ${index + 1} - Örn: BM24001`}
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  {formData.referenceMemberIDs.length > 1 && (
                    <button
                      type="button"
                      onClick={() => {
                        const newRefs = formData.referenceMemberIDs.filter((_, i) => i !== index);
                        setFormData(prev => ({ ...prev, referenceMemberIDs: newRefs }));
                      }}
                      className="px-3 py-2 bg-red-500 text-white rounded-md hover:bg-red-600"
                    >
                      ✕
                    </button>
                  )}
                </div>
              ))}
              
              {formData.referenceMemberIDs.length < 3 && (
                <button
                  type="button"
                  onClick={() => {
                    setFormData(prev => ({ 
                      ...prev, 
                      referenceMemberIDs: [...prev.referenceMemberIDs, ''] 
                    }));
                  }}
                  className="w-full px-3 py-2 border-2 border-dashed border-gray-300 rounded-md text-gray-500 hover:border-blue-500 hover:text-blue-500"
                >
                  + Yeni Referans Ekle
                </button>
              )}
              
              <p className="text-sm text-gray-500">
                Dernek üyesi olan mezunların üye numaralarını giriniz. En az 1, en fazla 3 referans girebilirsiniz.
              </p>
            </div>
          </div>

          {/* Gerekli Belgeler */}
          <div>
            <h3 className="text-lg font-semibold mb-4">Gerekli Belgeler</h3>
            <div className="space-y-6">
              {/* Üyelik Formu */}
              <div className="border rounded-lg p-4 bg-blue-50">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-md font-medium text-blue-900">1. Bilgi Mezun Üyelik Formu *</h4>
                  <button
                    type="button"
                    onClick={downloadMembershipForm}
                    className="text-blue-600 hover:text-blue-800 text-sm font-medium underline"
                  >
                    📄 Formu İndir
                  </button>
                </div>
                <p className="text-sm text-blue-700 mb-3">
                  Önce üyelik formunu indirin, doldurun ve imzalayıp yükleyin.
                </p>
                <div>
                  <label className="block text-sm font-medium mb-2">Doldurulmuş Üyelik Formu (PDF) *</label>
                  <input
                    type="file"
                    accept=".pdf"
                    onChange={(e) => handleFileChange(e, 'membershipForm')}
                    required
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                  />
                  {formData.membershipForm && (
                    <p className="text-sm text-green-600 mt-1">✓ {formData.membershipForm.name}</p>
                  )}
                </div>
              </div>

              {/* Mezuniyet Belgesi */}
              <div className="border rounded-lg p-4 bg-green-50">
                <h4 className="text-md font-medium text-green-900 mb-3">2. Mezuniyet Belgesi *</h4>
                <p className="text-sm text-green-700 mb-3">
                  İstanbul Bilgi Üniversitesi'nden aldığınız mezuniyet belgenizi yükleyin.
                </p>
                <div>
                  <label className="block text-sm font-medium mb-2">Mezuniyet Belgesi (PDF) *</label>
                  <input
                    type="file"
                    accept=".pdf"
                    onChange={(e) => handleFileChange(e, 'diplomaDocument')}
                    required
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-green-50 file:text-green-700 hover:file:bg-green-100"
                  />
                  {formData.diplomaDocument && (
                    <p className="text-sm text-green-600 mt-1">✓ {formData.diplomaDocument.name}</p>
                  )}
                </div>
              </div>

              <div className="bg-yellow-50 border border-yellow-200 rounded-md p-3">
                <p className="text-sm text-yellow-800">
                  <strong>Not:</strong> Yalnızca PDF formatında belgeler kabul edilmektedir. 
                  Maksimum dosya boyutu 10MB'dır.
                </p>
              </div>
            </div>
          </div>

          {/* Yasal Onaylar */}
          <div>
            <h3 className="text-lg font-semibold mb-4">Yasal Onaylar</h3>
            <div className="space-y-3">
              <label className="flex items-center">
                <input
                  type="checkbox"
                  name="kvkkAccepted"
                  checked={formData.kvkkAccepted}
                  onChange={handleChange}
                  required
                  className="mr-2"
                />
                <span className="text-sm">KVKK metnini okudum ve kabul ediyorum *</span>
              </label>
              <label className="flex items-center">
                <input
                  type="checkbox"
                  name="termsConditionsAccepted"
                  checked={formData.termsConditionsAccepted}
                  onChange={handleChange}
                  required
                  className="mr-2"
                />
                <span className="text-sm">Kullanım şartlarını okudum ve kabul ediyorum *</span>
              </label>
              <label className="flex items-center">
                <input
                  type="checkbox"
                  name="privacyPolicyAccepted"
                  checked={formData.privacyPolicyAccepted}
                  onChange={handleChange}
                  required
                  className="mr-2"
                />
                <span className="text-sm">Gizlilik politikasını okudum ve kabul ediyorum *</span>
              </label>
            </div>
          </div>

          <div className="flex flex-col items-center pt-6">
            <button
              type="submit"
              disabled={loading || !formData.membershipForm || !formData.diplomaDocument}
              className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white font-medium py-3 px-8 rounded-md transition-colors"
            >
              {loading ? 'Gönderiliyor...' : 'Başvuruyu Gönder'}
            </button>
            {(!formData.membershipForm || !formData.diplomaDocument) && (
              <p className="text-sm text-red-600 mt-2 text-center">
                Başvuruyu göndermek için tüm belgeleri yüklemeniz gerekiyor.
              </p>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};

export default QuickOnboardingForm; 