import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import { supabase } from '../../lib/supabase';

const tabs = [
  'Genel Bakış',
  'Profili Düzenle',
  'Hesap Ayarları',
  'Gizlilik Ayarları',
  'Kaydedilenler',
  'Hareketler',
  'Eğitim Geçmişi',
  'Çalışma Hayatı',
  'Tercihler',
  'Katkı',
  'Diğer Bilgiler',
];

// Profil doluluk oranı hesaplama fonksiyonu
const REQUIRED_FIELDS = [
  'first_name',
  'last_name',
  'phone_number',
  'faculty',
  'department',
  'program',
  'graduation_year',
  'degree',
  'bio',
  'current_job.title',
];

function getProfileCompletion(profile: any): number {
  let filled = 0;
  REQUIRED_FIELDS.forEach(field => {
    if (field.includes('.')) {
      const [parent, child] = field.split('.');
      if (profile[parent] && profile[parent][child]) filled++;
    } else {
      if (profile[field]) filled++;
    }
  });
  return Math.round((filled / REQUIRED_FIELDS.length) * 100);
}

// Eğitim geçmişi bileşeni
function EducationSection({ alumniId }: { alumniId: string }) {
  const [educations, setEducations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [editEdu, setEditEdu] = useState<any | null>(null);

  useEffect(() => { fetchEducations(); }, [alumniId]);
  const fetchEducations = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('alumni_education')
      .select('*')
      .eq('alumni_id', alumniId)
      .order('graduation_year', { ascending: false });
    if (!error) setEducations(data || []);
    setLoading(false);
  };
  const handleSave = async (edu: any) => {
    if (edu.id) {
      await supabase.from('alumni_education').update(edu).eq('id', edu.id);
    } else {
      await supabase.from('alumni_education').insert([{ ...edu, alumni_id: alumniId }]);
    }
    setEditEdu(null);
    fetchEducations();
  };
  const handleDelete = async (id: string) => {
    await supabase.from('alumni_education').delete().eq('id', id);
    fetchEducations();
  };
  return (
    <div>
      <button className="mb-4 px-4 py-2 bg-blue-600 text-white rounded" onClick={() => setEditEdu({})}>Yeni Eğitim Bilgisi Ekle</button>
      {editEdu && (
        <EducationForm initial={editEdu} onSave={handleSave} onCancel={() => setEditEdu(null)} />
      )}
      <div className="grid gap-4">
        {loading ? <div>Yükleniyor...</div> : educations.map(edu => (
          <div key={edu.id} className="bg-white rounded shadow p-4 flex flex-col md:flex-row md:items-center md:justify-between">
            <div>
              <div className="font-bold">{edu.program} <span className="text-xs text-gray-500">{edu.university}</span></div>
              <div className="text-xs text-gray-500">{edu.faculty} - {edu.department}</div>
              <div className="text-xs text-gray-500">{edu.degree} | {edu.start_year} - {edu.graduation_year}</div>
              <div className="text-xs text-gray-400">{edu.location}</div>
              <div className="text-sm mt-1">{edu.description}</div>
            </div>
            <div className="flex gap-2 mt-2 md:mt-0">
              <button className="px-3 py-1 bg-yellow-400 rounded" onClick={() => setEditEdu(edu)}>Düzenle</button>
              <button className="px-3 py-1 bg-red-500 text-white rounded" onClick={() => handleDelete(edu.id)}>Kaldır</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
function EducationForm({ initial, onSave, onCancel }: { initial: any, onSave: (edu: any) => void, onCancel: () => void }) {
  const [form, setForm] = useState<any>(initial);
  const handleChange = (e: any) => { setForm({ ...form, [e.target.name]: e.target.value }); };
  return (
    <form className="bg-gray-50 p-4 rounded mb-4" onSubmit={e => { e.preventDefault(); onSave(form); }}>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
        <input name="program" placeholder="Program" value={form.program || ''} onChange={handleChange} className="border rounded px-2 py-1" />
        <input name="university" placeholder="Üniversite" value={form.university || ''} onChange={handleChange} className="border rounded px-2 py-1" />
        <input name="faculty" placeholder="Fakülte" value={form.faculty || ''} onChange={handleChange} className="border rounded px-2 py-1" />
        <input name="department" placeholder="Bölüm" value={form.department || ''} onChange={handleChange} className="border rounded px-2 py-1" />
        <input name="degree" placeholder="Derece" value={form.degree || ''} onChange={handleChange} className="border rounded px-2 py-1" />
        <input name="start_year" placeholder="Başlangıç Yılı" value={form.start_year || ''} onChange={handleChange} className="border rounded px-2 py-1" />
        <input name="graduation_year" placeholder="Mezuniyet Yılı" value={form.graduation_year || ''} onChange={handleChange} className="border rounded px-2 py-1" />
        <input name="location" placeholder="Lokasyon" value={form.location || ''} onChange={handleChange} className="border rounded px-2 py-1" />
      </div>
      <textarea name="description" placeholder="Açıklama" value={form.description || ''} onChange={handleChange} className="border rounded px-2 py-1 w-full mt-2" />
      <div className="flex gap-2 mt-2">
        <button type="submit" className="px-4 py-1 bg-blue-600 text-white rounded">Kaydet</button>
        <button type="button" className="px-4 py-1 bg-gray-300 rounded" onClick={onCancel}>İptal</button>
      </div>
    </form>
  );
}

// İş geçmişi bileşeni
function JobSection({ alumniId }: { alumniId: string }) {
  const [jobs, setJobs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [editJob, setEditJob] = useState<any | null>(null);
  useEffect(() => { fetchJobs(); }, [alumniId]);
  const fetchJobs = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('alumni_jobs')
      .select('*')
      .eq('alumni_id', alumniId)
      .order('start_date', { ascending: false });
    if (!error) setJobs(data || []);
    setLoading(false);
  };
  const handleSave = async (job: any) => {
    if (job.id) {
      await supabase.from('alumni_jobs').update(job).eq('id', job.id);
    } else {
      await supabase.from('alumni_jobs').insert([{ ...job, alumni_id: alumniId }]);
    }
    setEditJob(null);
    fetchJobs();
  };
  const handleDelete = async (id: string) => {
    await supabase.from('alumni_jobs').delete().eq('id', id);
    fetchJobs();
  };
  return (
    <div>
      <button className="mb-4 px-4 py-2 bg-blue-600 text-white rounded" onClick={() => setEditJob({})}>Yeni İş Bilgisi Ekle</button>
      {editJob && (
        <JobForm initial={editJob} onSave={handleSave} onCancel={() => setEditJob(null)} />
      )}
      <div className="grid gap-4">
        {loading ? <div>Yükleniyor...</div> : jobs.map(job => (
          <div key={job.id} className="bg-white rounded shadow p-4 flex flex-col md:flex-row md:items-center md:justify-between">
            <div>
              <div className="font-bold">{job.title} <span className="text-xs text-gray-500">{job.company}</span></div>
              <div className="text-xs text-gray-500">{job.department} - {job.type} - {job.status}</div>
              <div className="text-xs text-gray-500">{job.start_date} - {job.end_date}</div>
              <div className="text-xs text-gray-400">{job.location}</div>
              <div className="text-sm mt-1">{job.description}</div>
            </div>
            <div className="flex gap-2 mt-2 md:mt-0">
              <button className="px-3 py-1 bg-yellow-400 rounded" onClick={() => setEditJob(job)}>Düzenle</button>
              <button className="px-3 py-1 bg-red-500 text-white rounded" onClick={() => handleDelete(job.id)}>Kaldır</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
function JobForm({ initial, onSave, onCancel }: { initial: any, onSave: (job: any) => void, onCancel: () => void }) {
  const [form, setForm] = useState<any>(initial);
  const handleChange = (e: any) => { setForm({ ...form, [e.target.name]: e.target.value }); };
  return (
    <form className="bg-gray-50 p-4 rounded mb-4" onSubmit={e => { e.preventDefault(); onSave(form); }}>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
        <input name="title" placeholder="Pozisyon" value={form.title || ''} onChange={handleChange} className="border rounded px-2 py-1" />
        <input name="company" placeholder="Şirket" value={form.company || ''} onChange={handleChange} className="border rounded px-2 py-1" />
        <input name="department" placeholder="Departman" value={form.department || ''} onChange={handleChange} className="border rounded px-2 py-1" />
        <input name="type" placeholder="Çalışma Türü" value={form.type || ''} onChange={handleChange} className="border rounded px-2 py-1" />
        <input name="status" placeholder="Durum" value={form.status || ''} onChange={handleChange} className="border rounded px-2 py-1" />
        <input name="start_date" type="date" placeholder="Başlangıç" value={form.start_date || ''} onChange={handleChange} className="border rounded px-2 py-1" />
        <input name="end_date" type="date" placeholder="Bitiş" value={form.end_date || ''} onChange={handleChange} className="border rounded px-2 py-1" />
        <input name="location" placeholder="Lokasyon" value={form.location || ''} onChange={handleChange} className="border rounded px-2 py-1" />
      </div>
      <textarea name="description" placeholder="Açıklama" value={form.description || ''} onChange={handleChange} className="border rounded px-2 py-1 w-full mt-2" />
      <div className="flex gap-2 mt-2">
        <button type="submit" className="px-4 py-1 bg-blue-600 text-white rounded">Kaydet</button>
        <button type="button" className="px-4 py-1 bg-gray-300 rounded" onClick={onCancel}>İptal</button>
      </div>
    </form>
  );
}

const AlumniProfile: React.FC = () => {
  const [activeTab, setActiveTab] = useState('Genel Bakış');
  const { profile, user, isLoading, setProfile } = useAuthStore();
  const [editOpen, setEditOpen] = useState(false);
  const [editData, setEditData] = useState<any>(null);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [editError, setEditError] = useState('');

  if (isLoading) {
    return <div className="text-center py-8">Yükleniyor...</div>;
  }
  if (!profile) {
    return <div className="text-center py-8 text-red-500">Profil bulunamadı.</div>;
  }

  // current_job JSON ise stringe çevir
  let currentJobStr = '';
  if (profile.current_job) {
    if (typeof profile.current_job === 'string') {
      currentJobStr = profile.current_job;
    } else if (Array.isArray(profile.current_job)) {
      currentJobStr = JSON.stringify(profile.current_job);
    } else if (typeof profile.current_job === 'object' && profile.current_job !== null && 'title' in profile.current_job) {
      currentJobStr = (profile.current_job as any).title || '';
    }
  }

  // address JSON ise şehir/ülke göster
  let addressStr = '';
  if (profile.address) {
    if (typeof profile.address === 'string') {
      addressStr = profile.address;
    } else if (Array.isArray(profile.address)) {
      addressStr = JSON.stringify(profile.address);
    } else if (typeof profile.address === 'object' && profile.address !== null) {
      addressStr = (profile.address as any).city || (profile.address as any).country || '';
    }
  }

  const handleEditOpen = () => {
    setEditData({ ...profile });
    setEditOpen(true);
  };

  const handleEditChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setEditData((prev: any) => ({ ...prev, [name]: value }));
  };

  const handleEditArrayChange = (name: string, value: string) => {
    setEditData((prev: any) => ({ ...prev, [name]: value.split(',').map((v) => v.trim()) }));
  };

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setPhotoFile(e.target.files[0]);
    }
  };

  const handleEditSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setEditError('');
    try {
      let photoUrl = editData.profile_photo;
      if (photoFile) {
        // Profil fotoğrafı yükleme işlemi (örnek: Supabase Storage veya başka bir servis)
        // Burada sadece dosya adını kaydediyoruz, gerçek yükleme entegrasyonu eklenmeli
        photoUrl = `/uploads/${photoFile.name}`;
      }
      const address = {
        country: editData.address_country,
        city: editData.address_city,
        street: editData.address_street,
        postal_code: editData.address_postal_code,
      };
      const updateData = {
        ...editData,
        address,
        profile_photo: photoUrl,
      };
      // Gereksiz alanları çıkar
      delete updateData.address_country;
      delete updateData.address_city;
      delete updateData.address_street;
      delete updateData.address_postal_code;
      const { error, data } = await supabase
        .from('alumni')
        .update(updateData)
        .eq('id', profile.id)
        .select()
        .single();
      if (error) throw error;
      setProfile(data);
      setSaving(false);
    } catch (err: any) {
      setEditError(err.message || 'Güncelleme hatası');
      setSaving(false);
    }
  };

  const completion = getProfileCompletion(profile);

  return (
    <div className="max-w-3xl mx-auto py-8 px-4">
      {/* Header */}
      <div className="flex items-center gap-6 mb-8 bg-white rounded-lg shadow p-6">
        <div className="w-20 h-20 rounded-full bg-gray-200 flex items-center justify-center overflow-hidden">
          {profile.profile_photo ? (
            <img src={profile.profile_photo} alt="Profil" className="w-full h-full object-cover" />
          ) : (
            <svg className="w-12 h-12 text-gray-400" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 12c2.7 0 5-2.3 5-5s-2.3-5-5-5-5 2.3-5 5 2.3 5 5 5zm0 2c-3.3 0-10 1.7-10 5v3h20v-3c0-3.3-6.7-5-10-5z" />
            </svg>
          )}
        </div>
        <div>
          <div className="text-2xl font-bold mb-1">{profile.first_name} {profile.last_name}</div>
          <div className="text-gray-500 text-sm">{currentJobStr}</div>
        </div>
        <button className="ml-auto px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition">Profili Düzenle</button>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200 mb-6">
        <nav className="flex space-x-8" aria-label="Tabs">
          {tabs.map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm ${activeTab === tab ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}
            >
              {tab}
            </button>
          ))}
        </nav>
      </div>

      {/* Main Content */}
      {activeTab === 'Genel Bakış' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold mb-4">Kişisel Bilgiler</h2>
            <div className="mb-2"><span className="text-gray-500 text-sm">E-posta:</span> <b>{user?.email || '-'}</b></div>
            <div className="mb-2"><span className="text-gray-500 text-sm">Telefon:</span> <b>{profile.phone_number || '-'}</b></div>
            <div className="mb-2"><span className="text-gray-500 text-sm">Doğum Tarihi:</span> <b>{profile.birth_date || '-'}</b></div>
            <div className="mb-2"><span className="text-gray-500 text-sm">Cinsiyet:</span> <b>{profile.gender || '-'}</b></div>
            <div className="mb-2"><span className="text-gray-500 text-sm">Adres:</span> <b>{addressStr || '-'}</b></div>
          </div>
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold mb-4">Eğitim</h2>
            <div className="mb-2">Fakülte: <b>{profile.faculty || '-'}</b></div>
            <div className="mb-2">Bölüm: <b>{profile.department || '-'}</b></div>
            <div className="mb-2">Program: <b>{profile.program || '-'}</b></div>
            <div className="mb-2">Mezuniyet Yılı: <b>{profile.graduation_year || '-'}</b></div>
            <div className="mb-2">Derece: <b>{profile.degree || '-'}</b></div>
            <div className="mb-2">Not Ortalaması: <b>{profile.gpa || '-'}</b></div>
          </div>
          <div className="bg-white rounded-lg shadow p-6 md:col-span-2">
            <h2 className="text-lg font-semibold mb-4">Biyografi & Yetenekler</h2>
            <div className="mb-2">{profile.bio || '-'}</div>
            <div className="mb-2">Yetenekler: {profile.skills && profile.skills.length > 0 ? profile.skills.join(', ') : '-'}</div>
            <div className="mb-2">İlgi Alanları: {profile.interests && profile.interests.length > 0 ? profile.interests.join(', ') : '-'}</div>
          </div>
        </div>
      )}
      {activeTab === 'Profil Düzenle' && (
        <form className="space-y-6 max-w-3xl mx-auto bg-white p-6 rounded-lg shadow" onSubmit={handleEditSave}>
          <h2 className="text-xl font-bold mb-4">Kişisel Bilgiler</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium">Ad</label>
              <input name="first_name" value={editData.first_name} onChange={handleEditChange} className="w-full border rounded px-2 py-1" />
            </div>
            <div>
              <label className="block text-sm font-medium">Soyad</label>
              <input name="last_name" value={editData.last_name} onChange={handleEditChange} className="w-full border rounded px-2 py-1" />
            </div>
            <div>
              <label className="block text-sm font-medium">Kızlık Soyadı</label>
              <input name="maiden_name" value={editData.maiden_name} onChange={handleEditChange} className="w-full border rounded px-2 py-1" />
            </div>
            <div>
              <label className="block text-sm font-medium">Cinsiyet</label>
              <select name="gender" value={editData.gender} onChange={handleEditChange} className="w-full border rounded px-2 py-1">
                <option value="">Seçiniz</option>
                <option value="male">Erkek</option>
                <option value="female">Kadın</option>
                <option value="other">Diğer</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium">Doğum Tarihi</label>
              <input type="date" name="birth_date" value={editData.birth_date} onChange={handleEditChange} className="w-full border rounded px-2 py-1" />
            </div>
            <div>
              <label className="block text-sm font-medium">Uyruk</label>
              <input name="nationality" value={editData.nationality} onChange={handleEditChange} className="w-full border rounded px-2 py-1" />
            </div>
            <div>
              <label className="block text-sm font-medium">TC No</label>
              <input name="tc_no" value={editData.tc_no} onChange={handleEditChange} className="w-full border rounded px-2 py-1" />
            </div>
          </div>
          <h2 className="text-xl font-bold mt-8 mb-4">İletişim Bilgileri</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium">Telefon</label>
              <input name="phone_number" value={editData.phone_number} onChange={handleEditChange} className="w-full border rounded px-2 py-1" />
            </div>
            <div>
              <label className="block text-sm font-medium">Cep Telefonu</label>
              <input name="mobile_number" value={editData.mobile_number} onChange={handleEditChange} className="w-full border rounded px-2 py-1" />
            </div>
            <div>
              <label className="block text-sm font-medium">Ülke</label>
              <input name="address_country" value={editData.address_country} onChange={handleEditChange} className="w-full border rounded px-2 py-1" />
            </div>
            <div>
              <label className="block text-sm font-medium">Şehir</label>
              <input name="address_city" value={editData.address_city} onChange={handleEditChange} className="w-full border rounded px-2 py-1" />
            </div>
            <div>
              <label className="block text-sm font-medium">Adres</label>
              <input name="address_street" value={editData.address_street} onChange={handleEditChange} className="w-full border rounded px-2 py-1" />
            </div>
            <div>
              <label className="block text-sm font-medium">Posta Kodu</label>
              <input name="address_postal_code" value={editData.address_postal_code} onChange={handleEditChange} className="w-full border rounded px-2 py-1" />
            </div>
          </div>
          <h2 className="text-xl font-bold mt-8 mb-4">Sosyal Medya</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium">LinkedIn</label>
              <input name="linkedin_url" value={editData.linkedin_url} onChange={handleEditChange} className="w-full border rounded px-2 py-1" />
            </div>
            <div>
              <label className="block text-sm font-medium">Instagram</label>
              <input name="instagram_url" value={editData.instagram_url} onChange={handleEditChange} className="w-full border rounded px-2 py-1" />
            </div>
            <div>
              <label className="block text-sm font-medium">Twitter</label>
              <input name="twitter_url" value={editData.twitter_url} onChange={handleEditChange} className="w-full border rounded px-2 py-1" />
            </div>
            <div>
              <label className="block text-sm font-medium">Youtube</label>
              <input name="youtube_url" value={editData.youtube_url} onChange={handleEditChange} className="w-full border rounded px-2 py-1" />
            </div>
            <div>
              <label className="block text-sm font-medium">Web Sitesi</label>
              <input name="website" value={editData.website} onChange={handleEditChange} className="w-full border rounded px-2 py-1" />
            </div>
          </div>
          <h2 className="text-xl font-bold mt-8 mb-4">Biyografi & Yetenekler</h2>
          <div>
            <label className="block text-sm font-medium">Biyografi</label>
            <textarea name="bio" value={editData.bio} onChange={handleEditChange} className="w-full border rounded px-2 py-1" />
          </div>
          <div>
            <label className="block text-sm font-medium">Yetenekler (virgülle ayır)</label>
            <input name="skills" value={editData.skills.join(', ')} onChange={e => handleEditArrayChange('skills', e.target.value)} className="w-full border rounded px-2 py-1" />
          </div>
          <div>
            <label className="block text-sm font-medium">İlgi Alanları (virgülle ayır)</label>
            <input name="interests" value={editData.interests.join(', ')} onChange={e => handleEditArrayChange('interests', e.target.value)} className="w-full border rounded px-2 py-1" />
          </div>
          <div className="mt-8">
            <label className="block text-sm font-medium mb-2">Profil Fotoğrafı</label>
            <input type="file" accept="image/*" onChange={handlePhotoChange} />
            {editData.profile_photo && (
              <img src={editData.profile_photo} alt="Profil" className="w-24 h-24 rounded-full mt-2 object-cover" />
            )}
          </div>
          {editError && <div className="text-red-500 mt-2">{editError}</div>}
          <div className="flex justify-end mt-4">
            <button type="submit" className="px-6 py-2 bg-blue-600 text-white rounded" disabled={saving}>{saving ? 'Kaydediliyor...' : 'Değişiklikleri Kaydet'}</button>
          </div>
        </form>
      )}
      {activeTab === 'Eğitim Geçmişi' && (
        <EducationSection alumniId={profile.id} />
      )}
      {activeTab === 'Çalışma Hayatı' && (
        <JobSection alumniId={profile.id} />
      )}
      {activeTab === 'Tercihler' && (
        <div className="max-w-2xl mx-auto bg-white p-6 rounded-lg shadow">
          <h2 className="text-xl font-bold mb-4">Tercihler</h2>
          {/* Bu alan kaldırıldı: profile.preferences yok */}
        </div>
      )}
      {activeTab === 'Katkı' && (
        <div className="max-w-2xl mx-auto bg-white p-6 rounded-lg shadow">
          <h2 className="text-xl font-bold mb-4">Katkı</h2>
          {/* Bu alan kaldırıldı: profile.contributions yok */}
        </div>
      )}
      {activeTab === 'Diğer Bilgiler' && (
        <div className="max-w-2xl mx-auto bg-white p-6 rounded-lg shadow">
          <h2 className="text-xl font-bold mb-4">Diğer Bilgiler</h2>
          {/* Bu alan kaldırıldı: profile.other_info yok */}
        </div>
      )}
    </div>
  );
};

export default AlumniProfile; 