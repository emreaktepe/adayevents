import { supabase } from '../lib/supabase';

export interface SimplePodcast {
  id: string;
  title: string;
  description: string;
  spotifyEmbedHtml: string;
  coverImage?: string;
  status: 'published' | 'draft';
  createdAt: Date;
  updatedAt: Date;
}

export interface CreatePodcastData {
  title: string;
  description: string;
  spotifyEmbedHtml: string;
  coverImage?: string;
  status: 'published' | 'draft';
}

export interface UpdatePodcastData {
  title?: string;
  description?: string;
  spotifyEmbedHtml?: string;
  coverImage?: string;
  status?: 'published' | 'draft';
}

export const podcastService = {
  // Tüm yayınlanmış podcast'leri getir
  async getActivePodcasts(): Promise<SimplePodcast[]> {
    const { data, error } = await supabase
      .from('podcasts')
      .select('*')
      .eq('status', 'published')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching active podcasts:', error);
      throw error;
    }

    return data?.map(podcast => ({
      id: podcast.id,
      title: podcast.title,
      description: podcast.description,
      spotifyEmbedHtml: podcast.spotify_embed_html,
      coverImage: podcast.cover_image,
      status: podcast.status,
      createdAt: new Date(podcast.created_at),
      updatedAt: new Date(podcast.updated_at)
    })) || [];
  },

  // Tüm podcast'leri getir (admin için)
  async getAllPodcasts(): Promise<SimplePodcast[]> {
    const { data, error } = await supabase
      .from('podcasts')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching all podcasts:', error);
      throw error;
    }

    return data?.map(podcast => ({
      id: podcast.id,
      title: podcast.title,
      description: podcast.description,
      spotifyEmbedHtml: podcast.spotify_embed_html,
      coverImage: podcast.cover_image,
      status: podcast.status,
      createdAt: new Date(podcast.created_at),
      updatedAt: new Date(podcast.updated_at)
    })) || [];
  },

  // Yeni podcast oluştur
  async createPodcast(podcastData: CreatePodcastData): Promise<SimplePodcast> {
    const { data, error } = await supabase
      .from('podcasts')
      .insert({
        title: podcastData.title,
        description: podcastData.description,
        spotify_embed_html: podcastData.spotifyEmbedHtml,
        cover_image: podcastData.coverImage,
        status: podcastData.status
      })
      .select()
      .single();

    if (error) {
      console.error('Error creating podcast:', error);
      throw error;
    }

    return {
      id: data.id,
      title: data.title,
      description: data.description,
      spotifyEmbedHtml: data.spotify_embed_html,
      status: data.status,
      createdAt: new Date(data.created_at),
      updatedAt: new Date(data.updated_at)
    };
  },

  // Podcast güncelle
  async updatePodcast(id: string, podcastData: UpdatePodcastData): Promise<SimplePodcast> {
    const updateData: any = {};
    
    if (podcastData.title !== undefined) updateData.title = podcastData.title;
    if (podcastData.description !== undefined) updateData.description = podcastData.description;
    if (podcastData.spotifyEmbedHtml !== undefined) updateData.spotify_embed_html = podcastData.spotifyEmbedHtml;
    if (podcastData.coverImage !== undefined) updateData.cover_image = podcastData.coverImage;
    if (podcastData.status !== undefined) updateData.status = podcastData.status;

    const { data, error } = await supabase
      .from('podcasts')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('Error updating podcast:', error);
      throw error;
    }

    return {
      id: data.id,
      title: data.title,
      description: data.description,
      spotifyEmbedHtml: data.spotify_embed_html,
      status: data.status,
      createdAt: new Date(data.created_at),
      updatedAt: new Date(data.updated_at)
    };
  },

  // Podcast sil
  async deletePodcast(id: string): Promise<void> {
    const { error } = await supabase
      .from('podcasts')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('Error deleting podcast:', error);
      throw error;
    }
  }
};
