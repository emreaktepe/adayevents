import React, { useState, useEffect } from 'react';
import { X, User, Briefcase, GraduationCap, Calendar, MapPin, ExternalLink } from 'lucide-react';
import { supabase } from '../../lib/supabaseClient';

interface ReferenceDetail {
  member_id: string;
  first_name: string;
  last_name: string;
  department: string;
  graduation_year: number;
  current_job?: any;
  profile_photo?: string;
  membership_status: string;
  admin_approval_status: string;
  is_valid: boolean;
  linkedin_url?: string;
  bio?: string;
}

interface ReferenceModalProps {
  isOpen: boolean;
  onClose: () => void;
  referenceIds: string[];
  alumniName: string;
}

const ReferenceModal: React.FC<ReferenceModalProps> = ({ 
  isOpen, 
  onClose, 
  referenceIds, 
  alumniName 
}) => {
  const [references, setReferences] = useState<ReferenceDetail[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen && referenceIds.length > 0) {
      fetchReferenceDetails();
    }
  }, [isOpen, referenceIds]);

  const fetchReferenceDetails = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .rpc('get_reference_details', { ref_ids: JSON.stringify(referenceIds) });

      if (error) throw error;
      setReferences(data || []);
    } catch (error) {
      console.error('Error fetching reference details:', error);
      setReferences([]);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string, isValid: boolean) => {
    if (!isValid) return 'bg-red-100 text-red-800';
    switch (status) {
      case 'approved': return 'bg-green-100 text-green-800';
      case 'active': return 'bg-blue-100 text-blue-800';
      case 'regular': return 'bg-blue-100 text-blue-800';
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusText = (reference: ReferenceDetail) => {
    if (!reference.is_valid) return 'Geçersiz/Bulunamadı';
    if (reference.admin_approval_status === 'approved') return 'Onaylı Mezun';
    return reference.membership_status === 'active' ? 'Aktif Üye' : 'Üye';
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b">
          <div>
            <h2 className="text-xl font-semibold text-gray-900">
              {alumniName} - Referansları
            </h2>
            <p className="text-sm text-gray-600 mt-1">
              {referenceIds.length} referans bulundu
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 max-h-[calc(90vh-120px)] overflow-y-auto">
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
              <span className="ml-2 text-gray-600">Referans bilgileri yükleniyor...</span>
            </div>
          ) : references.length === 0 ? (
            <div className="text-center py-8">
              <User className="h-12 w-12 text-gray-400 mx-auto mb-3" />
              <p className="text-gray-500">Referans bilgisi bulunamadı</p>
            </div>
          ) : (
            <div className="grid gap-6">
              {references.map((reference, index) => (
                <div
                  key={reference.member_id}
                  className={`border rounded-lg p-6 ${
                    reference.is_valid 
                      ? 'border-green-200 bg-green-50' 
                      : 'border-red-200 bg-red-50'
                  }`}
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center space-x-4">
                      <div className="h-16 w-16 bg-gray-200 rounded-full flex items-center justify-center">
                        {reference.profile_photo ? (
                          <img
                            src={reference.profile_photo}
                            alt={`${reference.first_name} ${reference.last_name}`}
                            className="h-16 w-16 rounded-full object-cover"
                          />
                        ) : (
                          <User className="h-8 w-8 text-gray-400" />
                        )}
                      </div>
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900">
                          {reference.first_name} {reference.last_name}
                        </h3>
                        <p className="text-sm text-gray-600 font-mono">
                          ID: {reference.member_id}
                        </p>
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(reference.membership_status, reference.is_valid)}`}>
                          {getStatusText(reference)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {reference.is_valid && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                      <div className="flex items-center space-x-2 text-sm text-gray-600">
                        <GraduationCap className="h-4 w-4" />
                        <span>{reference.department}</span>
                      </div>
                      <div className="flex items-center space-x-2 text-sm text-gray-600">
                        <Calendar className="h-4 w-4" />
                        <span>Mezuniyet: {reference.graduation_year}</span>
                      </div>
                      {reference.current_job && (
                        <div className="flex items-center space-x-2 text-sm text-gray-600">
                          <Briefcase className="h-4 w-4" />
                          <span>
                            {reference.current_job.position || reference.current_job.title} 
                            {reference.current_job.company && ` @ ${reference.current_job.company}`}
                          </span>
                        </div>
                      )}
                      {reference.linkedin_url && (
                        <div className="flex items-center space-x-2">
                          <ExternalLink className="h-4 w-4 text-blue-600" />
                          <a
                            href={reference.linkedin_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-sm text-blue-600 hover:text-blue-800"
                          >
                            LinkedIn Profili
                          </a>
                        </div>
                      )}
                    </div>
                  )}

                  {reference.bio && reference.is_valid && (
                    <div className="mt-4 p-3 bg-white rounded border">
                      <p className="text-sm text-gray-700">{reference.bio}</p>
                    </div>
                  )}

                  {!reference.is_valid && (
                    <div className="mt-4 p-3 bg-red-100 rounded border border-red-200">
                      <p className="text-sm text-red-700">
                        ⚠️ Bu referans ID geçersiz veya mezun bulunamadı. 
                        Lütfen başvuruyu değerlendirirken bu durumu göz önünde bulundurun.
                      </p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex justify-end p-6 border-t bg-gray-50">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700 transition-colors"
          >
            Kapat
          </button>
        </div>
      </div>
    </div>
  );
};

export default ReferenceModal;
