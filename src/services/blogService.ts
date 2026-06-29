import { supabase } from '../lib/supabase';
import { slugifyBrandName } from '../utils/brandShuffle';
import type { BlogPost, BlogPostInput } from '../types/blog';

type SupabaseError = { code?: string; message?: string; details?: string };

function isBlogTableMissing(error: SupabaseError | null): boolean {
  if (!error) return false;
  const msg = `${error.message || ''} ${error.details || ''}`.toLowerCase();
  return (
    error.code === 'PGRST205' ||
    error.code === '42P01' ||
    (msg.includes('blog_posts') && (msg.includes('schema cache') || msg.includes('does not exist')))
  );
}

let warnedMissingTable = false;

function warnMissingBlogTable(): void {
  if (warnedMissingTable) return;
  warnedMissingTable = true;
  console.warn(
    '[blog] blog_posts tablosu bulunamadı. Supabase SQL Editor\'de supabase/migrations/007_blog_platform.sql dosyasını çalıştırın.'
  );
}

function formatBlogError(error: SupabaseError): Error {
  const msg = error.message || '';
  if (error.code === '42501' || msg.toLowerCase().includes('row-level security')) {
    return new Error(
      'Blog kaydedilemedi: yetki hatası. Giriş yaptığınızdan emin olun ve Supabase\'de 007_blog_platform.sql migration\'ını çalıştırın.'
    );
  }
  if (error.code === '23503') {
    return new Error(
      'Blog kaydedilemedi: kullanıcı profili eksik. Çıkış yapıp tekrar giriş yapın veya admin ile iletişime geçin.'
    );
  }
  if (isBlogTableMissing(error)) {
    warnMissingBlogTable();
    return new Error(
      'Blog tablosu henüz oluşturulmamış. Supabase SQL Editor\'de 007_blog_platform.sql dosyasını çalıştırın.'
    );
  }
  return new Error(msg || 'Blog işlemi başarısız.');
}

function resolveImageContentType(file: File, ext: string): string {
  const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
  if (file.type && allowed.includes(file.type)) return file.type;
  if (ext === 'png') return 'image/png';
  if (ext === 'webp') return 'image/webp';
  if (ext === 'gif') return 'image/gif';
  return 'image/jpeg';
}

async function uniqueSlug(title: string): Promise<string> {
  let slug = slugifyBrandName(title);
  if (!slug) slug = `yazi-${Date.now()}`;
  const { data, error } = await supabase.from('blog_posts').select('slug').like('slug', `${slug}%`);
  if (error && isBlogTableMissing(error)) {
    warnMissingBlogTable();
    return slug;
  }
  if (error) throw error;
  const existing = new Set((data || []).map((r) => r.slug));
  if (!existing.has(slug)) return slug;
  let n = 2;
  while (existing.has(`${slug}-${n}`)) n++;
  return `${slug}-${n}`;
}

export const blogService = {
  async getPostById(id: string): Promise<BlogPost | null> {
    const { data, error } = await supabase.from('blog_posts').select('*').eq('id', id).maybeSingle();
    if (error) {
      if (isBlogTableMissing(error)) {
        warnMissingBlogTable();
        return null;
      }
      throw error;
    }
    return (data as BlogPost) || null;
  },

  async getPublishedPosts(limit?: number): Promise<BlogPost[]> {
    let query = supabase
      .from('blog_posts')
      .select('*')
      .eq('status', 'published')
      .order('featured', { ascending: false })
      .order('published_at', { ascending: false });
    if (limit) query = query.limit(limit);
    const { data, error } = await query;
    if (error) {
      if (isBlogTableMissing(error)) {
        warnMissingBlogTable();
        return [];
      }
      throw error;
    }
    return (data || []) as BlogPost[];
  },

  async getPostBySlug(slug: string): Promise<BlogPost | null> {
    let { data, error } = await supabase.from('blog_posts').select('*').eq('slug', slug).maybeSingle();
    if (error) {
      if (isBlogTableMissing(error)) {
        warnMissingBlogTable();
        return null;
      }
      throw error;
    }
    if (!data) {
      const byId = await supabase.from('blog_posts').select('*').eq('id', slug).maybeSingle();
      if (byId.error) {
        if (isBlogTableMissing(byId.error)) {
          warnMissingBlogTable();
          return null;
        }
        throw byId.error;
      }
      data = byId.data;
    }
    return (data as BlogPost) || null;
  },

  async incrementViews(slug: string): Promise<void> {
    const { error } = await supabase.rpc('increment_blog_views', { post_slug: slug });
    if (error) {
      const post = await this.getPostBySlug(slug);
      if (post?.status === 'published') {
        await supabase.from('blog_posts').update({ views: (post.views || 0) + 1 }).eq('id', post.id);
      }
    }
  },

  async getMyPosts(userId: string): Promise<BlogPost[]> {
    const { data, error } = await supabase
      .from('blog_posts')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    if (error) {
      if (isBlogTableMissing(error)) {
        warnMissingBlogTable();
        return [];
      }
      throw error;
    }
    return (data || []) as BlogPost[];
  },

  async getAllPostsForAdmin(): Promise<BlogPost[]> {
    const { data, error } = await supabase
      .from('blog_posts')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) {
      if (isBlogTableMissing(error)) {
        warnMissingBlogTable();
        return [];
      }
      throw error;
    }
    return (data || []) as BlogPost[];
  },

  async createPost(userId: string, authorName: string, input: BlogPostInput): Promise<BlogPost> {
    const { data: authData } = await supabase.auth.getUser();
    const authUserId = authData.user?.id;
    if (!authUserId || authUserId !== userId) {
      throw new Error('Oturum geçersiz. Lütfen çıkış yapıp tekrar giriş yapın.');
    }

    const slug = await uniqueSlug(input.title);
    const { data, error } = await supabase
      .from('blog_posts')
      .insert({
        user_id: authUserId,
        author_name: authorName,
        slug,
        title: input.title,
        summary: input.summary,
        content: input.content,
        category: input.category,
        status: input.status,
        featured: input.featured ?? false,
        image_url: input.image_url || null,
        tags: input.tags || [],
        published_at: input.status === 'published' ? new Date().toISOString() : null,
      })
      .select()
      .single();
    if (error) throw formatBlogError(error);
    return data as BlogPost;
  },

  async updatePost(postId: string, input: Partial<BlogPostInput>): Promise<BlogPost> {
    const updates: Record<string, unknown> = { ...input };
    if (input.title) {
      updates.slug = await uniqueSlug(input.title);
    }
    if (input.status === 'published') {
      updates.published_at = new Date().toISOString();
    }
    const { data, error } = await supabase
      .from('blog_posts')
      .update(updates)
      .eq('id', postId)
      .select()
      .single();
    if (error) throw formatBlogError(error);
    return data as BlogPost;
  },

  async deletePost(postId: string): Promise<void> {
    const { error } = await supabase.from('blog_posts').delete().eq('id', postId);
    if (error) throw formatBlogError(error);
  },

  async uploadCoverImage(userId: string, file: File): Promise<string> {
    const { data: authData } = await supabase.auth.getUser();
    const authUserId = authData.user?.id;
    if (!authUserId || authUserId !== userId) {
      throw new Error('Görsel yüklemek için giriş yapmalısınız.');
    }

    const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
    const path = `blog/${authUserId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext === 'jpeg' ? 'jpg' : ext}`;
    const contentType = resolveImageContentType(file, ext);
    const { error } = await supabase.storage.from('brand-assets').upload(path, file, {
      cacheControl: '3600',
      upsert: false,
      contentType,
    });
    if (error) {
      const hint =
        error.message.includes('row-level security') || error.message.includes('policy')
          ? ' Storage politikası eksik — Supabase\'de 007_blog_platform.sql çalıştırın.'
          : '';
      throw new Error(`Görsel yüklenemedi: ${error.message}${hint}`);
    }
    const { data } = supabase.storage.from('brand-assets').getPublicUrl(path);
    return data.publicUrl;
  },
};
