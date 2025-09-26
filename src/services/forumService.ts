import { supabase } from '../lib/supabase';

export interface ForumDiscussion {
  id: string;
  title: string;
  description?: string;
  content: string;
  category: 'general' | 'career' | 'events' | 'alumni';
  author_id: string;
  created_at: string;
  updated_at: string;
  is_pinned?: boolean;
  is_locked?: boolean;
  view_count?: number;
  reply_count?: number;
  last_reply_at?: string;
  author?: {
    id: string;
    first_name: string;
    last_name: string;
    profile_photo?: string;
  };
}

export interface ForumReply {
  id: string;
  discussion_id: string;
  content: string;
  author_id: string;
  created_at: string;
  updated_at: string;
  author?: {
    id: string;
    first_name: string;
    last_name: string;
    profile_photo?: string;
  };
}

export interface CreateDiscussionData {
  title: string;
  description?: string;
  content: string;
  category: 'general' | 'career' | 'events' | 'alumni';
}

export interface CreateReplyData {
  content: string;
  discussion_id: string;
}

class ForumService {
  // Get all discussions
  async getDiscussions(): Promise<ForumDiscussion[]> {
    try {
      const { data, error } = await supabase
        .from('forums')
        .select('*')
        .order('is_pinned', { ascending: false })
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Her discussion için author bilgilerini ve reply count'u al
      const discussionsWithAuthors = await Promise.all(
        (data || []).map(async (discussion) => {
          const { data: author } = await supabase
            .from('alumni')
            .select('id, first_name, last_name, profile_photo')
            .eq('user_id', discussion.author_id)
            .single();

          // Reply count'u hesapla
          const { count: replyCount } = await supabase
            .from('forum_replies')
            .select('*', { count: 'exact', head: true })
            .eq('forum_id', discussion.id);

          return {
            ...discussion,
            author: author || null,
            reply_count: replyCount || 0
          };
        })
      );

      return discussionsWithAuthors;
    } catch (error) {
      console.error('Error fetching discussions:', error);
      return [];
    }
  }

  // Get single discussion
  async getDiscussion(id: string): Promise<ForumDiscussion | null> {
    try {
      const { data, error } = await supabase
        .from('forums')
        .select('*')
        .eq('id', id)
        .single();

      if (error) throw error;

      // Author bilgilerini al
      const { data: author } = await supabase
        .from('alumni')
        .select('id, first_name, last_name, profile_photo')
        .eq('user_id', data.author_id)
        .single();

      // Increment view count
      await supabase
        .from('forums')
        .update({ view_count: (data.view_count || 0) + 1 })
        .eq('id', id);

      return {
        ...data,
        author: author || null
      };
    } catch (error) {
      console.error('Error fetching discussion:', error);
      return null;
    }
  }

  // Create discussion
  async createDiscussion(discussionData: CreateDiscussionData): Promise<ForumDiscussion | null> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      // Önce discussion'ı oluştur
      const { data: discussion, error: discussionError } = await supabase
        .from('forums')
        .insert({
          title: discussionData.title,
          description: discussionData.description,
          content: discussionData.content,
          category: discussionData.category,
          author_id: user.id,
        })
        .select('*')
        .single();

      if (discussionError) throw discussionError;

      // Sonra author bilgilerini al
      const { data: author, error: authorError } = await supabase
        .from('alumni')
        .select('id, first_name, last_name, profile_photo')
        .eq('user_id', user.id)
        .single();

      if (authorError) {
        console.warn('Author info not found:', authorError);
      }

      // Discussion'ı author bilgisi ile birlikte döndür
      return {
        ...discussion,
        author: author || null
      };
    } catch (error) {
      console.error('Error creating discussion:', error);
      return null;
    }
  }

  // Get replies for a discussion
  async getReplies(discussionId: string): Promise<ForumReply[]> {
    try {
      if (!discussionId) {
        console.warn('getReplies: discussionId is undefined or empty');
        return [];
      }

      const { data, error } = await supabase
        .from('forum_replies')
        .select('*')
        .eq('forum_id', discussionId)
        .order('created_at', { ascending: true });

      if (error) throw error;

      // Her reply için author bilgilerini al
      const repliesWithAuthors = await Promise.all(
        (data || []).map(async (reply) => {
          const { data: author } = await supabase
            .from('alumni')
            .select('id, first_name, last_name, profile_photo')
            .eq('user_id', reply.author_id)
            .single();

          return {
            ...reply,
            author: author || null
          };
        })
      );

      return repliesWithAuthors;
    } catch (error) {
      console.error('Error fetching replies:', error);
      return [];
    }
  }

  // Create reply
  async createReply(replyData: CreateReplyData): Promise<ForumReply | null> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      if (!replyData.discussion_id) {
        console.error('createReply: discussion_id is undefined or empty');
        return null;
      }

      // Önce reply'ı oluştur
      const { data: reply, error: replyError } = await supabase
        .from('forum_replies')
        .insert({
          content: replyData.content,
          forum_id: replyData.discussion_id,
          author_id: user.id,
        })
        .select('*')
        .single();

      if (replyError) throw replyError;

      // Author bilgilerini al
      const { data: author } = await supabase
        .from('alumni')
        .select('id, first_name, last_name, profile_photo')
        .eq('user_id', user.id)
        .single();

      // Update forum reply count and last reply time
      await supabase
        .from('forums')
        .update({
          reply_count: await this.getReplyCount(replyData.discussion_id),
          last_reply_at: new Date().toISOString()
        })
        .eq('id', replyData.discussion_id);

      return {
        ...reply,
        author: author || null
      };
    } catch (error) {
      console.error('Error creating reply:', error);
      return null;
    }
  }

  // Get reply count for a discussion
  private async getReplyCount(discussionId: string): Promise<number> {
    try {
      if (!discussionId) {
        console.warn('getReplyCount: discussionId is undefined or empty');
        return 0;
      }

      const { count, error } = await supabase
        .from('forum_replies')
        .select('*', { count: 'exact', head: true })
        .eq('forum_id', discussionId);

      if (error) throw error;
      return count || 0;
    } catch (error) {
      console.error('Error getting reply count:', error);
      return 0;
    }
  }

  // Delete discussion (admin/author only)
  async deleteDiscussion(id: string): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('forums')
        .delete()
        .eq('id', id);

      if (error) throw error;
      return true;
    } catch (error) {
      console.error('Error deleting discussion:', error);
      return false;
    }
  }

  // Delete reply (admin/author only)
  async deleteReply(id: string): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('forum_replies')
        .delete()
        .eq('id', id);

      if (error) throw error;
      return true;
    } catch (error) {
      console.error('Error deleting reply:', error);
      return false;
    }
  }

  // Increment view count for a discussion
  async incrementViews(discussionId: string): Promise<void> {
    try {
      if (!discussionId) {
        console.warn('incrementViews: discussionId is undefined or empty');
        return;
      }

      // Önce mevcut view_count'u al
      const { data: discussion, error: fetchError } = await supabase
        .from('forums')
        .select('view_count')
        .eq('id', discussionId)
        .single();

      if (fetchError) {
        console.error('Error fetching current view count:', fetchError);
        return;
      }

      // View count'u artır
      const { error: updateError } = await supabase
        .from('forums')
        .update({ view_count: (discussion.view_count || 0) + 1 })
        .eq('id', discussionId);

      if (updateError) {
        console.error('Error updating view count:', updateError);
      }
    } catch (error) {
      console.error('Error incrementing views:', error);
    }
  }
}

export const forumService = new ForumService();

