import { supabase } from '../lib/supabase';

export const BILGI_UNIVERSITY = 'İstanbul Bilgi Üniversitesi';

export interface EducationHistoryItem {
  id?: string;
  university: string;
  faculty: string;
  department: string;
  degree: string;
  start_year: number;
  graduation_year: number;
  location: string;
  description: string;
}

export interface JobHistoryItem {
  id?: string;
  title: string;
  company: string;
  department: string;
  type: string;
  status: string;
  start_date: string;
  end_date: string;
  location: string;
  description: string;
}

export interface AlumniEducationSource {
  id: string;
  faculty?: string | null;
  department?: string | null;
  degree?: string | null;
  graduation_year?: number | null;
  student_number?: string | null;
}

const normalize = (value?: string | null) => (value || '').trim().toLowerCase();

const mapEducationRow = (row: any): EducationHistoryItem => ({
  id: row.id,
  university: row.university?.trim() || '',
  faculty: row.faculty || '',
  department: row.department || '',
  degree: row.degree || '',
  start_year: row.start_year || 0,
  graduation_year: row.graduation_year || 0,
  location: row.location || '',
  description: row.description || '',
});

const withDefaultUniversity = (
  item: EducationHistoryItem,
  alumni?: AlumniEducationSource | null
): EducationHistoryItem => {
  if (item.university?.trim()) return item;
  if (isOnboardingEducationRecord(item, alumni)) {
    return { ...item, university: BILGI_UNIVERSITY };
  }
  return item;
};

const mapJobRow = (row: any): JobHistoryItem => ({
  id: row.id,
  title: row.title || '',
  company: row.company || '',
  department: row.department || '',
  type: row.type || '',
  status: row.status || '',
  start_date: row.start_date || '',
  end_date: row.end_date || '',
  location: row.location || '',
  description: row.description || '',
});

export const isBilgiUniversity = (university?: string | null) =>
  normalize(university).includes('bilgi') && normalize(university).includes('istanbul');

export const getPrimaryEducationRow = (
  items: EducationHistoryItem[],
  alumni?: AlumniEducationSource | null
): EducationHistoryItem | null => {
  if (!items.length) return null;

  const onboardingRows = items.filter((item) => isOnboardingEducationRecord(item, alumni));
  if (onboardingRows.length > 0) {
    return onboardingRows[0];
  }

  const bilgiRows = items.filter((item) => isBilgiUniversity(item.university));
  if (bilgiRows.length > 0) {
    return [...bilgiRows].sort((a, b) => (b.graduation_year || 0) - (a.graduation_year || 0))[0];
  }

  return [...items].sort((a, b) => (b.graduation_year || 0) - (a.graduation_year || 0))[0];
};

export const formatEducationSummary = (
  items: EducationHistoryItem[],
  fallback?: {
    id?: string;
    department?: string | null;
    graduation_year?: number | null;
    degree?: string | null;
    faculty?: string | null;
  }
): string => {
  const alumniSource = fallback?.id
    ? {
        id: fallback.id,
        faculty: fallback.faculty,
        department: fallback.department,
        degree: fallback.degree,
        graduation_year: fallback.graduation_year,
      }
    : null;
  const primary = getPrimaryEducationRow(items, alumniSource);
  const department = primary?.department || fallback?.department;
  const year = primary?.graduation_year || fallback?.graduation_year;
  const degree = primary?.degree || fallback?.degree;

  if (!department && !year) return 'Eğitim bilgisi eklenmemiş';

  const parts = [department, year ? String(year) : null, degree ? translateDegreeLabel(degree) : null].filter(Boolean);
  return parts.join(' · ');
};

export const translateDegreeLabel = (degree?: string | null): string => {
  switch (degree) {
    case 'bachelor':
      return 'Lisans';
    case 'master':
      return 'Yüksek Lisans';
    case 'phd':
      return 'Doktora';
    default:
      return degree || '';
  }
};

export const matchesOnboardingEducation = (
  row: EducationHistoryItem,
  alumni: AlumniEducationSource
) => {
  const universityMatches =
    isBilgiUniversity(row.university) || !normalize(row.university);
  const graduationMatches =
    !alumni.graduation_year ||
    !row.graduation_year ||
    row.graduation_year === alumni.graduation_year;

  return (
    universityMatches &&
    normalize(row.faculty) === normalize(alumni.faculty) &&
    normalize(row.department) === normalize(alumni.department) &&
    graduationMatches
  );
};

export const isOnboardingEducationRecord = (
  item: EducationHistoryItem,
  alumni?: AlumniEducationSource | null
): boolean => {
  if (item.description?.trim() === 'Başvuru kaydı') return true;
  if (alumni && matchesOnboardingEducation(item, alumni)) return true;
  return false;
};

const findOnboardingEducationRow = (
  rows: any[],
  alumni: AlumniEducationSource
) => {
  const exactMatch = rows.find((row) =>
    matchesOnboardingEducation(mapEducationRow(row), alumni)
  );
  if (exactMatch) return exactMatch;

  const partialMatch = rows.find((row) => {
    const mapped = mapEducationRow(row);
    return (
      !isBilgiUniversity(mapped.university) &&
      normalize(mapped.faculty) === normalize(alumni.faculty) &&
      normalize(mapped.department) === normalize(alumni.department)
    );
  });
  if (partialMatch) return partialMatch;

  if (rows.length === 1 && !rows[0].university?.trim()) {
    return rows[0];
  }

  return null;
};

const buildOnboardingEducationPayload = (alumni: AlumniEducationSource) => ({
  university: BILGI_UNIVERSITY,
  faculty: alumni.faculty || null,
  department: alumni.department || null,
  degree: alumni.degree || null,
  graduation_year: alumni.graduation_year || null,
  description: 'Başvuru kaydı',
});

export async function ensureOnboardingEducation(
  alumni: AlumniEducationSource
): Promise<EducationHistoryItem[]> {
  if (!alumni.faculty && !alumni.department && !alumni.graduation_year) {
    return loadEducationHistory(alumni.id);
  }

  const { data: existingRows, error: loadError } = await supabase
    .from('alumni_education')
    .select('*')
    .eq('alumni_id', alumni.id);

  if (loadError) throw loadError;

  const rows = existingRows || [];
  const onboardingRow = findOnboardingEducationRow(rows, alumni);

  if (onboardingRow) {
    const repairPayload: Record<string, unknown> = {};
    if (!onboardingRow.university?.trim() || !isBilgiUniversity(onboardingRow.university)) {
      repairPayload.university = BILGI_UNIVERSITY;
    }
    if (!onboardingRow.faculty && alumni.faculty) repairPayload.faculty = alumni.faculty;
    if (!onboardingRow.department && alumni.department) {
      repairPayload.department = alumni.department;
    }
    if (!onboardingRow.degree && alumni.degree) repairPayload.degree = alumni.degree;
    if (!onboardingRow.graduation_year && alumni.graduation_year) {
      repairPayload.graduation_year = alumni.graduation_year;
    }
    if (!onboardingRow.description?.trim()) {
      repairPayload.description = 'Başvuru kaydı';
    }

    if (Object.keys(repairPayload).length > 0) {
      const { error: repairError } = await supabase
        .from('alumni_education')
        .update(repairPayload)
        .eq('id', onboardingRow.id);
      if (repairError) throw repairError;
    }

    return loadEducationHistory(alumni.id);
  }

  if (rows.some((row) => isBilgiUniversity(row.university))) {
    return loadEducationHistory(alumni.id);
  }

  const { error: insertError } = await supabase.from('alumni_education').insert({
    alumni_id: alumni.id,
    ...buildOnboardingEducationPayload(alumni),
  });
  if (insertError) throw insertError;

  return loadEducationHistory(alumni.id);
}

/** @deprecated Use ensureOnboardingEducation */
export async function seedOnboardingEducation(
  alumni: AlumniEducationSource
): Promise<EducationHistoryItem | null> {
  const items = await ensureOnboardingEducation(alumni);
  return getPrimaryEducationRow(items);
}

export async function syncPrimaryToAlumni(
  userId: string,
  items: EducationHistoryItem[],
  alumni?: AlumniEducationSource | null
): Promise<void> {
  const primary = getPrimaryEducationRow(items, alumni);
  const updatePayload: Record<string, any> = {
    updated_at: new Date().toISOString(),
  };

  if (primary) {
    updatePayload.faculty = primary.faculty || null;
    updatePayload.department = primary.department || null;
    updatePayload.degree = primary.degree || null;
    updatePayload.graduation_year = primary.graduation_year || null;
  }

  const { error } = await supabase.from('alumni').update(updatePayload).eq('user_id', userId);
  if (error) throw error;
}

export async function saveEducationHistory(
  alumniId: string,
  items: EducationHistoryItem[],
  existingIds: string[],
  alumni?: AlumniEducationSource | null
): Promise<EducationHistoryItem[]> {
  const currentIds = items.map((item) => item.id).filter(Boolean) as string[];
  const idsToDelete = existingIds.filter((id) => !currentIds.includes(id));

  if (idsToDelete.length > 0) {
    const { error: deleteError } = await supabase
      .from('alumni_education')
      .delete()
      .in('id', idsToDelete);
    if (deleteError) throw deleteError;
  }

  const saved: EducationHistoryItem[] = [];

  for (const item of items) {
    const isOnboarding = isOnboardingEducationRecord(item, alumni);
    const payload = {
      alumni_id: alumniId,
      university: item.university?.trim() || (isOnboarding ? BILGI_UNIVERSITY : null),
      faculty: item.faculty?.trim() || null,
      department: item.department?.trim() || null,
      degree: item.degree || null,
      start_year: item.start_year || null,
      graduation_year: item.graduation_year || null,
      location: item.location?.trim() || null,
      description: item.description?.trim() || null,
    };

    if (item.id) {
      const { data, error } = await supabase
        .from('alumni_education')
        .update(payload)
        .eq('id', item.id)
        .select('*')
        .single();
      if (error) throw error;
      saved.push(mapEducationRow(data));
    } else {
      const { data, error } = await supabase
        .from('alumni_education')
        .insert(payload)
        .select('*')
        .single();
      if (error) throw error;
      saved.push(mapEducationRow(data));
    }
  }

  return saved;
}

export async function saveJobHistory(
  alumniId: string,
  items: JobHistoryItem[],
  existingIds: string[]
): Promise<JobHistoryItem[]> {
  const currentIds = items.map((item) => item.id).filter(Boolean) as string[];
  const idsToDelete = existingIds.filter((id) => !currentIds.includes(id));

  if (idsToDelete.length > 0) {
    const { error: deleteError } = await supabase.from('alumni_jobs').delete().in('id', idsToDelete);
    if (deleteError) throw deleteError;
  }

  const saved: JobHistoryItem[] = [];

  for (const item of items) {
    const payload = {
      alumni_id: alumniId,
      title: item.title?.trim() || null,
      company: item.company?.trim() || null,
      department: item.department?.trim() || null,
      type: item.type || null,
      status: item.status || null,
      start_date: item.start_date || null,
      end_date: item.end_date || null,
      location: item.location?.trim() || null,
      description: item.description?.trim() || null,
    };

    if (item.id) {
      const { data, error } = await supabase
        .from('alumni_jobs')
        .update(payload)
        .eq('id', item.id)
        .select('*')
        .single();
      if (error) throw error;
      saved.push(mapJobRow(data));
    } else {
      const { data, error } = await supabase
        .from('alumni_jobs')
        .insert(payload)
        .select('*')
        .single();
      if (error) throw error;
      saved.push(mapJobRow(data));
    }
  }

  return saved;
}

export async function loadEducationHistory(
  alumniId: string,
  alumni?: AlumniEducationSource | null
): Promise<EducationHistoryItem[]> {
  const { data, error } = await supabase
    .from('alumni_education')
    .select('*')
    .eq('alumni_id', alumniId)
    .order('graduation_year', { ascending: false });

  if (error) throw error;
  return (data || []).map(mapEducationRow).map((item) => withDefaultUniversity(item, alumni));
}
