import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { 
  CheckCircle, 
  Clock, 
  Star, 
  GraduationCap, 
  Briefcase, 
  Camera, 
  Globe, 
  Heart, 
  Trophy, 
  Shield, 
  Users,
  ChevronRight,
  Award,
  TrendingUp,
  Save,
  X
} from 'lucide-react';

interface ProfileStep {
  id: string;
  step_name: string;
  step_order: number;
  is_required: boolean;
  description: string;
  category: string;
  icon: string;
  fields: string[];
  estimated_time: number;
  completion_points: number;
}

interface CompletionStats {
  overall_completion: number;
  optional_steps: {
    total: number;
    completed: number;
    percentage: number;
  };
  points: {
    total: number;
    earned: number;
    percentage: number;
  };
  recently_completed: any[];
}

const ProfileCompletion: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [availableSteps, setAvailableSteps] = useState<ProfileStep[]>([]);
  const [completionStats, setCompletionStats] = useState<CompletionStats | null>(null);
  const [completedSteps, setCompletedSteps] = useState<string[]>([]);
  const [expandedStep, setExpandedStep] = useState<string | null>(null);
  const [activeStepForm, setActiveStepForm] = useState<string | null>(null);
  const [stepFormData, setStepFormData] = useState<any>({});
  const [isSaving, setIsSaving] = useState(false);
  const [completedStepData, setCompletedStepData] = useState<any>({});

  useEffect(() => {
    loadProfileCompletion();
    // Load completed step data from localStorage
    const savedData = localStorage.getItem('completedStepData');
    if (savedData) {
      try {
        const parsedData = JSON.parse(savedData);
        setCompletedStepData(parsedData);
        // Set completed steps based on saved data
        setCompletedSteps(Object.keys(parsedData));
      } catch (error) {
        console.error('Error loading saved step data:', error);
      }
    }
  }, []);

  const loadProfileCompletion = async () => {
    try {
      setLoading(true);
      setError(null);

      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) {
        throw new Error('Authentication required');
      }

      // Try to load from backend first
      try {
        // Load available steps
        const stepsResponse = await fetch('http://localhost:5000/api/onboarding/completion/steps', {
          headers: {
            'Authorization': `Bearer ${session.access_token}`,
            'Content-Type': 'application/json'
          }
        });

        if (stepsResponse.ok) {
          const stepsData = await stepsResponse.json();
          console.log('Available steps from backend:', stepsData);

          // Load completion stats
          const statsResponse = await fetch('http://localhost:5000/api/onboarding/completion/stats', {
            headers: {
              'Authorization': `Bearer ${session.access_token}`,
              'Content-Type': 'application/json'
            }
          });

          if (statsResponse.ok) {
            const statsData = await statsResponse.json();
            console.log('Completion stats from backend:', statsData);
            setCompletionStats(statsData.data);
            
            // Extract completed step names
            const completed = statsData.data.recently_completed.map((step: any) => step.step_name);
            setCompletedSteps(completed);
          }

          // Set steps from backend
          if (stepsData.data && stepsData.data.length > 0) {
            setAvailableSteps(stepsData.data);
            return; // Success - exit early
          }
        }
      } catch (backendError) {
        console.log('Backend not available, using fallback data');
      }

      // Fallback: Use default steps and mock stats
      console.log('Using fallback data for profile completion');
      setAvailableSteps(getDefaultSteps());
      
      // Load completion percentage from localStorage if available
      const savedCompletionPercentage = localStorage.getItem('profileCompletionPercentage');
      const savedCompletedSteps = localStorage.getItem('completedStepData');
      let completedCount = 0;
      
      if (savedCompletedSteps) {
        try {
          const parsedStepData = JSON.parse(savedCompletedSteps);
          completedCount = Object.keys(parsedStepData).length;
        } catch (error) {
          console.error('Error parsing saved step data:', error);
        }
      }
      
      const fallbackCompletion = savedCompletionPercentage 
        ? parseInt(savedCompletionPercentage) 
        : Math.min(100, 30 + Math.round((completedCount / 9) * 70));
      
      setCompletionStats({
        overall_completion: fallbackCompletion,
        optional_steps: {
          total: 9,
          completed: completedCount,
          percentage: Math.round((completedCount / 9) * 100)
        },
        points: {
          total: 108, // Updated total points (15+20+10+10+8+12+18+10+15)
          earned: completedCount * 12, // Average points per step
          percentage: Math.round((completedCount * 12 / 108) * 100)
        },
        recently_completed: []
      });

    } catch (error: any) {
      console.error('Profile completion loading error:', error);
      
      // Always provide fallback data, but show warning
      setAvailableSteps(getDefaultSteps());
      
      // Load completion percentage from localStorage if available
      const savedCompletionPercentage = localStorage.getItem('profileCompletionPercentage');
      const savedCompletedSteps = localStorage.getItem('completedStepData');
      let completedCount = 0;
      
      if (savedCompletedSteps) {
        try {
          const parsedStepData = JSON.parse(savedCompletedSteps);
          completedCount = Object.keys(parsedStepData).length;
        } catch (error) {
          console.error('Error parsing saved step data:', error);
        }
      }
      
      const fallbackCompletion = savedCompletionPercentage 
        ? parseInt(savedCompletionPercentage) 
        : Math.min(100, 30 + Math.round((completedCount / 9) * 70));
      
      setCompletionStats({
        overall_completion: fallbackCompletion,
        optional_steps: {
          total: 9,
          completed: completedCount,
          percentage: Math.round((completedCount / 9) * 100)
        },
        points: {
          total: 108, // Updated total points (15+20+10+10+8+12+18+10+15)
          earned: completedCount * 12, // Average points per step
          percentage: Math.round((completedCount * 12 / 108) * 100)
        },
        recently_completed: []
      });
      
      // Set a gentle warning message instead of error
      if (error.message.includes('Failed to fetch') || error.message.includes('NetworkError')) {
        console.warn('Backend offline - using demo data');
      }
      
    } finally {
      setLoading(false);
    }
  };

  const getDefaultSteps = (): ProfileStep[] => [
    {
      id: 'detailed-education',
      step_name: 'Detaylı Eğitim Bilgileri',
      step_order: 1,
      is_required: false,
      description: 'Temel mezuniyet bilgilerinizin ötesinde detaylı eğitim geçmişinizi ekleyin',
      category: 'education',
      icon: 'GraduationCap',
      fields: ['additional_degrees', 'certifications', 'courses', 'academic_achievements'],
      estimated_time: 10,
      completion_points: 15
    },
    {
      id: 'work-experience',
      step_name: 'İş Deneyimi',
      step_order: 2,
      is_required: false,
      description: 'Tam iş geçmişinizi ve deneyimlerinizi detaylı olarak ekleyin',
      category: 'experience',
      icon: 'Briefcase',
      fields: ['job_history', 'achievements', 'responsibilities', 'career_highlights'],
      estimated_time: 15,
      completion_points: 20
    },
    {
      id: 'skills-expertise',
      step_name: 'Beceriler ve Uzmanlık',
      step_order: 3,
      is_required: false,
      description: 'Profesyonel becerilerinizi ve uzmanlık alanlarınızı listeleyin',
      category: 'skills',
      icon: 'Star',
      fields: ['technical_skills', 'soft_skills', 'languages', 'expertise_areas'],
      estimated_time: 8,
      completion_points: 10
    },
    {
      id: 'profile-media',
      step_name: 'Profil Medyası',
      step_order: 4,
      is_required: false,
      description: 'Profil fotoğrafınızı yükleyin ve görsel profilinizi zenginleştirin',
      category: 'profile',
      icon: 'Camera',
      fields: ['profile_photo', 'cover_image', 'portfolio_images'],
      estimated_time: 5,
      completion_points: 10
    },
    {
      id: 'social-professional',
      step_name: 'Sosyal ve Profesyonel Ağlar',
      step_order: 5,
      is_required: false,
      description: 'Sosyal medya profillerinizi ve profesyonel linklerinizi ekleyin',
      category: 'social',
      icon: 'Globe',
      fields: ['linkedin_url', 'twitter_url', 'github_url', 'personal_website', 'portfolio_url'],
      estimated_time: 7,
      completion_points: 8
    },
    {
      id: 'interests-activities',
      step_name: 'İlgi Alanları ve Aktiviteler',
      step_order: 6,
      is_required: false,
      description: 'İlgi alanlarınızı, hobilerinizi ve gönüllü çalışmalarınızı paylaşın',
      category: 'personal',
      icon: 'Heart',
      fields: ['interests', 'hobbies', 'volunteer_work', 'community_involvement'],
      estimated_time: 10,
      completion_points: 12
    },
    {
      id: 'achievements-recognition',
      step_name: 'Başarılar ve Tanınırlık',
      step_order: 7,
      is_required: false,
      description: 'Profesyonel başarılarınızı, ödüllerinizi ve tanınırlığınızı ekleyin',
      category: 'achievements',
      icon: 'Trophy',
      fields: ['awards', 'publications', 'patents', 'media_mentions', 'speaking_engagements'],
      estimated_time: 12,
      completion_points: 18
    },
    {
      id: 'network-preferences',
      step_name: 'Ağ ve Gizlilik Tercihleri',
      step_order: 8,
      is_required: false,
      description: 'Profil görünürlüğünüzü ve gizlilik ayarlarınızı yapılandırın',
      category: 'privacy',
      icon: 'Shield',
      fields: ['profile_visibility', 'contact_permissions', 'data_sharing', 'mentorship_availability'],
      estimated_time: 8,
      completion_points: 10
    },
    {
      id: 'alumni-contribution',
      step_name: 'Katkılar ve Bağlılık',
      step_order: 9,
      is_required: false,
      description: 'Derneğe katkılarınızı, gönüllülük faaliyetlerinizi ve mezun ağı aktivitelerinizi belirtin',
      category: 'contribution',
      icon: 'Users',
      fields: ['mentorship_offered', 'event_participation', 'volunteer_activities', 'donation_history', 'community_contributions', 'alumni_network_engagement'],
      estimated_time: 10,
      completion_points: 15
    }
  ];

  const getStepIcon = (iconName: string) => {
    const iconMap: { [key: string]: any } = {
      'GraduationCap': GraduationCap,
      'Briefcase': Briefcase,
      'Star': Star,
      'Camera': Camera,
      'Globe': Globe,
      'Heart': Heart,
      'Trophy': Trophy,
      'Shield': Shield,
      'Users': Users
    };
    
    const IconComponent = iconMap[iconName] || Star;
    return <IconComponent className="w-5 h-5" />;
  };

  const getCategoryColor = (category: string) => {
    const colorMap: { [key: string]: string } = {
      'education': 'bg-blue-100 text-blue-800',
      'experience': 'bg-green-100 text-green-800',
      'skills': 'bg-purple-100 text-purple-800',
      'profile': 'bg-pink-100 text-pink-800',
      'social': 'bg-indigo-100 text-indigo-800',
      'personal': 'bg-yellow-100 text-yellow-800',
      'achievements': 'bg-orange-100 text-orange-800',
      'privacy': 'bg-gray-100 text-gray-800',
      'contribution': 'bg-red-100 text-red-800'
    };
    
    return colorMap[category] || 'bg-gray-100 text-gray-800';
  };

  const handleStartStep = (stepId: string) => {
    // Initialize form data for this step
    const step = availableSteps.find(s => s.id === stepId);
    if (step) {
      setActiveStepForm(stepId);
      setStepFormData({});
      setExpandedStep(null); // Close expanded view
    }
  };

  const handleEditCompletedStep = (stepId: string) => {
    // Initialize form data with existing completed data
    const step = availableSteps.find(s => s.id === stepId);
    if (step) {
      setActiveStepForm(stepId);
      // Load existing data if available
      const existingData = completedStepData[step.step_name] || {};
      setStepFormData(existingData);
      setExpandedStep(null); // Close expanded view
    }
  };

  const handleCancelStep = () => {
    setActiveStepForm(null);
    setStepFormData({});
  };

  const handleFormInputChange = (field: string, value: string) => {
    setStepFormData((prev: any) => ({
      ...prev,
      [field]: value
    }));
  };

  const validateStepForm = (step: ProfileStep): boolean => {
    // Check if at least half of the fields are filled
    const filledFields = step.fields.filter(field => 
      stepFormData[field] && stepFormData[field].trim() !== ''
    );
    return filledFields.length >= Math.ceil(step.fields.length / 2);
  };

  const handleCompleteStep = async (stepId: string) => {
    try {
      setIsSaving(true);
      
      const step = availableSteps.find(s => s.id === stepId);
      if (!step) return;

      // Validate form data
      if (!validateStepForm(step)) {
        alert(`Lütfen en az ${Math.ceil(step.fields.length / 2)} alanı doldurun.`);
        return;
      }

      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) {
        throw new Error('Authentication required');
      }

      // Try backend first
      try {
        const response = await fetch(`http://localhost:5000/api/onboarding/completion/step/${stepId}`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${session.access_token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ data: stepFormData })
        });

        if (response.ok) {
          const result = await response.json();
          console.log('Step completed via backend:', result);
          
          // Close form and refresh data
          setActiveStepForm(null);
          setStepFormData({});
          await loadProfileCompletion();
          return;
        }
      } catch (backendError) {
        console.log('Backend not available, using local completion');
      }

      // Fallback: Mark step as completed locally
      if (step) {
        // Add to completed steps (only if not already completed)
        if (!completedSteps.includes(step.step_name)) {
          setCompletedSteps(prev => [...prev, step.step_name]);
        }
        
        // Store the completed step data
        setCompletedStepData((prev: any) => {
          const newData = {
            ...prev,
            [step.step_name]: stepFormData
          };
          // Save to localStorage
          localStorage.setItem('completedStepData', JSON.stringify(newData));
          return newData;
        });
        
        // Update stats
        const newCompletedCount = completedSteps.includes(step.step_name) 
          ? completedSteps.length 
          : completedSteps.length + 1;
        const optionalPercentage = Math.round((newCompletedCount / availableSteps.length) * 100);
        const earnedPoints = completedSteps.includes(step.step_name)
          ? (completionStats?.points.earned || 0)
          : (completionStats?.points.earned || 0) + step.completion_points;
        
        // Calculate overall profile completion (30% base + up to 70% from optional steps)
        const overallCompletion = Math.min(100, 30 + Math.round((optionalPercentage * 70) / 100));
        
        setCompletionStats(prev => prev ? {
          ...prev,
          overall_completion: overallCompletion,
          optional_steps: {
            ...prev.optional_steps,
            completed: newCompletedCount,
            percentage: optionalPercentage
          },
          points: {
            ...prev.points,
            earned: earnedPoints,
            percentage: Math.round((earnedPoints / prev.points.total) * 100)
          },
          recently_completed: [
            {
              step_name: step.step_name,
              completed_at: new Date().toISOString()
            },
            ...prev.recently_completed
          ]
        } : null);

        // Update alumni profile completion percentage in backend
        await updateAlumniProfileCompletion(overallCompletion);
        
        // Close form
        setActiveStepForm(null);
        setStepFormData({});
        
        console.log(`Step "${step.step_name}" completed locally`);
      }
      
    } catch (error: any) {
      console.error('Error completing step:', error);
      alert('Adım tamamlanırken bir hata oluştu. Lütfen tekrar deneyin.');
    } finally {
      setIsSaving(false);
    }
  };

  const isStepCompleted = (stepName: string) => {
    return completedSteps.includes(stepName);
  };

  const updateAlumniProfileCompletion = async (completionPercentage: number) => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) return;

      // Try to update via backend first
      try {
        const response = await fetch('http://localhost:5000/api/onboarding/profile', {
          method: 'PUT',
          headers: {
            'Authorization': `Bearer ${session.access_token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ 
            profile_completion_percentage: completionPercentage 
          })
        });

        if (response.ok) {
          console.log('Profile completion percentage updated via backend:', completionPercentage);
          return;
        }
      } catch (backendError) {
        console.log('Backend not available for profile update');
      }

      // Fallback: Update directly via Supabase
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { error } = await supabase
        .from('alumni')
        .update({ 
          profile_completion_percentage: completionPercentage,
          updated_at: new Date().toISOString()
        })
        .eq('user_id', user.id);

      if (error) {
        console.error('Error updating profile completion:', error);
      } else {
        console.log('Profile completion percentage updated via Supabase:', completionPercentage);
        
        // Save to localStorage as well
        localStorage.setItem('profileCompletionPercentage', completionPercentage.toString());
        
        // Dispatch custom event to notify other components
        console.log('Dispatching profileCompletionUpdated event with percentage:', completionPercentage);
        window.dispatchEvent(new CustomEvent('profileCompletionUpdated', { 
          detail: { completionPercentage } 
        }));
      }

    } catch (error) {
      console.error('Error in updateAlumniProfileCompletion:', error);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-12">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Profil tamamlama seçenekleri yükleniyor...</p>
        </div>
      </div>
    );
  }

  // Remove error state since we now have fallback data for all cases

  return (
    <div className="space-y-6">
      {/* Completion Overview */}
      {completionStats && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div className="bg-gradient-to-r from-blue-500 to-blue-600 rounded-lg p-4 text-white">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-blue-100 text-sm">Genel Tamamlama</p>
                <p className="text-2xl font-bold">{completionStats.overall_completion}%</p>
              </div>
              <TrendingUp className="w-6 h-6 text-blue-200" />
            </div>
          </div>
          
          <div className="bg-gradient-to-r from-green-500 to-green-600 rounded-lg p-4 text-white">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-green-100 text-sm">Tamamlanan Adımlar</p>
                <p className="text-2xl font-bold">{completionStats.optional_steps.completed}/{completionStats.optional_steps.total}</p>
              </div>
              <CheckCircle className="w-6 h-6 text-green-200" />
            </div>
          </div>
          
          <div className="bg-gradient-to-r from-purple-500 to-purple-600 rounded-lg p-4 text-white">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-purple-100 text-sm">Kazanılan Puan</p>
                <p className="text-2xl font-bold">{completionStats.points.earned}/{completionStats.points.total}</p>
              </div>
              <Award className="w-6 h-6 text-purple-200" />
            </div>
          </div>
        </div>
      )}

      {/* Profile Completion Steps */}
      <div className="space-y-4">
        <h4 className="text-lg font-semibold text-gray-900 mb-4">Profil Geliştirme Adımları</h4>
        
        {availableSteps.map((step) => {
          const completed = isStepCompleted(step.step_name);
          const expanded = expandedStep === step.id;
          
          return (
            <div
              key={step.id}
              className={`border rounded-lg transition-all duration-200 ${
                completed ? 'border-green-200 bg-green-50' : 'border-gray-200 bg-white hover:border-gray-300'
              }`}
            >
              <div className="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                      completed 
                        ? 'bg-green-500 text-white' 
                        : 'bg-gray-100 text-gray-600'
                    }`}>
                      {completed ? <CheckCircle className="w-5 h-5" /> : getStepIcon(step.icon)}
                    </div>
                    
                    <div className="flex-1">
                      <div className="flex items-center gap-3">
                        <h5 className="font-medium text-gray-900">{step.step_name}</h5>
                        <span className={`px-2 py-1 text-xs font-medium rounded-full ${getCategoryColor(step.category)}`}>
                          {step.category}
                        </span>
                      </div>
                      <p className="text-sm text-gray-600 mt-1">{step.description}</p>
                      <div className="flex items-center gap-4 mt-2 text-xs text-gray-500">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          ~{step.estimated_time} dakika
                        </span>
                        <span className="flex items-center gap-1">
                          <Star className="w-3 h-3" />
                          {step.completion_points} puan
                        </span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    {completed ? (
                      activeStepForm === step.id ? (
                        <div className="flex items-center gap-2">
                          <button
                            onClick={handleCancelStep}
                            className="bg-gray-500 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-gray-600 transition-colors"
                            disabled={isSaving}
                          >
                            İptal
                          </button>
                          <button
                            onClick={() => handleCompleteStep(step.id)}
                            className="bg-green-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-green-700 transition-colors disabled:opacity-50"
                            disabled={isSaving}
                          >
                            {isSaving ? 'Güncelleniyor...' : 'Güncelle'}
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium text-green-600">Tamamlandı</span>
                          <button
                            onClick={() => handleEditCompletedStep(step.id)}
                            className="bg-blue-500 text-white px-3 py-1 rounded text-sm hover:bg-blue-600 transition-colors"
                          >
                            Düzenle
                          </button>
                        </div>
                      )
                    ) : activeStepForm === step.id ? (
                      <div className="flex items-center gap-2">
                        <button
                          onClick={handleCancelStep}
                          className="bg-gray-500 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-gray-600 transition-colors"
                          disabled={isSaving}
                        >
                          İptal
                        </button>
                        <button
                          onClick={() => handleCompleteStep(step.id)}
                          className="bg-green-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-green-700 transition-colors disabled:opacity-50"
                          disabled={isSaving}
                        >
                          {isSaving ? 'Kaydediliyor...' : 'Kaydet'}
                        </button>
                      </div>
                    ) : (
                      <>
                        <button
                          onClick={() => setExpandedStep(expanded ? null : step.id)}
                          className="text-gray-400 hover:text-gray-600 transition-colors"
                        >
                          <ChevronRight className={`w-5 h-5 transition-transform ${expanded ? 'rotate-90' : ''}`} />
                        </button>
                        <button
                          onClick={() => handleStartStep(step.id)}
                          className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
                        >
                          Başla
                        </button>
                      </>
                    )}
                  </div>
                </div>
                
                {expanded && !completed && activeStepForm !== step.id && (
                  <div className="mt-4 pt-4 border-t border-gray-200">
                    <h6 className="font-medium text-gray-900 mb-2">Bu adımda tamamlanacak alanlar:</h6>
                    <div className="grid grid-cols-2 gap-2">
                      {step.fields.map((field, index) => (
                        <div key={index} className="text-sm text-gray-600 flex items-center gap-2">
                          <div className="w-1.5 h-1.5 bg-blue-500 rounded-full"></div>
                          {field.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {expanded && completed && activeStepForm !== step.id && (
                  <div className="mt-4 pt-4 border-t border-gray-200">
                    <h6 className="font-medium text-gray-900 mb-3">Kaydedilmiş Bilgiler:</h6>
                    {completedStepData[step.step_name] ? (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {step.fields.map((field, index) => {
                          const value = completedStepData[step.step_name][field];
                          if (value && value.trim() !== '') {
                            return (
                              <div key={index} className="bg-gray-50 p-3 rounded-lg">
                                <label className="text-sm font-medium text-gray-700 block mb-1">
                                  {field.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                                </label>
                                <p className="text-sm text-gray-900 break-words">
                                  {value.length > 100 ? `${value.substring(0, 100)}...` : value}
                                </p>
                              </div>
                            );
                          }
                          return null;
                        })}
                      </div>
                    ) : (
                      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                        <p className="text-sm text-yellow-700">
                          Bu adım tamamlanmış olarak işaretlenmiş ancak detaylı bilgi bulunmuyor. 
                          "Düzenle" butonuna tıklayarak bilgilerinizi ekleyebilirsiniz.
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {activeStepForm === step.id && (
                  <div className="mt-4 pt-4 border-t border-gray-200">
                    <h6 className="font-medium text-gray-900 mb-4">
                      {step.step_name} - {completed ? 'Bilgilerinizi Güncelleyiniz' : 'Bilgilerinizi Giriniz'}
                    </h6>
                    <p className="text-sm text-gray-600 mb-4">
                      {completed ? 
                        '* Mevcut bilgilerinizi güncelleyebilir veya yeni bilgiler ekleyebilirsiniz.' :
                        `* En az ${Math.ceil(step.fields.length / 2)} alanı doldurmanız gerekmektedir.`
                      }
                    </p>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {step.fields.map((field, index) => (
                        <div key={index}>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            {field.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                            {index < Math.ceil(step.fields.length / 2) && (
                              <span className="text-red-500 ml-1">*</span>
                            )}
                          </label>
                          {field.includes('description') || field.includes('bio') || field.includes('responsibilities') ? (
                            <textarea
                              value={stepFormData[field] || ''}
                              onChange={(e) => handleFormInputChange(field, e.target.value)}
                              placeholder={`${field.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())} girin...`}
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
                              rows={3}
                            />
                          ) : (
                            <input
                              type="text"
                              value={stepFormData[field] || ''}
                              onChange={(e) => handleFormInputChange(field, e.target.value)}
                              placeholder={`${field.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())} girin...`}
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
                            />
                          )}
                        </div>
                      ))}
                    </div>

                    <div className="mt-4 text-xs text-gray-500">
                      Dolduruldu: {step.fields.filter(field => stepFormData[field] && stepFormData[field].trim() !== '').length} / {step.fields.length} alan
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Recent Activity */}
      {completionStats?.recently_completed && completionStats.recently_completed.length > 0 && (
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h4 className="font-semibold text-gray-900 mb-4">Son Tamamlanan Adımlar</h4>
          <div className="space-y-3">
            {completionStats.recently_completed.map((step, index) => (
              <div key={index} className="flex items-center gap-3 text-sm">
                <CheckCircle className="w-4 h-4 text-green-500" />
                <span className="font-medium">{step.step_name}</span>
                <span className="text-gray-500">
                  {new Date(step.completed_at).toLocaleDateString('tr-TR')}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default ProfileCompletion; 