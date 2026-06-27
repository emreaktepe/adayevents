export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      users: {
        Row: {
          id: string
          email: string
          role: 'admin' | 'moderator' | 'alumni' | 'student'
          is_active: boolean
          is_verified: boolean
          verification_token: string | null
          reset_password_token: string | null
          reset_password_expires: string | null
          last_login: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          email: string
          role?: 'admin' | 'moderator' | 'alumni' | 'student'
          is_active?: boolean
          is_verified?: boolean
          verification_token?: string | null
          reset_password_token?: string | null
          reset_password_expires?: string | null
          last_login?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          email?: string
          role?: 'admin' | 'moderator' | 'alumni' | 'student'
          is_active?: boolean
          is_verified?: boolean
          verification_token?: string | null
          reset_password_token?: string | null
          reset_password_expires?: string | null
          last_login?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      alumni: {
        Row: {
          id: string
          user_id: string
          first_name: string
          last_name: string
          maiden_name: string | null
          gender: 'male' | 'female' | 'other' | null
          birth_date: string | null
          nationality: string | null
          phone_number: string | null
          mobile_number: string | null
          address: Json | null
          student_number: string | null
          faculty: string | null
          department: string | null
          program: string | null
          enrollment_year: number | null
          graduation_year: number | null
          degree: 'bachelor' | 'master' | 'phd' | null
          gpa: number | null
          current_job: Json | null
          linkedin_url: string | null
          website: string | null
          membership_status: 'active' | 'inactive' | 'pending'
          membership_start_date: string | null
          membership_end_date: string | null
          membership_type: 'regular' | 'honorary' | 'lifetime'
          profile_photo: string | null
          bio: string | null
          skills: string[] | null
          interests: string[] | null
          member_id: string | null
          onboarding_status: 'not_started' | 'in_progress' | 'completed' | 'pending_approval'
          onboarding_started_at: string | null
          onboarding_completed_at: string | null
          admin_approval_date: string | null
          approved_by: string | null
          rejection_reason: string | null
          profile_completion_percentage: number
          admin_approval_status: 'pending' | 'approved' | 'rejected' | 'under_review'
          tc_no: string | null
          diploma_number: string | null
          is_legacy_member: boolean
          derbis_registered: boolean
          derbis_registered_at: string | null
          derbis_notes: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          first_name: string
          last_name: string
          maiden_name?: string | null
          gender?: 'male' | 'female' | 'other' | null
          birth_date?: string | null
          nationality?: string | null
          phone_number?: string | null
          mobile_number?: string | null
          address?: Json | null
          student_number?: string | null
          faculty?: string | null
          department?: string | null
          program?: string | null
          enrollment_year?: number | null
          graduation_year?: number | null
          degree?: 'bachelor' | 'master' | 'phd' | null
          gpa?: number | null
          current_job?: Json | null
          linkedin_url?: string | null
          website?: string | null
          membership_status?: 'active' | 'inactive' | 'pending'
          membership_start_date?: string | null
          membership_end_date?: string | null
          membership_type?: 'regular' | 'honorary' | 'lifetime'
          profile_photo?: string | null
          bio?: string | null
          skills?: string[] | null
          interests?: string[] | null
          member_id?: string | null
          onboarding_status?: 'not_started' | 'in_progress' | 'completed' | 'pending_approval'
          onboarding_started_at?: string | null
          onboarding_completed_at?: string | null
          admin_approval_date?: string | null
          approved_by?: string | null
          rejection_reason?: string | null
          profile_completion_percentage?: number
          admin_approval_status?: 'pending' | 'approved' | 'rejected' | 'under_review'
          tc_no?: string | null
          diploma_number?: string | null
          is_legacy_member?: boolean
          derbis_registered?: boolean
          derbis_registered_at?: string | null
          derbis_notes?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          first_name?: string
          last_name?: string
          maiden_name?: string | null
          gender?: 'male' | 'female' | 'other' | null
          birth_date?: string | null
          nationality?: string | null
          phone_number?: string | null
          mobile_number?: string | null
          address?: Json | null
          student_number?: string | null
          faculty?: string | null
          department?: string | null
          program?: string | null
          enrollment_year?: number | null
          graduation_year?: number | null
          degree?: 'bachelor' | 'master' | 'phd' | null
          gpa?: number | null
          current_job?: Json | null
          linkedin_url?: string | null
          website?: string | null
          membership_status?: 'active' | 'inactive' | 'pending'
          membership_start_date?: string | null
          membership_end_date?: string | null
          membership_type?: 'regular' | 'honorary' | 'lifetime'
          profile_photo?: string | null
          bio?: string | null
          skills?: string[] | null
          interests?: string[] | null
          member_id?: string | null
          onboarding_status?: 'not_started' | 'in_progress' | 'completed' | 'pending_approval'
          onboarding_started_at?: string | null
          onboarding_completed_at?: string | null
          admin_approval_date?: string | null
          approved_by?: string | null
          rejection_reason?: string | null
          profile_completion_percentage?: number
          admin_approval_status?: 'pending' | 'approved' | 'rejected' | 'under_review'
          tc_no?: string | null
          diploma_number?: string | null
          is_legacy_member?: boolean
          derbis_registered?: boolean
          derbis_registered_at?: string | null
          derbis_notes?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      dues_periods: {
        Row: {
          id: string
          year: number
          amount: number
          description: string | null
          start_date: string
          end_date: string
          is_active: boolean
          created_by: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          year: number
          amount: number
          description?: string | null
          start_date: string
          end_date: string
          is_active?: boolean
          created_by?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          year?: number
          amount?: number
          description?: string | null
          start_date?: string
          end_date?: string
          is_active?: boolean
          created_by?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      dues_payments: {
        Row: {
          id: string
          user_id: string
          dues_period_id: string
          amount: number
          payment_date: string
          payment_method: 'bank_transfer' | 'credit_card' | 'cash' | 'check' | 'other' | null
          reference_number: string | null
          notes: string | null
          status: 'pending' | 'approved' | 'rejected' | 'cancelled'
          approved_by: string | null
          approved_at: string | null
          rejection_reason: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          dues_period_id: string
          amount: number
          payment_date: string
          payment_method?: 'bank_transfer' | 'credit_card' | 'cash' | 'check' | 'other' | null
          reference_number?: string | null
          notes?: string | null
          status?: 'pending' | 'approved' | 'rejected' | 'cancelled'
          approved_by?: string | null
          approved_at?: string | null
          rejection_reason?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          dues_period_id?: string
          amount?: number
          payment_date?: string
          payment_method?: 'bank_transfer' | 'credit_card' | 'cash' | 'check' | 'other' | null
          reference_number?: string | null
          notes?: string | null
          status?: 'pending' | 'approved' | 'rejected' | 'cancelled'
          approved_by?: string | null
          approved_at?: string | null
          rejection_reason?: string | null
          created_at?: string
          updated_at?: string
        }
      }
    }
    Views: {
      user_dues_status: {
        Row: {
          user_id: string
          alumni_id: string
          email: string
          role: 'admin' | 'moderator' | 'alumni' | 'student'
          is_active: boolean
          first_name: string | null
          last_name: string | null
          student_number: string | null
          graduation_year: number | null
          is_legacy_member: boolean
          dues_period_id: string
          dues_year: number
          dues_amount: number
          period_start_date: string
          period_end_date: string
          payment_id: string | null
          paid_amount: number | null
          payment_date: string | null
          payment_method: string | null
          reference_number: string | null
          payment_status: string
          payment_notes: string | null
          receipt_file_path: string | null
          approved_by_email: string | null
          approved_at: string | null
          rejection_reason: string | null
          overall_status: string
        }
      }
      dues_statistics: {
        Row: {
          dues_period_id: string
          year: number
          period_amount: number
          start_date: string
          end_date: string
          total_users: number
          paid_users: number
          pending_users: number
          rejected_users: number
          not_paid_users: number
          total_collected: number
          payment_percentage: number
        }
      }
      site_navigation_pages: {
        Row: {
          key: string
          label: string
          path: string
          sort_order: number
          match_prefix: boolean
          created_at: string
        }
        Insert: {
          key: string
          label: string
          path: string
          sort_order?: number
          match_prefix?: boolean
          created_at?: string
        }
        Update: {
          key?: string
          label?: string
          path?: string
          sort_order?: number
          match_prefix?: boolean
          created_at?: string
        }
      }
      site_navigation_visibility: {
        Row: {
          page_key: string
          audience: 'guest' | 'admin' | 'moderator' | 'alumni' | 'student'
          is_visible: boolean
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          page_key: string
          audience: 'guest' | 'admin' | 'moderator' | 'alumni' | 'student'
          is_visible?: boolean
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          page_key?: string
          audience?: 'guest' | 'admin' | 'moderator' | 'alumni' | 'student'
          is_visible?: boolean
          updated_at?: string
          updated_by?: string | null
        }
      }
    }
    Functions: {
      upsert_navigation_visibility: {
        Args: {
          p_page_key: string
          p_audience: string
          p_is_visible: boolean
        }
        Returns: undefined
      }
      reset_navigation_visibility_defaults: {
        Args: Record<string, never>
        Returns: undefined
      }
    }
    Enums: {
      [_ in never]: never
    }
  }
}
