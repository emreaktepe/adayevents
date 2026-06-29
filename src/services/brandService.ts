import { supabase } from '../lib/supabase';
import { slugifyBrandName } from '../utils/brandShuffle';
import {
  fetchLegacySettings,
  fetchPopupAppsByBrand,
  fetchPrimaryCampaigns,
  mapBrandToBilgili,
  mapPlatformToBilgiliSettings,
  resolvePopupEventId,
  shouldShowFounderName,
  stripMemberOffers,
  toBilgiliGallery,
} from './brandLegacyCompat';
import type { BilgiliBrand, BilgiliBrandGalleryItem, BilgiliBrandPublic, BilgiliBrandSettings } from '../types/bilgiliBrand';
import { eventService } from './eventService';
import {
  Brand,
  BrandApplicationInput,
  BrandCampaign,
  BrandGalleryItem,
  BrandOwnerUpdateInput,
  BrandPendingReview,
  BrandProduct,
  BrandPublic,
  BrandSalesChannel,
  BRAND_GALLERY_MAX,
  BRAND_CATEGORIES,
} from '../types/brand';
import { settingsService } from './settingsService';

const PUBLIC_COLUMNS = `
  id, user_id, slug, name, tagline, description, logo_url, cover_image_url,
  category, tags, website_url, instagram, linkedin, twitter, tiktok,
  trade_chamber, founder_name, show_founder_name,
  listing_fee, payment_status, status, is_featured, view_count,
  created_at, updated_at, published_at
`;

const ADMIN_EXTRA = `trade_registry_no, admin_notes, receipt_file_path, rejection_reason, approved_by, approved_at`;

async function uploadBrandImage(folder: 'logos' | 'covers', userId: string, file: File): Promise<string> {
  const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
  const path = `brands/${folder}/${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error } = await supabase.storage.from('brand-assets').upload(path, file, {
    cacheControl: '3600',
    upsert: false,
    contentType: file.type || `image/${ext === 'jpg' ? 'jpeg' : ext}`,
  });
  if (error) {
    throw new Error(
      error.message.includes('Bucket not found')
        ? 'brand-assets bucket bulunamadı. Supabase\'de 002_storage_policies.sql çalıştırın.'
        : `Görsel yüklenemedi: ${error.message}`
    );
  }
  const { data } = supabase.storage.from('brand-assets').getPublicUrl(path);
  return data.publicUrl;
}

async function uploadReceipt(brandId: string, file: File): Promise<string> {
  const ext = file.name.split('.').pop()?.toLowerCase() || 'pdf';
  const path = `brand-receipts/${brandId}/${Date.now()}.${ext}`;
  const { error } = await supabase.storage.from('receipts').upload(path, file, {
    cacheControl: '3600',
    upsert: false,
    contentType: file.type || (ext === 'pdf' ? 'application/pdf' : `image/${ext}`),
  });
  if (error) {
    throw new Error(
      error.message.includes('Bucket not found')
        ? 'receipts bucket bulunamadı. Supabase\'de 002_storage_policies.sql çalıştırın.'
        : `Dekont yüklenemedi: ${error.message}`
    );
  }
  return path;
}

async function uniqueSlug(baseName: string): Promise<string> {
  let slug = slugifyBrandName(baseName);
  if (!slug) slug = `marka-${Date.now()}`;
  const { data } = await supabase.from('brands').select('slug').like('slug', `${slug}%`);
  const existing = new Set((data || []).map((r) => r.slug));
  if (!existing.has(slug)) return slug;
  let n = 2;
  while (existing.has(`${slug}-${n}`)) n++;
  return `${slug}-${n}`;
}

function stripSensitive(row: Record<string, unknown>, isAdmin: boolean): BrandPublic {
  const copy = { ...row } as BrandPublic;
  if (!isAdmin) {
    delete (copy as Record<string, unknown>).trade_registry_no;
    delete (copy as Record<string, unknown>).admin_notes;
    delete (copy as Record<string, unknown>).receipt_file_path;
  }
  if (copy.show_founder_name === false) {
    copy.founder_name = null;
  }
  return copy;
}

export { shouldShowFounderName };

export const brandService = {
  getSettings: () => settingsService.getSettings(),

  getCategoryLabel(category: string): string {
    return BRAND_CATEGORIES.find((c) => c.value === category)?.label || category;
  },

  async getApprovedBrands(isAdmin = false): Promise<BrandPublic[]> {
    const { data, error } = await supabase
      .from('brands')
      .select(PUBLIC_COLUMNS)
      .eq('status', 'approved')
      .order('created_at', { ascending: false });
    if (error) throw error;
    return (data || []).map((row) => stripSensitive(row as Record<string, unknown>, isAdmin));
  },

  async getBrandBySlug(
    slug: string,
    isAdminOrOptions?: boolean | { isMember?: boolean; isAdmin?: boolean }
  ): Promise<Brand | BilgiliBrand | null> {
    const isAdmin = typeof isAdminOrOptions === 'boolean' ? isAdminOrOptions : !!isAdminOrOptions?.isAdmin;
    const isMember = typeof isAdminOrOptions === 'object' ? !!isAdminOrOptions?.isMember : false;
    const legacyMode = typeof isAdminOrOptions === 'object';

    const cols = isAdmin ? `${PUBLIC_COLUMNS}, ${ADMIN_EXTRA}` : PUBLIC_COLUMNS;
    const { data, error } = await supabase.from('brands').select(cols).eq('slug', slug).maybeSingle();
    if (error) throw error;
    if (!data) return null;
    const brand = data as Brand;
    if (brand.status !== 'approved' && !isAdmin && !legacyMode) return null;

    if (legacyMode) {
      const settings = await settingsService.getSettings();
      const popupMap = await fetchPopupAppsByBrand(resolvePopupEventId(settings));
      const campaigns = await fetchPrimaryCampaigns([brand.id]);
      return mapBrandToBilgili(brand, {
        popupApp: popupMap.get(brand.id) || null,
        campaign: campaigns.get(brand.id) || null,
        isMember,
        isAdmin,
      });
    }

    return stripSensitive(brand as unknown as Record<string, unknown>, isAdmin) as Brand;
  },

  async getMyBrands(userId: string): Promise<Brand[]> {
    const { data, error } = await supabase
      .from('brands')
      .select(`${PUBLIC_COLUMNS}, ${ADMIN_EXTRA}`)
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    if (error) throw error;
    return (data || []) as Brand[];
  },

  async getPendingBrands(): Promise<Brand[]> {
    const { data, error } = await supabase
      .from('brands')
      .select(`${PUBLIC_COLUMNS}, ${ADMIN_EXTRA}`)
      .eq('status', 'pending_review')
      .order('created_at', { ascending: true });
    if (error) throw error;
    return (data || []) as Brand[];
  },

  async getPendingBrandsForReview(): Promise<BrandPendingReview[]> {
    const brands = await brandService.getPendingBrands();
    if (brands.length === 0) return [];

    const userIds = brands.map((b) => b.user_id);
    const [{ data: members }, { data: users }] = await Promise.all([
      supabase.from('members').select('user_id, full_name, phone').in('user_id', userIds),
      supabase.from('users').select('id, email').in('id', userIds),
    ]);

    const memberMap = new Map((members || []).map((m) => [m.user_id, m]));
    const userMap = new Map((users || []).map((u) => [u.id, u]));

    return brands.map((brand) => {
      const member = memberMap.get(brand.user_id);
      const user = userMap.get(brand.user_id);
      return {
        ...brand,
        applicant: {
          email: user?.email || '—',
          full_name: member?.full_name ?? null,
          phone: member?.phone ?? null,
        },
      };
    });
  },

  async getReceiptSignedUrl(path: string): Promise<string> {
    const { data, error } = await supabase.storage.from('receipts').createSignedUrl(path, 3600);
    if (error) throw new Error('Dekont görüntülenemedi.');
    return data.signedUrl;
  },

  async incrementViewCount(slug: string): Promise<void> {
    await supabase.rpc('increment_brand_view_count', { brand_slug: slug });
  },

  async submitApplication(userId: string, input: BrandApplicationInput): Promise<Brand> {
    const settings = await settingsService.getSettings();
    if (!settings.brand_applications_open) throw new Error('Marka başvuruları şu an kapalı.');

    const paymentRequired = settings.brand_listing_fee_enabled;
    if (paymentRequired && !input.receiptFile) {
      throw new Error('Ödeme dekontu yüklemeniz gerekiyor.');
    }

    const { data: existingPendingList } = await supabase
      .from('brands')
      .select('id')
      .eq('user_id', userId)
      .eq('status', 'pending_review')
      .order('created_at', { ascending: false });

    const existingPending = existingPendingList?.[0] ?? null;

    // Upload görseller önce — DB kaydı oluşmadan hata alınırsa orphan kayıt kalmaz
    let logoUrl: string | null = null;
    let coverUrl: string | null = null;
    try {
      if (input.logoFile) logoUrl = await uploadBrandImage('logos', userId, input.logoFile);
      if (input.coverFile) coverUrl = await uploadBrandImage('covers', userId, input.coverFile);
    } catch (uploadErr) {
      throw uploadErr instanceof Error ? uploadErr : new Error('Görsel yüklenemedi.');
    }

    const brandFields = {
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
      trade_registry_no: input.trade_registry_no?.trim() || null,
      founder_name: input.founder_name?.trim() || null,
      listing_fee: paymentRequired ? settings.brand_listing_fee : null,
      payment_status: paymentRequired ? 'submitted' : 'not_required',
      status: 'pending_review' as const,
      logo_url: logoUrl,
      cover_image_url: coverUrl,
    };

    let brand: Brand;

    if (existingPending) {
      const { data, error } = await supabase
        .from('brands')
        .update(brandFields)
        .eq('id', existingPending.id)
        .eq('user_id', userId)
        .select()
        .single();
      if (error) throw error;
      brand = data as Brand;
    } else {
      const slug = await uniqueSlug(input.name);
      const { data, error } = await supabase
        .from('brands')
        .insert({ user_id: userId, slug, ...brandFields })
        .select()
        .single();
      if (error) throw error;
      brand = data as Brand;
    }

    try {
      let receiptPath = brand.receipt_file_path;
      if (paymentRequired && input.receiptFile) {
        receiptPath = await uploadReceipt(brand.id, input.receiptFile);
      }

      if (receiptPath && receiptPath !== brand.receipt_file_path) {
        const { data: updated, error: updErr } = await supabase
          .from('brands')
          .update({ receipt_file_path: receiptPath })
          .eq('id', brand.id)
          .select()
          .single();
        if (updErr) throw updErr;
        return updated as Brand;
      }

      return brand;
    } catch (err) {
      // Dekont yüklemesi başarısızsa yeni oluşturulan kaydı temizle (retry'da update kullanılır)
      if (!existingPending) {
        await supabase.from('brands').delete().eq('id', brand.id);
      }
      throw err instanceof Error ? err : new Error('Başvuru tamamlanamadı.');
    }
  },

  async approveBrand(brandId: string, adminId: string): Promise<void> {
    const { error } = await supabase
      .from('brands')
      .update({
        status: 'approved',
        approved_by: adminId,
        approved_at: new Date().toISOString(),
        published_at: new Date().toISOString(),
      })
      .eq('id', brandId);
    if (error) throw error;
  },

  async rejectBrand(brandId: string, reason: string): Promise<void> {
    const { error } = await supabase
      .from('brands')
      .update({ status: 'rejected', rejection_reason: reason })
      .eq('id', brandId);
    if (error) throw error;
  },

  async updateBrand(brandId: string, userId: string, input: BrandOwnerUpdateInput): Promise<Brand> {
    const updates: Record<string, unknown> = {};
    if (input.name !== undefined) updates.name = input.name.trim();
    if (input.tagline !== undefined) updates.tagline = input.tagline?.trim() || null;
    if (input.description !== undefined) updates.description = input.description.trim();
    if (input.category !== undefined) updates.category = input.category;
    if (input.website_url !== undefined) updates.website_url = input.website_url?.trim() || null;
    if (input.instagram !== undefined) updates.instagram = input.instagram?.trim() || null;
    if (input.linkedin !== undefined) updates.linkedin = input.linkedin?.trim() || null;
    if (input.twitter !== undefined) updates.twitter = input.twitter?.trim() || null;
    if (input.tiktok !== undefined) updates.tiktok = input.tiktok?.trim() || null;
    if (input.trade_chamber !== undefined) updates.trade_chamber = input.trade_chamber?.trim() || null;
    if (input.trade_registry_no !== undefined) updates.trade_registry_no = input.trade_registry_no?.trim() || null;
    if (input.founder_name !== undefined) updates.founder_name = input.founder_name?.trim() || null;
    if (input.show_founder_name !== undefined) updates.show_founder_name = input.show_founder_name;
    if (input.resubmit) {
      updates.status = 'pending_review';
      updates.rejection_reason = null;
    }

    if (input.logoFile) updates.logo_url = await uploadBrandImage('logos', userId, input.logoFile);
    if (input.coverFile) updates.cover_image_url = await uploadBrandImage('covers', userId, input.coverFile);

    const { data, error } = await supabase
      .from('brands')
      .update(updates)
      .eq('id', brandId)
      .eq('user_id', userId)
      .select()
      .single();
    if (error) throw error;
    return data as Brand;
  },

  // Gallery
  async getGallery(brandId: string): Promise<BrandGalleryItem[]> {
    const { data, error } = await supabase
      .from('brand_gallery')
      .select('*')
      .eq('brand_id', brandId)
      .order('sort_order');
    if (error) throw error;
    return (data || []) as BrandGalleryItem[];
  },

  async getGalleryCount(brandId: string): Promise<number> {
    const { count, error } = await supabase
      .from('brand_gallery')
      .select('id', { count: 'exact', head: true })
      .eq('brand_id', brandId);
    if (error) throw error;
    return count ?? 0;
  },

  async uploadGalleryImage(brandId: string, userId: string, file: File): Promise<BrandGalleryItem> {
    const { data: brand, error: brandError } = await supabase
      .from('brands')
      .select('id, user_id, status')
      .eq('id', brandId)
      .eq('user_id', userId)
      .single();
    if (brandError) throw brandError;
    if (brand.status === 'suspended') {
      throw new Error('Askıya alınmış markaya fotoğraf eklenemez.');
    }

    const count = await brandService.getGalleryCount(brandId);
    if (count >= BRAND_GALLERY_MAX) {
      throw new Error(`En fazla ${BRAND_GALLERY_MAX} fotoğraf yükleyebilirsiniz.`);
    }

    const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
    const path = `brands/gallery/${userId}/${brandId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const { error: uploadError } = await supabase.storage.from('brand-assets').upload(path, file, {
      cacheControl: '3600',
      upsert: false,
      contentType: file.type || `image/${ext === 'jpg' ? 'jpeg' : ext}`,
    });
    if (uploadError) {
      throw new Error(
        uploadError.message.includes('Bucket not found')
          ? 'brand-assets bucket bulunamadı. Supabase\'de 002_storage_policies.sql çalıştırın.'
          : `Fotoğraf yüklenemedi: ${uploadError.message}`
      );
    }

    const { data: urlData } = supabase.storage.from('brand-assets').getPublicUrl(path);
    const { data, error } = await supabase
      .from('brand_gallery')
      .insert({
        brand_id: brandId,
        image_url: urlData.publicUrl,
        storage_path: path,
        sort_order: count,
      })
      .select('*')
      .single();
    if (error) throw error;
    return data as BrandGalleryItem;
  },

  async deleteGalleryImage(brandId: string, userId: string, imageId: string): Promise<void> {
    const { data: brand, error: brandError } = await supabase
      .from('brands')
      .select('id')
      .eq('id', brandId)
      .eq('user_id', userId)
      .single();
    if (brandError) throw brandError;

    const { data: image, error: imageError } = await supabase
      .from('brand_gallery')
      .select('*')
      .eq('id', imageId)
      .eq('brand_id', brandId)
      .single();
    if (imageError) throw imageError;

    await supabase.storage.from('brand-assets').remove([image.storage_path]);
    const { error } = await supabase.from('brand_gallery').delete().eq('id', imageId);
    if (error) throw error;
  },

  async uploadProductImage(brandId: string, userId: string, file: File): Promise<string> {
    const { data: brand, error: brandError } = await supabase
      .from('brands')
      .select('id, user_id, status')
      .eq('id', brandId)
      .eq('user_id', userId)
      .single();
    if (brandError) throw brandError;
    if (brand.status === 'suspended') {
      throw new Error('Askıya alınmış markaya ürün görseli eklenemez.');
    }

    const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
    const path = `brands/products/${userId}/${brandId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const { error: uploadError } = await supabase.storage.from('brand-assets').upload(path, file, {
      cacheControl: '3600',
      upsert: false,
      contentType: file.type || `image/${ext === 'jpg' ? 'jpeg' : ext}`,
    });
    if (uploadError) {
      throw new Error(
        uploadError.message.includes('Bucket not found')
          ? 'brand-assets bucket bulunamadı. Supabase\'de 002_storage_policies.sql çalıştırın.'
          : `Görsel yüklenemedi: ${uploadError.message}`
      );
    }

    const { data: urlData } = supabase.storage.from('brand-assets').getPublicUrl(path);
    return urlData.publicUrl;
  },

  // Products
  async getProducts(brandId: string): Promise<BrandProduct[]> {
    const { data, error } = await supabase
      .from('brand_products')
      .select('*')
      .eq('brand_id', brandId)
      .eq('is_active', true)
      .order('sort_order');
    if (error) throw error;
    return (data || []) as BrandProduct[];
  },

  async upsertProduct(brandId: string, product: Partial<BrandProduct> & { title: string }): Promise<BrandProduct> {
    if (product.id) {
      const { data, error } = await supabase
        .from('brand_products')
        .update(product)
        .eq('id', product.id)
        .eq('brand_id', brandId)
        .select()
        .single();
      if (error) throw error;
      return data as BrandProduct;
    }
    const { data, error } = await supabase
      .from('brand_products')
      .insert({ ...product, brand_id: brandId })
      .select()
      .single();
    if (error) throw error;
    return data as BrandProduct;
  },

  async deleteProduct(productId: string, brandId: string): Promise<void> {
    const { error } = await supabase.from('brand_products').delete().eq('id', productId).eq('brand_id', brandId);
    if (error) throw error;
  },

  // Sales channels
  async getSalesChannels(brandId: string): Promise<BrandSalesChannel[]> {
    const { data, error } = await supabase
      .from('brand_sales_channels')
      .select('*')
      .eq('brand_id', brandId)
      .order('sort_order');
    if (error) throw error;
    return (data || []) as BrandSalesChannel[];
  },

  async upsertSalesChannel(
    brandId: string,
    channel: Partial<BrandSalesChannel> & { label: string; url: string }
  ): Promise<BrandSalesChannel> {
    if (channel.id) {
      const { data, error } = await supabase
        .from('brand_sales_channels')
        .update(channel)
        .eq('id', channel.id)
        .select()
        .single();
      if (error) throw error;
      return data as BrandSalesChannel;
    }
    const { data, error } = await supabase
      .from('brand_sales_channels')
      .insert({ ...channel, brand_id: brandId })
      .select()
      .single();
    if (error) throw error;
    return data as BrandSalesChannel;
  },

  async deleteSalesChannel(channelId: string): Promise<void> {
    const { error } = await supabase.from('brand_sales_channels').delete().eq('id', channelId);
    if (error) throw error;
  },

  // Campaigns
  async getCampaigns(brandId: string, isMember: boolean): Promise<BrandCampaign[]> {
    let query = supabase.from('brand_campaigns').select('*').eq('brand_id', brandId).eq('status', 'active');
    const { data, error } = await query.order('created_at', { ascending: false });
    if (error) throw error;
    return ((data || []) as BrandCampaign[]).filter(
      (c) => c.visibility === 'public' || isMember
    );
  },

  async upsertCampaign(brandId: string, campaign: Partial<BrandCampaign> & { title: string }): Promise<BrandCampaign> {
    if (campaign.id) {
      const { data, error } = await supabase
        .from('brand_campaigns')
        .update(campaign)
        .eq('id', campaign.id)
        .select()
        .single();
      if (error) throw error;
      return data as BrandCampaign;
    }
    const { data, error } = await supabase
      .from('brand_campaigns')
      .insert({ ...campaign, brand_id: brandId, status: campaign.status || 'active' })
      .select()
      .single();
    if (error) throw error;
    return data as BrandCampaign;
  },

  async deleteCampaign(campaignId: string): Promise<void> {
    const { error } = await supabase.from('brand_campaigns').delete().eq('id', campaignId);
    if (error) throw error;
  },

  // --- Legacy Bilgili Markalar API (UI uyumluluğu) ---
  async getLegacySettings(): Promise<BilgiliBrandSettings> {
    return fetchLegacySettings();
  },

  async getApprovedBrandsLegacy(options: { isMember: boolean; isAdmin?: boolean }): Promise<BilgiliBrandPublic[]> {
    const { data, error } = await supabase
      .from('brands')
      .select(PUBLIC_COLUMNS)
      .eq('status', 'approved')
      .order('created_at', { ascending: false });
    if (error) throw error;

    const settings = await settingsService.getSettings();
    const popupMap = await fetchPopupAppsByBrand(resolvePopupEventId(settings));
    const brandIds = (data || []).map((b) => b.id);
    const campaigns = await fetchPrimaryCampaigns(brandIds);

    return (data || []).map((row) => {
      const enriched = mapBrandToBilgili(row as Brand, {
        popupApp: popupMap.get(row.id) || null,
        campaign: campaigns.get(row.id) || null,
        isMember: options.isMember,
        isAdmin: options.isAdmin,
      });
      if (!options.isMember && !options.isAdmin) return stripMemberOffers(enriched);
      return enriched as BilgiliBrandPublic;
    });
  },

  async getBrandGallery(brandId: string): Promise<BilgiliBrandGalleryItem[]> {
    const items = await brandService.getGallery(brandId);
    return toBilgiliGallery(items);
  },

  async getUserBrandsForPopup(userId: string): Promise<BilgiliBrand[]> {
    const brands = await brandService.getMyBrands(userId);
    const settings = await settingsService.getSettings();
    const popupMap = await fetchPopupAppsByBrand(resolvePopupEventId(settings));
    return brands.map((b) =>
      mapBrandToBilgili(b, { popupApp: popupMap.get(b.id) || null, isMember: true })
    );
  },

  async submitPopupApplication(brandId: string, userId: string): Promise<void> {
    const settings = await settingsService.getSettings();
    const popupEventId = settings.popup_brand_event_id || settings.active_popup_event_id;
    if (!popupEventId) {
      throw new Error('Pop-up market kampanyası şu an aktif değil.');
    }
    const { data: event } = await supabase
      .from('events')
      .select('brand_applications_open, status')
      .eq('id', popupEventId)
      .maybeSingle();
    if (!event?.brand_applications_open || event.status !== 'published') {
      throw new Error('Pop-up marka başvuruları kapalı.');
    }
    const { data: brand } = await supabase.from('brands').select('status, user_id').eq('id', brandId).maybeSingle();
    if (!brand || brand.user_id !== userId) throw new Error('Marka bulunamadı.');
    if (brand.status !== 'approved') throw new Error('Pop-up başvurusu için markanızın onaylı olması gerekir.');

    const existing = await eventService.getMyBrandApplications(userId);
    const dup = existing.find((a) => a.brand_id === brandId && a.event_id === popupEventId);
    if (dup) throw new Error('Bu marka için zaten pop-up başvurusu yapılmış.');

    await eventService.applyBrandToEvent(popupEventId, brandId, userId);
  },

  mapLegacySettings: mapPlatformToBilgiliSettings,

  // --- Admin brand management ---
  async getAllBrandsForAdmin(
    statusFilter?: string,
    _popupFilter?: string,
    options?: { page?: number; pageSize?: number; search?: string }
  ): Promise<{ brands: BilgiliBrand[]; totalCount: number }> {
    const page = options?.page ?? 0;
    const pageSize = options?.pageSize ?? 50;
    const settings = await settingsService.getSettings();
    const popupEventId = settings.popup_brand_event_id || settings.active_popup_event_id;

    if (statusFilter === 'popup_pending') {
      if (!popupEventId) return { brands: [], totalCount: 0 };
      const { data: apps, error: appErr } = await supabase
        .from('event_brand_applications')
        .select('brand_id')
        .eq('event_id', popupEventId)
        .eq('status', 'pending');
      if (appErr) throw appErr;
      const brandIds = (apps || []).map((a) => a.brand_id);
      if (brandIds.length === 0) return { brands: [], totalCount: 0 };

      let query = supabase
        .from('brands')
        .select(`${PUBLIC_COLUMNS}, ${ADMIN_EXTRA}`, { count: 'exact' })
        .in('id', brandIds)
        .order('created_at', { ascending: false });
      if (options?.search?.trim()) query = query.ilike('name', `%${options.search.trim()}%`);
      const from = page * pageSize;
      const { data, error, count } = await query.range(from, from + pageSize - 1);
      if (error) throw error;
      const popupMap = await fetchPopupAppsByBrand(popupEventId);
      const brands = (data || []).map((row) =>
        mapBrandToBilgili(row as Brand, { popupApp: popupMap.get(row.id) || null, isAdmin: true })
      );
      return { brands, totalCount: count || 0 };
    }

    let query = supabase
      .from('brands')
      .select(`${PUBLIC_COLUMNS}, ${ADMIN_EXTRA}`, { count: 'exact' })
      .order('created_at', { ascending: false });

    if (statusFilter && statusFilter !== 'all') {
      query = query.eq('status', statusFilter);
    }
    if (options?.search?.trim()) {
      query = query.ilike('name', `%${options.search.trim()}%`);
    }

    const from = page * pageSize;
    const { data, error, count } = await query.range(from, from + pageSize - 1);
    if (error) throw error;

    const popupMap = popupEventId ? await fetchPopupAppsByBrand(popupEventId) : new Map();
    const brands = (data || []).map((row) =>
      mapBrandToBilgili(row as Brand, { popupApp: popupMap.get(row.id) || null, isAdmin: true })
    );
    return { brands, totalCount: count || 0 };
  },

  async getAdminBrandCounts(): Promise<{
    pending_review: number;
    popup_pending: number;
    approved: number;
    rejected: number;
  }> {
    const settings = await settingsService.getSettings();
    const popupEventId = settings.popup_brand_event_id || settings.active_popup_event_id;

    const [pendingReview, approved, rejected, popupPending] = await Promise.all([
      supabase.from('brands').select('id', { count: 'exact', head: true }).eq('status', 'pending_review'),
      supabase.from('brands').select('id', { count: 'exact', head: true }).eq('status', 'approved'),
      supabase.from('brands').select('id', { count: 'exact', head: true }).eq('status', 'rejected'),
      popupEventId
        ? supabase
            .from('event_brand_applications')
            .select('id', { count: 'exact', head: true })
            .eq('event_id', popupEventId)
            .eq('status', 'pending')
        : Promise.resolve({ count: 0, error: null }),
    ]);

    if (pendingReview.error) throw pendingReview.error;
    if (approved.error) throw approved.error;
    if (rejected.error) throw rejected.error;
    if (popupPending.error) throw popupPending.error;

    return {
      pending_review: pendingReview.count ?? 0,
      popup_pending: popupPending.count ?? 0,
      approved: approved.count ?? 0,
      rejected: rejected.count ?? 0,
    };
  },

  async getPendingPopupCount(): Promise<number> {
    const counts = await brandService.getAdminBrandCounts();
    return counts.popup_pending;
  },

  async approvePopupApplication(brandId: string): Promise<void> {
    const settings = await settingsService.getSettings();
    const eventId = settings.popup_brand_event_id || settings.active_popup_event_id;
    if (!eventId) throw new Error('Pop-up etkinliği tanımlı değil.');
    const { data, error } = await supabase
      .from('event_brand_applications')
      .select('id')
      .eq('brand_id', brandId)
      .eq('event_id', eventId)
      .eq('status', 'pending')
      .maybeSingle();
    if (error || !data) throw new Error('Pop-up başvurusu bulunamadı.');
    await eventService.updateBrandApplicationStatus(data.id, 'approved');
  },

  async rejectPopupApplication(brandId: string, reason: string): Promise<void> {
    const settings = await settingsService.getSettings();
    const eventId = settings.popup_brand_event_id || settings.active_popup_event_id;
    if (!eventId) throw new Error('Pop-up etkinliği tanımlı değil.');
    const { data, error } = await supabase
      .from('event_brand_applications')
      .select('id')
      .eq('brand_id', brandId)
      .eq('event_id', eventId)
      .eq('status', 'pending')
      .maybeSingle();
    if (error || !data) throw new Error('Pop-up başvurusu bulunamadı.');
    await eventService.updateBrandApplicationStatus(data.id, 'rejected', reason);
  },

  async verifyPayment(brandId: string, verified: boolean): Promise<void> {
    const { error } = await supabase
      .from('brands')
      .update({ payment_status: verified ? 'verified' : 'rejected' })
      .eq('id', brandId);
    if (error) throw error;
  },

  async toggleFeatured(brandId: string, featured: boolean): Promise<void> {
    const { error } = await supabase.from('brands').update({ is_featured: featured }).eq('id', brandId);
    if (error) throw error;
  },

  async updateBrandSettings(partial: Partial<BilgiliBrandSettings>, userId: string): Promise<BilgiliBrandSettings> {
    const { popupMarketService } = await import('./popupMarketService');
    return popupMarketService.saveCampaignSettings(userId, partial, false);
  },

  updateSettings(partial: Partial<BilgiliBrandSettings>, userId: string): Promise<BilgiliBrandSettings> {
    return brandService.updateBrandSettings(partial, userId);
  },
};
