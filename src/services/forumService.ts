import { supabase } from '../lib/supabase';

export interface ForumDiscussion {
  id: string;
  title: string;
  content: string;
  category: 'general' | 'career' | 'events' | 'alumni';
  author_id: string;
  author_name?: string;
  author_avatar?: string;
  view_count: number;
  is_pinned: boolean;
  is_closed: boolean;
  created_at: string;
  updated_at: string;
  reply_count?: number;
  last_reply_at?: string;
  last_reply_author?: string;
}

export interface ForumReply {
  id: string;
  forum_id: string;
  content: string;
  author_id: string;
  author_name?: string;
  author_avatar?: string;
  created_at: string;
  updated_at: string;
}

export interface CreateDiscussionData {
  title: string;
  content: string;
  category: 'general' | 'career' | 'events' | 'alumni';
}

export interface CreateReplyData {
  forum_id: string;
  content: string;
}

class ForumService {
  // Get all discussions with stats
  async getDiscussions(category?: string, search?: string) {
    // Query forums table and get user profiles separately
    let query = supabase
      .from('forums')
      .select('*')
      .order('is_pinned', { ascending: false })
      .order('created_at', { ascending: false });

    if (category && category !== 'all') {
      query = query.eq('category', category);
    }

    if (search) {
      query = query.or(`title.ilike.%${search}%,content.ilike.%${search}%`);
    }

    const { data, error } = await query;

    if (error) {
      console.error('Error fetching discussions:', error);
      throw error;
    }

    // Process the data and fetch author names if missing
    const processedData = await Promise.all(data?.map(async (discussion) => {
      let authorName = discussion.author_name;
      let authorAvatar = discussion.author_avatar;

      // If author_name is missing, fetch it from user profile
      if (!authorName && discussion.author_id) {
        try {
          // First try to get from alumni table
          const { data: alumniData } = await supabase
            .from('alumni')
            .select('first_name, last_name, profile_photo')
            .eq('user_id', discussion.author_id)
            .single();

          if (alumniData) {
            authorName = `${alumniData.first_name} ${alumniData.last_name}`.trim();
            authorAvatar = alumniData.profile_photo;
          } else {
            // If not alumni, try user_profiles
            const { data: profileData } = await supabase
              .from('user_profiles')
              .select('first_name, last_name, avatar_url')
              .eq('id', discussion.author_id)
              .single();

            if (profileData) {
              authorName = `${profileData.first_name} ${profileData.last_name}`.trim();
              authorAvatar = profileData.avatar_url;
            } else {
              authorName = `User ${discussion.author_id.slice(-8)}`;
            }
          }
        } catch (error) {
          console.error('Error fetching author name:', error);
          authorName = `User ${discussion.author_id.slice(-8)}`;
        }
      }

      return {
        ...discussion,
        author_name: authorName,
        author_avatar: authorAvatar,
        reply_count: 0, // TODO: Get this separately later
        last_reply_at: null,
        last_reply_author: null
      };
    }) || []);

    return processedData;
  }

  // Get single discussion by ID
  async getDiscussion(id: string) {
    const { data, error } = await supabase
      .from('forums')
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      console.error('Error fetching discussion:', error);
      throw error;
    }

    // If author_name is missing, fetch it dynamically
    let authorName = data.author_name;
    let authorAvatar = data.author_avatar;

    if (!authorName && data.author_id) {
      try {
        // First try to get from alumni table
        const { data: alumniData } = await supabase
          .from('alumni')
          .select('first_name, last_name, profile_photo')
          .eq('user_id', data.author_id)
          .single();

        if (alumniData) {
          authorName = `${alumniData.first_name} ${alumniData.last_name}`.trim();
          authorAvatar = alumniData.profile_photo;
        } else {
          // If not alumni, try user_profiles
          const { data: profileData } = await supabase
            .from('user_profiles')
            .select('first_name, last_name, avatar_url')
            .eq('id', data.author_id)
            .single();

          if (profileData) {
            authorName = `${profileData.first_name} ${profileData.last_name}`.trim();
            authorAvatar = profileData.avatar_url;
          } else {
            authorName = `User ${data.author_id.slice(-8)}`;
          }
        }
      } catch (error) {
        console.error('Error fetching discussion author name:', error);
        authorName = `User ${data.author_id.slice(-8)}`;
      }
    }

    return {
      ...data,
      author_name: authorName,
      author_avatar: authorAvatar
    };
  }

  // Get replies for a discussion
  async getReplies(forumId: string) {
    const { data, error } = await supabase
      .from('forum_replies')
      .select('*')
      .eq('forum_id', forumId)
      .order('created_at', { ascending: true });

    if (error) {
      console.error('Error fetching replies:', error);
      throw error;
    }

    // Process replies and fetch author names if missing
    const processedReplies = await Promise.all(data?.map(async (reply) => {
      let authorName = reply.author_name;
      let authorAvatar = reply.author_avatar;

      // If author_name is missing, fetch it from user profile
      if (!authorName && reply.author_id) {
        try {
          // First try to get from alumni table
          const { data: alumniData } = await supabase
            .from('alumni')
            .select('first_name, last_name, profile_photo')
            .eq('user_id', reply.author_id)
            .single();

          if (alumniData) {
            authorName = `${alumniData.first_name} ${alumniData.last_name}`.trim();
            authorAvatar = alumniData.profile_photo;
          } else {
            // If not alumni, try user_profiles
            const { data: profileData } = await supabase
              .from('user_profiles')
              .select('first_name, last_name, avatar_url')
              .eq('id', reply.author_id)
              .single();

            if (profileData) {
              authorName = `${profileData.first_name} ${profileData.last_name}`.trim();
              authorAvatar = profileData.avatar_url;
            } else {
              authorName = `User ${reply.author_id.slice(-8)}`;
            }
          }
        } catch (error) {
          console.error('Error fetching reply author name:', error);
          authorName = `User ${reply.author_id.slice(-8)}`;
        }
      }

      return {
        ...reply,
        author_name: authorName,
        author_avatar: authorAvatar
      };
    }) || []);

    return processedReplies;
  }

  // Create new discussion
  async createDiscussion(discussionData: CreateDiscussionData) {
    const { data: user } = await supabase.auth.getUser();
    
    if (!user.user) {
      throw new Error('User not authenticated');
    }

    // Get user profile for author name and avatar
    const { data: profile } = await supabase
      .from('user_profiles')
      .select('first_name, last_name, avatar_url')
      .eq('id', user.user.id)
      .single();

    const authorName = profile 
      ? `${profile.first_name} ${profile.last_name}`.trim()
      : `User ${user.user.id.slice(-8)}`;

    const { data, error } = await supabase
      .from('forums')
      .insert({
        title: discussionData.title,
        content: discussionData.content,
        category: discussionData.category,
        author_id: user.user.id,
        author_name: authorName,
        author_avatar: profile?.avatar_url,
        view_count: 0,
        is_pinned: false,
        is_closed: false
      })
      .select('*')
      .single();

    if (error) {
      console.error('Error creating discussion:', error);
      throw error;
    }

    return {
      ...data,
      author_name: authorName,
      author_avatar: profile?.avatar_url,
      reply_count: 0,
      last_reply_at: null,
      last_reply_author: null
    };
  }

  // Create new reply
  async createReply(replyData: CreateReplyData) {
    const { data: user } = await supabase.auth.getUser();
    
    if (!user.user) {
      throw new Error('User not authenticated');
    }

    // Get user profile for author name and avatar
    const { data: profile } = await supabase
      .from('user_profiles')
      .select('first_name, last_name, avatar_url')
      .eq('id', user.user.id)
      .single();

    const authorName = profile 
      ? `${profile.first_name} ${profile.last_name}`.trim()
      : `User ${user.user.id.slice(-8)}`;

    const { data, error } = await supabase
      .from('forum_replies')
      .insert({
        forum_id: replyData.forum_id,
        content: replyData.content,
        author_id: user.user.id,
        author_name: authorName,
        author_avatar: profile?.avatar_url
      })
      .select('*')
      .single();

    if (error) {
      console.error('Error creating reply:', error);
      throw error;
    }

    return {
      ...data,
      author_name: authorName,
      author_avatar: profile?.avatar_url
    };
  }

  // Update discussion
  async updateDiscussion(id: string, updates: Partial<CreateDiscussionData>) {
    const { data, error } = await supabase
      .from('forums')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('Error updating discussion:', error);
      throw error;
    }

    return data;
  }

  // Update reply
  async updateReply(id: string, content: string) {
    const { data, error } = await supabase
      .from('forum_replies')
      .update({ content })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('Error updating reply:', error);
      throw error;
    }

    return data;
  }

  // Delete discussion
  async deleteDiscussion(id: string) {
    const { error } = await supabase
      .from('forums')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('Error deleting discussion:', error);
      throw error;
    }
  }

  // Delete reply
  async deleteReply(id: string) {
    const { error } = await supabase
      .from('forum_replies')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('Error deleting reply:', error);
      throw error;
    }
  }

  // Increment view count
  async incrementViews(forumId: string) {
    // Get current view count first, then increment
    const { data: forum } = await supabase
      .from('forums')
      .select('view_count')
      .eq('id', forumId)
      .single();

    if (forum) {
      const { error } = await supabase
        .from('forums')
        .update({ 
          view_count: (forum.view_count || 0) + 1
        })
        .eq('id', forumId);

      if (error) {
        console.error('Error incrementing views:', error);
      }
    }
  }

  // Pin/unpin discussion (admin only)
  async togglePin(id: string, isPinned: boolean) {
    const { data, error } = await supabase
      .from('forums')
      .update({ is_pinned: isPinned })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('Error toggling pin:', error);
      throw error;
    }

    return data;
  }

  // Lock/unlock discussion (admin only)
  async toggleLock(id: string, isLocked: boolean) {
    const { data, error } = await supabase
      .from('forums')
      .update({ is_closed: isLocked })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('Error toggling lock:', error);
      throw error;
    }

    return data;
  }

  // Note: Like functionality and answer marking are not implemented in the current schema
}

export const forumService = new ForumService(); 