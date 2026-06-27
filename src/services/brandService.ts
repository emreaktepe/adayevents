import { supabase } from '../lib/supabase';
import { slugifyBrandName } from '../utils/brandShuffle';
import {
  BilgiliBrand,
  BilgiliBrandPublic,
  BilgiliBrandSettings,
  BilgiliBrandGalleryItem,
  BrandApplicationInput,
  BrandOwnerUpdateInput,
  DEFAULT_BRAND_SETTINGS,
  BRAND_GALLERY_MAX,
  PopupApplicationStatus,
} from '../types/bilgiliBrand';

const PUBLIC_COLUMNS = `
  id, user_id, slug, name, tagline, description, logo_url, cover_image_url,
  category, tags, website_url, instagram, linkedin, twitter, tiktok,
  trade_chamber, founder_name, founder_member_id, show_founder_name,
  graduation_year, faculty, department,
  listing_fee, payment_status, status, is_featured, popup_market_participant,
  popup_event_id, popup_application_status, view_count, created_at, updated_at, published_at
`;

const MEMBER_EXTRA_COLUMNS = `
  member_offer_title, member_offer_description, member_discount_code, member_offer_valid_until
`;

const ADMIN_EXTRA_COLUMNS = `
  trade_registry_no, admin_notes, receipt_file_path, rejection_reason,
  popup_rejection_reason, approved_by, approved_at
`;

function normalizeOptionalDate(value?: string | null): string | null {
  if (!value?.trim()) return null;
  const trimmed = value.trim();
  return /^\d{4}-\d{2}-\d{2}$/.test(trimmed) ? trimmed : null;
}

function formatBrandUpdateError(error: { code?: string; message?: string; details?: string }): string {
  if (error.code === 'PGRST204') {
    if (error.message?.includes('popup_rejection_reason')) {
      return 'Veritabanı güncel değil: Supabase SQL Editor\'da add_popup_market_campaign.sql dosyasını çalıştırın.';
    }
    if (error.message?.includes('popup_application_status')) {
      return 'Veritabanı güncel değil: Supabase SQL Editor\'da add_popup_market_campaign.sql dosyasını çalıştırın.';
    }
    return `Veritabanı şeması güncel değil: ${error.message}`;
  }
  if (error.code === '22007' || error.message?.includes('invalid input syntax for type date')) {
    return 'Geçersiz tarih formatı. Son geçerlilik tarihini kontrol edin.';
  }
  return error.message || 'Marka güncellenemedi.';
}

const ADMIN_BRAND_LIST_COLUMNS = `
  id, user_id, slug, name, tagline, description, logo_url, cover_image_url,
  category, website_url, founder_name, listing_fee, payment_status, status,
  is_featured, popup_market_participant, popup_application_status, popup_event_id,
  view_count, created_at, updated_at, published_at, admin_notes, rejection_reason,
  trade_registry_no, receipt_file_path, approved_by, approved_at
`;

async function uploadBrandImage(
  folder: 'logos' | 'covers',
  userId: string,
  file: File
): Promise<string> {
  const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
  const randomStr = Math.random().toString(36).slice(2, 10);
  const path = `brands/${folder}/${userId}/${Date.now()}-${randomStr}.${ext}`;

  const { error } = await supabase.storage.from('images').upload(path, file, {
    cacheControl: '3600',
    upsert: false,
  });
  if (error) throw error;

  const { data } = supabase.storage.from('images').getPublicUrl(path);
  return data.publicUrl;
}

async function uploadReceipt(brandId: string, file: File): Promise<string> {
  const ext = file.name.split('.').pop()?.toLowerCase() || 'pdf';
  const randomStr = Math.random().toString(36).slice(2, 10);
  const path = `brand-receipts/${brandId}/${Date.now()}-${randomStr}.${ext}`;

  const { error } = await supabase.storage.from('graduation-documents').upload(path, file, {
    cacheControl: '3600',
    upsert: false,
  });
  if (error) throw error;
  return path;
}

async function uniqueSlug(baseName: string): Promise<string> {
  let slug = slugifyBrandName(baseName);
  if (!slug) slug = `marka-${Date.now()}`;

  const { data } = await supabase.from('bilgili_brands').select('slug').like('slug', `${slug}%`);
  const existing = new Set((data || []).map((r) => r.slug));
  if (!existing.has(slug)) return slug;

  let n = 2;
  while (existing.has(`${slug}-${n}`)) n++;
  return `${slug}-${n}`;
}

function stripSensitive<T extends Record<string, unknown>>(row: T, isMember: boolean, isAdmin: boolean): T {
  const copy = { ...row };
  if (!isAdmin) {
    delete copy.trade_registry_no;
    delete copy.admin_notes;
    delete copy.receipt_file_path;
  }
  if (!isMember) {
    delete copy.member_offer_title;
    delete copy.member_offer_description;
    delete copy.member_discount_code;
    delete copy.member_offer_valid_until;
  }
  if (copy.show_founder_name === false) {
    delete copy.founder_name;
    delete copy.founder_member_id;
  }
  return copy;
}

export function shouldShowFounderName(brand: {
  show_founder_name?: boolean | null;
  founder_name?: string | null;
}): boolean {
  return brand.show_founder_name !== false && !!brand.founder_name?.trim();
}

export const brandService = {
  async getSettings(): Promise<BilgiliBrandSettings> {
    const { data, error } = await supabase
      .from('bilgili_brand_settings')
      .select('*')
      .limit(1)
      .maybeSingle();

    if (error) throw error;
    return { ...DEFAULT_BRAND_SETTINGS, ...(data || {}) } as BilgiliBrandSettings;
  },

  async updateSettings(
    updates: Partial<Omit<BilgiliBrandSettings, 'id' | 'updated_at'>>,
    userId: string
  ) {
    const settings = await this.getSettings();
    const { error } = await supabase
      .from('bilgili_brand_settings')
      .update({ ...updates, updated_by: userId, updated_at: new Date().toISOString() })
      .eq('id', settings.id);
    if (error) throw error;
  },

  async getApprovedBrands(options?: {
    isMember?: boolean;
    isAdmin?: boolean;
  }): Promise<BilgiliBrandPublic[]> {
    const isMember = options?.isMember ?? false;
    const isAdmin = options?.isAdmin ?? false;
    const selectCols = isMember
      ? `${PUBLIC_COLUMNS}, ${MEMBER_EXTRA_COLUMNS}`
      : PUBLIC_COLUMNS;

    const { data, error } = await supabase
      .from('bilgili_brands')
      .select(selectCols)
      .eq('status', 'approved')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return (data || []).map((row) => stripSensitive(row as BilgiliBrand, isMember, isAdmin));
  },

  async getBrandBySlug(
    slug: string,
    options?: { isMember?: boolean; isAdmin?: boolean }
  ): Promise<BilgiliBrand | null> {
    const isMember = options?.isMember ?? false;
    const isAdmin = options?.isAdmin ?? false;

    let selectCols = PUBLIC_COLUMNS;
    if (isMember) selectCols += `, ${MEMBER_EXTRA_COLUMNS}`;
    if (isAdmin) selectCols += `, ${ADMIN_EXTRA_COLUMNS}`;

    const { data, error } = await supabase
      .from('bilgili_brands')
      .select(selectCols)
      .eq('slug', slug)
      .maybeSingle();

    if (error) throw error;
    if (!data) return null;

    const brand = data as BilgiliBrand;
    if (brand.status !== 'approved' && !isAdmin) {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user || brand.user_id !== user.id) return null;
    }

    return stripSensitive(brand, isMember, isAdmin);
  },

  async incrementViewCount(id: string) {
    const { error } = await supabase.rpc('increment_bilgili_brand_view_count', { brand_id: id });
    if (error) {
      // Do not PATCH view_count directly — RLS blocks non-admin updates and causes 400 in the network tab.
      console.warn(
        'incrementViewCount:',
        error.message,
        error.code === 'PGRST202'
          ? '(Run supabase/increment_bilgili_brand_view_count.sql in Supabase SQL Editor)'
          : ''
      );
    }
  },

  async getUserBrands(userId: string): Promise<BilgiliBrand[]> {
    const { data, error } = await supabase
      .from('bilgili_brands')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    if (error) throw error;
    return data || [];
  },

  async updateOwnBrand(
    brandId: string,
    userId: string,
    input: BrandOwnerUpdateInput
  ): Promise<BilgiliBrand> {
    const { data: brand, error: fetchError } = await supabase
      .from('bilgili_brands')
      .select('*')
      .eq('id', brandId)
      .eq('user_id', userId)
      .single();
    if (fetchError) throw fetchError;

    if (brand.status === 'suspended') {
      throw new Error('Askıya alınmış marka düzenlenemez.');
    }

    const description = input.description.trim();
    if (!description || description.length < 50) {
      throw new Error('Açıklama en az 50 karakter olmalıdır.');
    }

    let logoUrl = brand.logo_url;
    let coverUrl = brand.cover_image_url;
    if (input.logoFile) {
      logoUrl = await uploadBrandImage('logos', userId, input.logoFile);
    }
    if (input.coverFile) {
      coverUrl = await uploadBrandImage('covers', userId, input.coverFile);
    }

    const isApproved = brand.status === 'approved';
    const updatePayload: Record<string, unknown> = {
      tagline: input.tagline?.trim() || null,
      description,
      category: input.category,
      website_url: input.website_url?.trim() || null,
      instagram: input.instagram?.trim() || null,
      linkedin: input.linkedin?.trim() || null,
      twitter: input.twitter?.trim() || null,
      tiktok: input.tiktok?.trim() || null,
      trade_chamber: input.trade_chamber?.trim() || null,
      member_offer_title: input.member_offer_title?.trim() || null,
      member_offer_description: input.member_offer_description?.trim() || null,
      member_discount_code: input.member_discount_code?.trim() || null,
      member_offer_valid_until: normalizeOptionalDate(input.member_offer_valid_until),
      logo_url: logoUrl,
      cover_image_url: coverUrl,
    };

    if (typeof input.show_founder_name === 'boolean') {
      updatePayload.show_founder_name = input.show_founder_name;
    }

    if (!isApproved) {
      const name = input.name?.trim();
      if (!name) {
        throw new Error('Marka adı zorunludur.');
      }
      updatePayload.name = name;
      if (name !== brand.name) {
        updatePayload.slug = await uniqueSlug(name);
      }
      const registryNo = input.trade_registry_no?.trim();
      if (!registryNo) {
        throw new Error('Ticaret sicil numarası zorunludur.');
      }
      updatePayload.trade_registry_no = registryNo;

      if (brand.status === 'rejected' && input.resubmit) {
        updatePayload.status = 'pending_review';
        updatePayload.rejection_reason = null;
      }
    }

    const { data: updated, error } = await supabase
      .from('bilgili_brands')
      .update(updatePayload)
      .eq('id', brandId)
      .eq('user_id', userId)
      .select()
      .maybeSingle();

    if (error) {
      if (error.code === 'PGRST116') {
        throw new Error(
          isApproved
            ? 'Onaylı marka güncellenemedi. Supabase\'de allow_owner_update_approved_brands.sql migration\'ını çalıştırın.'
            : 'Marka güncellenemedi. Yetkiniz olmayabilir veya kayıt bulunamadı.'
        );
      }
      throw new Error(formatBrandUpdateError(error));
    }
    if (!updated) {
      throw new Error(
        isApproved
          ? 'Onaylı marka güncellenemedi. Veritabanında RLS güncellemesi gerekli — allow_owner_update_approved_brands.sql dosyasını Supabase SQL Editor\'da çalıştırın.'
          : 'Marka güncellenemedi.'
      );
    }
    return updated;
  },

  async submitApplication(userId: string, input: BrandApplicationInput, profile?: {
    first_name?: string;
    last_name?: string;
    graduation_year?: number;
    faculty?: string;
    department?: string;
    member_id?: string;
  }): Promise<BilgiliBrand> {
    const settings = await this.getSettings();
    if (!settings.applications_open && !input.popup_market_participant) {
      throw new Error('Marka başvuruları şu an kapalı.');
    }
    if (input.popup_market_participant && (!settings.popup_campaign_active || !settings.popup_brand_applications_open)) {
      throw new Error('Pop-up market başvuruları şu an kapalı.');
    }

    const slug = await uniqueSlug(input.name);
    const listingFee = settings.listing_fee;

    const { data: brand, error: insertError } = await supabase
      .from('bilgili_brands')
      .insert({
        user_id: userId,
        slug,
        name: input.name.trim(),
        tagline: input.tagline?.trim() || null,
        description: input.description.trim(),
        category: input.category,
        tags: input.tags || [],
        website_url: input.website_url?.trim() || null,
        instagram: input.instagram?.trim() || null,
        linkedin: input.linkedin?.trim() || null,
        twitter: input.twitter?.trim() || null,
        tiktok: input.tiktok?.trim() || null,
        trade_chamber: input.trade_chamber?.trim() || null,
        trade_registry_no: input.trade_registry_no.trim(),
        founder_name: profile
          ? [profile.first_name, profile.last_name].filter(Boolean).join(' ')
          : null,
        founder_member_id: profile?.member_id ?? null,
        show_founder_name: true,
        graduation_year: profile?.graduation_year ?? null,
        faculty: profile?.faculty ?? null,
        department: profile?.department ?? null,
        listing_fee: listingFee,
        popup_market_participant: input.popup_market_participant,
        popup_application_status: input.popup_market_participant ? 'pending' : 'none',
        popup_event_id: input.popup_market_participant ? settings.popup_brand_event_id : null,
        member_offer_title: input.member_offer_title?.trim() || null,
        member_offer_description: input.member_offer_description?.trim() || null,
        member_discount_code: input.member_discount_code?.trim() || null,
        member_offer_valid_until: input.member_offer_valid_until || null,
        payment_status: 'submitted',
        status: 'pending_review',
      })
      .select()
      .single();

    if (insertError) throw insertError;

    let logoUrl: string | null = null;
    let coverUrl: string | null = null;
    let receiptPath: string | null = null;

    if (input.logoFile) {
      logoUrl = await uploadBrandImage('logos', userId, input.logoFile);
    }
    if (input.coverFile) {
      coverUrl = await uploadBrandImage('covers', userId, input.coverFile);
    }
    receiptPath = await uploadReceipt(brand.id, input.receiptFile);

    const { data: updated, error: updateError } = await supabase
      .from('bilgili_brands')
      .update({
        logo_url: logoUrl,
        cover_image_url: coverUrl,
        receipt_file_path: receiptPath,
      })
      .eq('id', brand.id)
      .select()
      .single();

    if (updateError) throw updateError;
    return updated;
  },

  async getAllBrandsForAdmin(
    statusFilter?: string,
    popupFilter?: string,
    options?: { page?: number; pageSize?: number; search?: string }
  ): Promise<{ brands: BilgiliBrand[]; totalCount: number }> {
    const page = options?.page ?? 0;
    const pageSize = options?.pageSize ?? 50;

    let query = supabase
      .from('bilgili_brands')
      .select(ADMIN_BRAND_LIST_COLUMNS, { count: 'exact' })
      .order('created_at', { ascending: false });

    if (statusFilter && statusFilter !== 'all') {
      if (statusFilter === 'popup_pending') {
        query = query.eq('popup_application_status', 'pending');
      } else {
        query = query.eq('status', statusFilter);
      }
    }
    if (popupFilter === 'popup_pending') {
      query = query.eq('popup_application_status', 'pending');
    }
    if (options?.search?.trim()) {
      query = query.ilike('name', `%${options.search.trim()}%`);
    }

    const from = page * pageSize;
    const to = from + pageSize - 1;
    const { data, error, count } = await query.range(from, to);
    if (error) throw error;
    return { brands: (data || []) as BilgiliBrand[], totalCount: count || 0 };
  },

  async getPendingBrandCount(): Promise<number> {
    const { count, error } = await supabase
      .from('bilgili_brands')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'pending_review');
    if (error) throw error;
    return count ?? 0;
  },

  async getPendingPopupCount(): Promise<number> {
    const { count, error } = await supabase
      .from('bilgili_brands')
      .select('id', { count: 'exact', head: true })
      .eq('popup_application_status', 'pending');
    if (error) throw error;
    return count ?? 0;
  },

  async getAdminBrandCounts(): Promise<{
    pending_review: number;
    popup_pending: number;
    approved: number;
    rejected: number;
  }> {
    const [pendingReview, popupPending, approved, rejected] = await Promise.all([
      supabase.from('bilgili_brands').select('id', { count: 'exact', head: true }).eq('status', 'pending_review'),
      supabase.from('bilgili_brands').select('id', { count: 'exact', head: true }).eq('popup_application_status', 'pending'),
      supabase.from('bilgili_brands').select('id', { count: 'exact', head: true }).eq('status', 'approved'),
      supabase.from('bilgili_brands').select('id', { count: 'exact', head: true }).eq('status', 'rejected'),
    ]);
    if (pendingReview.error) throw pendingReview.error;
    if (popupPending.error) throw popupPending.error;
    if (approved.error) throw approved.error;
    if (rejected.error) throw rejected.error;
    return {
      pending_review: pendingReview.count ?? 0,
      popup_pending: popupPending.count ?? 0,
      approved: approved.count ?? 0,
      rejected: rejected.count ?? 0,
    };
  },

  async getUserBrandsForPopup(userId: string): Promise<BilgiliBrand[]> {
    const { data, error } = await supabase
      .from('bilgili_brands')
      .select('*')
      .eq('user_id', userId)
      .in('status', ['approved', 'pending_review'])
      .order('created_at', { ascending: false });
    if (error) throw error;
    return data || [];
  },

  async submitPopupApplication(brandId: string, popupEventId?: string | null): Promise<BilgiliBrand> {
    const settings = await this.getSettings();
    if (!settings.popup_campaign_active || !settings.popup_brand_applications_open) {
      throw new Error('Pop-up market başvuruları şu an kapalı.');
    }

    const { data: brand, error: fetchError } = await supabase
      .from('bilgili_brands')
      .select('*')
      .eq('id', brandId)
      .single();
    if (fetchError) throw fetchError;

    if (brand.status !== 'approved') {
      throw new Error('Pop-up başvurusu için markanızın onaylı olması gerekir.');
    }
    if (brand.popup_application_status === 'approved') {
      throw new Error('Bu marka zaten pop-up market katılımcısı.');
    }
    if (brand.popup_application_status === 'pending') {
      throw new Error('Bu marka için pop-up başvurunuz zaten inceleniyor.');
    }

    const eventId = popupEventId || settings.popup_brand_event_id;

    const baseUpdate = {
      popup_market_participant: true,
      popup_application_status: 'pending' as PopupApplicationStatus,
      popup_event_id: eventId,
    };
    let { data: updated, error } = await supabase
      .from('bilgili_brands')
      .update({ ...baseUpdate, popup_rejection_reason: null })
      .eq('id', brandId)
      .select()
      .single();
    if (error?.code === 'PGRST204' && error.message?.includes('popup_rejection_reason')) {
      ({ data: updated, error } = await supabase
        .from('bilgili_brands')
        .update(baseUpdate)
        .eq('id', brandId)
        .select()
        .single());
    }
    if (error) throw new Error(formatBrandUpdateError(error));
    return updated;
  },

  async approvePopupApplication(brandId: string) {
    const baseUpdate = {
      popup_application_status: 'approved' as PopupApplicationStatus,
      popup_market_participant: true,
    };
    let { error } = await supabase
      .from('bilgili_brands')
      .update({ ...baseUpdate, popup_rejection_reason: null })
      .eq('id', brandId);
    if (error?.code === 'PGRST204' && error.message?.includes('popup_rejection_reason')) {
      ({ error } = await supabase.from('bilgili_brands').update(baseUpdate).eq('id', brandId));
    }
    if (error) throw new Error(formatBrandUpdateError(error));
  },

  async rejectPopupApplication(brandId: string, reason: string) {
    const trimmed = reason.trim() || null;
    const withReasonColumn = {
      popup_application_status: 'rejected' as PopupApplicationStatus,
      popup_market_participant: false,
      popup_rejection_reason: trimmed,
    };
    let { error } = await supabase.from('bilgili_brands').update(withReasonColumn).eq('id', brandId);

    if (error?.code === 'PGRST204' && error.message?.includes('popup_rejection_reason')) {
      ({ error } = await supabase
        .from('bilgili_brands')
        .update({
          popup_application_status: 'rejected' as PopupApplicationStatus,
          popup_market_participant: false,
          admin_notes: trimmed,
        })
        .eq('id', brandId));
    }

    if (error) throw new Error(formatBrandUpdateError(error));
  },

  async linkCampaignEvents(brandEventId: string | null, publicEventId: string | null, userId: string) {
    const settings = await this.getSettings();
    await this.updateSettings(
      {
        popup_brand_event_id: brandEventId,
        popup_public_event_id: publicEventId,
      },
      userId
    );
  },

  async approveBrand(brandId: string, adminId: string, notes?: string) {
    const { error } = await supabase
      .from('bilgili_brands')
      .update({
        status: 'approved',
        payment_status: 'verified',
        approved_by: adminId,
        approved_at: new Date().toISOString(),
        published_at: new Date().toISOString(),
        admin_notes: notes || null,
        rejection_reason: null,
      })
      .eq('id', brandId);
    if (error) throw new Error(formatBrandUpdateError(error));
  },

  async rejectBrand(brandId: string, reason: string) {
    const { error } = await supabase
      .from('bilgili_brands')
      .update({
        status: 'rejected',
        rejection_reason: reason,
      })
      .eq('id', brandId);
    if (error) throw new Error(formatBrandUpdateError(error));
  },

  async verifyPayment(brandId: string, verified: boolean) {
    const { error } = await supabase
      .from('bilgili_brands')
      .update({ payment_status: verified ? 'verified' : 'rejected' })
      .eq('id', brandId);
    if (error) throw new Error(formatBrandUpdateError(error));
  },

  async toggleFeatured(brandId: string, featured: boolean) {
    const { error } = await supabase
      .from('bilgili_brands')
      .update({ is_featured: featured })
      .eq('id', brandId);
    if (error) throw new Error(formatBrandUpdateError(error));
  },

  async suspendBrand(brandId: string) {
    const { error } = await supabase
      .from('bilgili_brands')
      .update({ status: 'suspended' })
      .eq('id', brandId);
    if (error) throw new Error(formatBrandUpdateError(error));
  },

  async getReceiptSignedUrl(path: string): Promise<string | null> {
    const { data, error } = await supabase.storage
      .from('graduation-documents')
      .createSignedUrl(path, 3600);
    if (error) return null;
    return data.signedUrl;
  },

  getCategoryLabel(value: string): string {
    const labels: Record<string, string> = {
      gida: 'Gıda & İçecek',
      moda: 'Moda & Aksesuar',
      teknoloji: 'Teknoloji',
      guzellik: 'Güzellik & Bakım',
      hizmet: 'Hizmet',
      'el-sanatlari': 'El Sanatları & Tasarım',
      saglik: 'Sağlık & Wellness',
      egitim: 'Eğitim',
      diger: 'Diğer',
    };
    return labels[value] || value;
  },

  async getBrandGallery(brandId: string): Promise<BilgiliBrandGalleryItem[]> {
    const { data, error } = await supabase
      .from('bilgili_brand_gallery')
      .select('*')
      .eq('brand_id', brandId)
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: true });
    if (error) throw error;
    return (data || []) as BilgiliBrandGalleryItem[];
  },

  async getBrandGalleryCount(brandId: string): Promise<number> {
    const { count, error } = await supabase
      .from('bilgili_brand_gallery')
      .select('id', { count: 'exact', head: true })
      .eq('brand_id', brandId);
    if (error) throw error;
    return count ?? 0;
  },

  async uploadGalleryImage(
    brandId: string,
    userId: string,
    file: File
  ): Promise<BilgiliBrandGalleryItem> {
    const { data: brand, error: brandError } = await supabase
      .from('bilgili_brands')
      .select('id, user_id, status')
      .eq('id', brandId)
      .eq('user_id', userId)
      .single();
    if (brandError) throw brandError;
    if (brand.status === 'suspended') {
      throw new Error('Askıya alınmış markaya fotoğraf eklenemez.');
    }

    const count = await this.getBrandGalleryCount(brandId);
    if (count >= BRAND_GALLERY_MAX) {
      throw new Error(`En fazla ${BRAND_GALLERY_MAX} fotoğraf yükleyebilirsiniz.`);
    }

    const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
    const randomStr = Math.random().toString(36).slice(2, 10);
    const storagePath = `brands/gallery/${brandId}/${Date.now()}-${randomStr}.${ext}`;

    const { error: uploadError } = await supabase.storage.from('images').upload(storagePath, file, {
      cacheControl: '3600',
      upsert: false,
    });
    if (uploadError) throw uploadError;

    const { data: urlData } = supabase.storage.from('images').getPublicUrl(storagePath);

    const { data, error } = await supabase
      .from('bilgili_brand_gallery')
      .insert({
        brand_id: brandId,
        image_url: urlData.publicUrl,
        storage_path: storagePath,
        sort_order: count,
      })
      .select('*')
      .single();
    if (error) throw error;
    return data as BilgiliBrandGalleryItem;
  },

  async deleteGalleryImage(brandId: string, userId: string, imageId: string): Promise<void> {
    const { data: brand, error: brandError } = await supabase
      .from('bilgili_brands')
      .select('id')
      .eq('id', brandId)
      .eq('user_id', userId)
      .single();
    if (brandError) throw brandError;

    const { data: image, error: imageError } = await supabase
      .from('bilgili_brand_gallery')
      .select('*')
      .eq('id', imageId)
      .eq('brand_id', brandId)
      .single();
    if (imageError) throw imageError;

    if (image.storage_path) {
      await supabase.storage.from('images').remove([image.storage_path]);
    }

    const { error: deleteError } = await supabase
      .from('bilgili_brand_gallery')
      .delete()
      .eq('id', imageId)
      .eq('brand_id', brandId);
    if (deleteError) throw deleteError;
  },
};
