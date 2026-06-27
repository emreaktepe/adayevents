import { supabase } from '../lib/supabase';
import { getPrimaryEducationRow } from './educationService';
import {
  ARCHIVE_MAX_USER_ITEMS,
  AdminBulkArchiveInput,
  BilgiArchiveFilters,
  BilgiArchiveItem,
  BilgiArchivePublicFilters,
  BilgiArchiveUpdateInput,
  BilgiArchiveUploadInput,
} from '../types/bilgiArchive';

interface AlumniSnapshot {
  alumniId: string;
  userId: string;
  contributorName: string;
  graduationYear?: number | null;
  faculty?: string | null;
  department?: string | null;
}

async function uploadArchiveImage(userId: string, file: File): Promise<{ url: string; path: string }> {
  const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
  const randomStr = Math.random().toString(36).slice(2, 10);
  const storagePath = `bilgi-archive/${userId}/${Date.now()}-${randomStr}.${ext}`;

  const { error } = await supabase.storage.from('images').upload(storagePath, file, {
    cacheControl: '3600',
    upsert: false,
  });
  if (error) throw error;

  const { data } = supabase.storage.from('images').getPublicUrl(storagePath);
  return { url: data.publicUrl, path: storagePath };
}

async function getAlumniSnapshot(userId: string): Promise<AlumniSnapshot> {
  const { data: alumni, error } = await supabase
    .from('alumni')
    .select(`
      id,
      user_id,
      first_name,
      last_name,
      faculty,
      department,
      graduation_year,
      alumni_education (*)
    `)
    .eq('user_id', userId)
    .single();
  if (error) throw error;

  const primary = getPrimaryEducationRow(
    (alumni.alumni_education || []).map((e: {
      university?: string;
      faculty?: string;
      department?: string;
      degree?: string;
      start_year?: number;
      graduation_year?: number;
      location?: string;
      description?: string;
    }) => ({
      university: e.university || '',
      faculty: e.faculty || '',
      department: e.department || '',
      degree: e.degree || '',
      start_year: e.start_year || 0,
      graduation_year: e.graduation_year || 0,
      location: e.location || '',
      description: e.description || '',
    })),
    {
      id: alumni.id,
      faculty: alumni.faculty,
      department: alumni.department,
      graduation_year: alumni.graduation_year,
    }
  );

  return {
    alumniId: alumni.id,
    userId: alumni.user_id,
    contributorName: `${alumni.first_name || ''} ${alumni.last_name || ''}`.trim(),
    graduationYear: primary?.graduation_year || alumni.graduation_year,
    faculty: primary?.faculty || alumni.faculty,
    department: primary?.department || alumni.department,
  };
}

function applyModerationFilters(
  query: ReturnType<typeof supabase.from>,
  filters?: BilgiArchiveFilters
) {
  let q = query;
  if (filters?.status && filters.status !== 'all') {
    q = q.eq('status', filters.status);
  }
  if (filters?.graduationYear && filters.graduationYear !== 'all') {
    q = q.eq('graduation_year', parseInt(filters.graduationYear, 10));
  }
  if (filters?.faculty && filters.faculty !== 'all') {
    q = q.ilike('faculty', `%${filters.faculty}%`);
  }
  if (filters?.search?.trim()) {
    const term = filters.search.trim();
    q = q.or(`contributor_name.ilike.%${term}%,caption.ilike.%${term}%`);
  }
  if (filters?.tag?.trim()) {
    q = q.contains('tags', [filters.tag.trim()]);
  }
  return q;
}

export const bilgiArchiveService = {
  async getMyArchiveItems(): Promise<BilgiArchiveItem[]> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Oturum açmanız gerekiyor.');

    const { data, error } = await supabase
      .from('bilgi_archive_items')
      .select('*')
      .eq('user_id', user.id)
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: false });
    if (error) throw error;
    return (data || []) as BilgiArchiveItem[];
  },

  async getMyActiveCount(): Promise<number> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return 0;

    const { count, error } = await supabase
      .from('bilgi_archive_items')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .eq('source', 'user')
      .in('status', ['pending_review', 'approved']);
    if (error) throw error;
    return count ?? 0;
  },

  async uploadArchiveItem(input: BilgiArchiveUploadInput): Promise<BilgiArchiveItem> {
    if (!input.consentForProject) {
      throw new Error('Bilgi Arşiv projesinde kullanım onayı zorunludur.');
    }

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Oturum açmanız gerekiyor.');

    const count = await this.getMyActiveCount();
    if (count >= ARCHIVE_MAX_USER_ITEMS) {
      throw new Error(`En fazla ${ARCHIVE_MAX_USER_ITEMS} fotoğraf yükleyebilirsiniz.`);
    }

    const snapshot = await getAlumniSnapshot(user.id);
    const { url, path } = await uploadArchiveImage(user.id, input.file);

    const { data, error } = await supabase
      .from('bilgi_archive_items')
      .insert({
        alumni_id: snapshot.alumniId,
        user_id: user.id,
        image_url: url,
        storage_path: path,
        caption: input.caption?.trim() || null,
        academic_year: input.academicYear ?? null,
        tags: input.tags || [],
        contributor_name: snapshot.contributorName,
        graduation_year: snapshot.graduationYear,
        faculty: snapshot.faculty,
        department: snapshot.department,
        consent_for_project: true,
        show_on_profile: input.showOnProfile ?? true,
        status: 'pending_review',
        source: 'user',
        sort_order: count,
      })
      .select('*')
      .single();
    if (error) throw error;
    return data as BilgiArchiveItem;
  },

  async updateArchiveItem(itemId: string, input: BilgiArchiveUpdateInput): Promise<void> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Oturum açmanız gerekiyor.');

    const payload: Record<string, unknown> = {};
    if (input.caption !== undefined) payload.caption = input.caption?.trim() || null;
    if (input.academicYear !== undefined) payload.academic_year = input.academicYear;
    if (input.tags !== undefined) payload.tags = input.tags;
    if (input.showOnProfile !== undefined) payload.show_on_profile = input.showOnProfile;

    const { error } = await supabase
      .from('bilgi_archive_items')
      .update(payload)
      .eq('id', itemId)
      .eq('user_id', user.id);
    if (error) throw error;
  },

  async deleteArchiveItem(itemId: string): Promise<void> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Oturum açmanız gerekiyor.');

    const { data: item, error: fetchError } = await supabase
      .from('bilgi_archive_items')
      .select('*')
      .eq('id', itemId)
      .maybeSingle();
    if (fetchError) throw fetchError;
    if (!item) throw new Error('Kayıt bulunamadı.');

    const isOwner = item.user_id === user.id;
    const { data: roleData } = await supabase.rpc('is_admin_or_moderator', { check_user_id: user.id });
    const isMod = !!roleData;

    if (!isOwner && !isMod) {
      throw new Error('Bu kaydı silme yetkiniz yok.');
    }

    if (item.storage_path) {
      await supabase.storage.from('images').remove([item.storage_path]);
    }

    const { error } = await supabase.from('bilgi_archive_items').delete().eq('id', itemId);
    if (error) throw error;
  },

  async getApprovedForProfile(alumniId: string): Promise<BilgiArchiveItem[]> {
    const { data, error } = await supabase
      .from('bilgi_archive_items')
      .select('*')
      .eq('alumni_id', alumniId)
      .eq('status', 'approved')
      .eq('consent_for_project', true)
      .eq('show_on_profile', true)
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: false });
    if (error) throw error;
    return (data || []) as BilgiArchiveItem[];
  },

  async getPublicArchiveItems(filters?: BilgiArchivePublicFilters): Promise<BilgiArchiveItem[]> {
    let query = supabase
      .from('bilgi_archive_items')
      .select('*')
      .eq('status', 'approved')
      .eq('consent_for_project', true)
      .order('created_at', { ascending: false });

    if (filters?.graduationYear && filters.graduationYear !== 'all') {
      query = query.eq('graduation_year', parseInt(filters.graduationYear, 10));
    }
    if (filters?.faculty && filters.faculty !== 'all') {
      query = query.ilike('faculty', `%${filters.faculty}%`);
    }
    if (filters?.search?.trim()) {
      const term = filters.search.trim();
      query = query.or(`contributor_name.ilike.%${term}%,caption.ilike.%${term}%`);
    }

    const { data, error } = await query;
    if (error) throw error;
    return (data || []) as BilgiArchiveItem[];
  },

  async getDistinctFaculties(): Promise<string[]> {
    const { data, error } = await supabase
      .from('bilgi_archive_items')
      .select('faculty')
      .eq('status', 'approved')
      .not('faculty', 'is', null);
    if (error) throw error;
    const set = new Set<string>();
    (data || []).forEach((r: { faculty?: string | null }) => {
      if (r.faculty?.trim()) set.add(r.faculty.trim());
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'tr'));
  },

  async getDistinctGraduationYears(): Promise<number[]> {
    const { data, error } = await supabase
      .from('bilgi_archive_items')
      .select('graduation_year')
      .eq('status', 'approved')
      .not('graduation_year', 'is', null);
    if (error) throw error;
    const set = new Set<number>();
    (data || []).forEach((r: { graduation_year?: number | null }) => {
      if (r.graduation_year) set.add(r.graduation_year);
    });
    return Array.from(set).sort((a, b) => b - a);
  },

  async getModerationQueue(filters?: BilgiArchiveFilters): Promise<BilgiArchiveItem[]> {
    let query = supabase
      .from('bilgi_archive_items')
      .select('*')
      .order('created_at', { ascending: false });

    query = applyModerationFilters(query, filters);

    const { data, error } = await query;
    if (error) throw error;
    return (data || []) as BilgiArchiveItem[];
  },

  async approveArchiveItem(itemId: string): Promise<void> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Oturum açmanız gerekiyor.');

    const { error } = await supabase
      .from('bilgi_archive_items')
      .update({
        status: 'approved',
        reviewed_by: user.id,
        reviewed_at: new Date().toISOString(),
        rejection_reason: null,
      })
      .eq('id', itemId);
    if (error) throw error;
  },

  async rejectArchiveItem(itemId: string, reason: string): Promise<void> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Oturum açmanız gerekiyor.');

    const { error } = await supabase
      .from('bilgi_archive_items')
      .update({
        status: 'rejected',
        reviewed_by: user.id,
        reviewed_at: new Date().toISOString(),
        rejection_reason: reason.trim() || 'Uygun bulunmadı.',
      })
      .eq('id', itemId);
    if (error) throw error;
  },

  async adminBulkUpload(input: AdminBulkArchiveInput): Promise<BilgiArchiveItem[]> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Oturum açmanız gerekiyor.');

    if (!input.contributorName.trim()) {
      throw new Error('Katkıda bulunan adı zorunludur.');
    }
    if (input.files.length === 0) {
      throw new Error('En az bir görsel seçin.');
    }

    const { data: adminAlumni } = await supabase
      .from('alumni')
      .select('id')
      .eq('user_id', user.id)
      .maybeSingle();

    const alumniId = adminAlumni?.id ?? null;

    const results: BilgiArchiveItem[] = [];
    for (let i = 0; i < input.files.length; i++) {
      const file = input.files[i];
      const { url, path } = await uploadArchiveImage(user.id, file);

      const { data, error } = await supabase
        .from('bilgi_archive_items')
        .insert({
          alumni_id: alumniId,
          user_id: user.id,
          image_url: url,
          storage_path: path,
          caption: input.caption?.trim() || null,
          academic_year: input.academicYear ?? null,
          tags: input.tags || [],
          contributor_name: input.contributorName.trim(),
          graduation_year: input.graduationYear ?? null,
          faculty: input.faculty?.trim() || null,
          department: input.department?.trim() || null,
          consent_for_project: true,
          show_on_profile: true,
          status: 'approved',
          source: 'admin',
          reviewed_by: user.id,
          reviewed_at: new Date().toISOString(),
          sort_order: i,
        })
        .select('*')
        .single();
      if (error) throw error;
      results.push(data as BilgiArchiveItem);
    }
    return results;
  },

  async enableArchiveVisibleOnProfile(): Promise<void> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data: existing } = await supabase
      .from('communication_preferences')
      .select('id, archive_visible_on_profile')
      .eq('user_id', user.id)
      .maybeSingle();

    if (existing?.archive_visible_on_profile === true) return;

    const payload = { archive_visible_on_profile: true, user_id: user.id };
    if (existing?.id) {
      await supabase
        .from('communication_preferences')
        .update({ archive_visible_on_profile: true })
        .eq('id', existing.id);
    } else {
      await supabase.from('communication_preferences').insert(payload);
    }
  },
};
