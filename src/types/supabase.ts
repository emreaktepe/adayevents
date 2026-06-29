export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      users: {
        Row: {
          id: string;
          email: string;
          role: 'admin' | 'member';
          is_active: boolean;
          is_verified: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          email: string;
          role?: 'admin' | 'member';
          is_active?: boolean;
          is_verified?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database['public']['Tables']['users']['Insert']>;
      };
      members: {
        Row: {
          id: string;
          user_id: string;
          full_name: string;
          phone: string | null;
          city: string | null;
          bio: string | null;
          onboarding_status: 'not_started' | 'completed';
          admin_approval_status: 'pending' | 'approved' | 'rejected';
          membership_status: 'active' | 'inactive' | 'pending';
          admin_notes: string | null;
          rejection_reason: string | null;
          approved_by: string | null;
          approved_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          full_name: string;
          phone?: string | null;
          city?: string | null;
          bio?: string | null;
          onboarding_status?: 'not_started' | 'completed';
          admin_approval_status?: 'pending' | 'approved' | 'rejected';
          membership_status?: 'active' | 'inactive' | 'pending';
          admin_notes?: string | null;
          rejection_reason?: string | null;
          approved_by?: string | null;
          approved_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database['public']['Tables']['members']['Insert']>;
      };
      contact_form_submissions: {
        Row: {
          id: string;
          first_name: string;
          last_name: string;
          email: string;
          phone: string | null;
          message: string;
          source: string;
          status: 'new' | 'read' | 'resolved';
          admin_notes: string | null;
          user_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          first_name: string;
          last_name: string;
          email: string;
          phone?: string | null;
          message: string;
          source?: string;
          status?: 'new' | 'read' | 'resolved';
          admin_notes?: string | null;
          user_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database['public']['Tables']['contact_form_submissions']['Insert']>;
      };
      platform_settings: {
        Row: {
          id: string;
          brand_applications_open: boolean;
          membership_applications_open: boolean;
          brand_listing_fee_enabled: boolean;
          brand_listing_fee: number;
          receipt_note: string | null;
          active_popup_campaign_title: string | null;
          active_popup_event_id: string | null;
          updated_at: string;
          updated_by: string | null;
        };
        Insert: Partial<Database['public']['Tables']['platform_settings']['Row']>;
        Update: Partial<Database['public']['Tables']['platform_settings']['Row']>;
      };
    };
    Views: Record<string, never>;
    Functions: {
      is_admin: {
        Args: { check_user_id: string };
        Returns: boolean;
      };
      is_active_member: {
        Args: { check_user_id: string };
        Returns: boolean;
      };
      increment_brand_view_count: {
        Args: { brand_slug: string };
        Returns: undefined;
      };
      get_pending_members_count: {
        Args: Record<string, never>;
        Returns: number;
      };
      get_engagement_summary: {
        Args: { days_back?: number };
        Returns: { event_type: string; event_count: number }[];
      };
    };
    Enums: Record<string, never>;
  };
}
