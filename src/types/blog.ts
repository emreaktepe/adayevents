export type BlogPostStatus = 'draft' | 'published' | 'archived';

export interface BlogPost {
  id: string;
  user_id: string;
  title: string;
  slug: string;
  summary: string;
  content: string;
  author_name: string;
  category: string;
  status: BlogPostStatus;
  featured: boolean;
  image_url?: string | null;
  tags: string[];
  views: number;
  published_at?: string | null;
  created_at: string;
  updated_at: string;
}

export interface BlogPostInput {
  title: string;
  summary: string;
  content: string;
  category: string;
  status: BlogPostStatus;
  featured?: boolean;
  image_url?: string;
  tags?: string[];
}

export const BLOG_CATEGORIES = [
  { value: 'etkinlik', label: 'Etkinlik' },
  { value: 'marka', label: 'Marka' },
  { value: 'duyuru', label: 'Duyuru' },
  { value: 'roportaj', label: 'Röportaj' },
  { value: 'topluluk', label: 'Topluluk' },
] as const;

export function getBlogCategoryLabel(value: string): string {
  return BLOG_CATEGORIES.find((c) => c.value === value)?.label || value;
}
