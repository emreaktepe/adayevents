// Profile completion steps available after admin approval
// These are optional features to enhance user profiles
const profileCompletionSteps = [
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
    description: 'İlgi alanlarınızı, hobilerınızı ve gönüllü çalışmalarınızı paylaşın',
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
    step_name: 'Mezun Katkıları',
    step_order: 9,
    is_required: false,
    description: 'Derneğe katkılarınızı ve mezun ağı aktivitelerinizi belirtin',
    category: 'contribution',
    icon: 'Users',
    fields: ['mentorship_offered', 'event_participation', 'donation_history', 'volunteer_roles'],
    estimated_time: 10,
    completion_points: 15
  }
];

// Minimum required fields for onboarding (legal requirements)
const requiredOnboardingFields = [
  'first_name',
  'last_name', 
  'phone_number',
  'birth_date',
  'nationality',
  'tc_no',
  'company',
  'job_title',
  'education_level',
  'department',
  'graduation_year',
  'diploma_document',
  'membership_form_document',
  'reference_member_id',
  'kvkk_accepted',
  'terms_conditions_accepted',
  'privacy_policy_accepted'
];

module.exports = {
  profileCompletionSteps,
  requiredOnboardingFields
}; 