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
          created_at?: string
          updated_at?: string
        }
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
  }
}