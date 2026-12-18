export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "12.2.3 (519615d)"
  }
  public: {
    Tables: {
      blocked_users: {
        Row: {
          blocked_id: string
          blocker_id: string
          created_at: string
          id: string
          reason: string | null
          reported: boolean
        }
        Insert: {
          blocked_id: string
          blocker_id: string
          created_at?: string
          id?: string
          reason?: string | null
          reported?: boolean
        }
        Update: {
          blocked_id?: string
          blocker_id?: string
          created_at?: string
          id?: string
          reason?: string | null
          reported?: boolean
        }
        Relationships: []
      }
      city_aliases: {
        Row: {
          alias: string
          canonical: string
        }
        Insert: {
          alias: string
          canonical: string
        }
        Update: {
          alias?: string
          canonical?: string
        }
        Relationships: []
      }
      city_messages: {
        Row: {
          city_name: string
          content: string
          created_at: string
          id: string
          sender_id: string
        }
        Insert: {
          city_name: string
          content: string
          created_at?: string
          id?: string
          sender_id: string
        }
        Update: {
          city_name?: string
          content?: string
          created_at?: string
          id?: string
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "city_messages_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      email_notification_log: {
        Row: {
          id: string
          receiver_id: string
          sender_id: string
          sent_at: string
        }
        Insert: {
          id?: string
          receiver_id: string
          sender_id: string
          sent_at?: string
        }
        Update: {
          id?: string
          receiver_id?: string
          sender_id?: string
          sent_at?: string
        }
        Relationships: []
      }
      flatmate_listings: {
        Row: {
          adult_confirmed: boolean
          budget: number
          city_key: string
          city_label: string
          created_at: string
          gender: string | null
          live_with: string
          mode: string
          move_in: string
          move_out: string | null
          note: string | null
          schedule: string | null
          smoker: boolean | null
          status: string
          status_changed_at: string
          tidiness: string | null
          updated_at: string
          user_id: string
          vibe: string | null
        }
        Insert: {
          adult_confirmed?: boolean
          budget: number
          city_key?: string
          city_label?: string
          created_at?: string
          gender?: string | null
          live_with?: string
          mode?: string
          move_in: string
          move_out?: string | null
          note?: string | null
          schedule?: string | null
          smoker?: boolean | null
          status?: string
          status_changed_at?: string
          tidiness?: string | null
          updated_at?: string
          user_id: string
          vibe?: string | null
        }
        Update: {
          adult_confirmed?: boolean
          budget?: number
          city_key?: string
          city_label?: string
          created_at?: string
          gender?: string | null
          live_with?: string
          mode?: string
          move_in?: string
          move_out?: string | null
          note?: string | null
          schedule?: string | null
          smoker?: boolean | null
          status?: string
          status_changed_at?: string
          tidiness?: string | null
          updated_at?: string
          user_id?: string
          vibe?: string | null
        }
        Relationships: []
      }
      group_messages: {
        Row: {
          content: string
          created_at: string
          id: string
          sender_id: string
          university_name: string
        }
        Insert: {
          content: string
          created_at?: string
          id?: string
          sender_id: string
          university_name: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          sender_id?: string
          university_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "group_messages_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      message_reactions: {
        Row: {
          created_at: string
          emoji: string
          id: string
          message_id: string
          message_type: string
          user_id: string
        }
        Insert: {
          created_at?: string
          emoji: string
          id?: string
          message_id: string
          message_type: string
          user_id: string
        }
        Update: {
          created_at?: string
          emoji?: string
          id?: string
          message_id?: string
          message_type?: string
          user_id?: string
        }
        Relationships: []
      }
      messages: {
        Row: {
          content: string
          created_at: string
          id: string
          read_by: string[] | null
          receiver_id: string
          sender_id: string
        }
        Insert: {
          content: string
          created_at?: string
          id?: string
          read_by?: string[] | null
          receiver_id: string
          sender_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          read_by?: string[] | null
          receiver_id?: string
          sender_id?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          actor_id: string
          body: string
          created_at: string
          id: string
          read: boolean
          reference_id: string | null
          title: string
          type: string
          user_id: string
        }
        Insert: {
          actor_id: string
          body: string
          created_at?: string
          id?: string
          read?: boolean
          reference_id?: string | null
          title: string
          type: string
          user_id: string
        }
        Update: {
          actor_id?: string
          body?: string
          created_at?: string
          id?: string
          read?: boolean
          reference_id?: string | null
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      profile_views: {
        Row: {
          id: string
          viewed_at: string
          viewed_id: string
          viewer_id: string
        }
        Insert: {
          id?: string
          viewed_at?: string
          viewed_id: string
          viewer_id: string
        }
        Update: {
          id?: string
          viewed_at?: string
          viewed_id?: string
          viewer_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "profile_views_viewed_id_fkey"
            columns: ["viewed_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profile_views_viewer_id_fkey"
            columns: ["viewer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          arrival_date: string | null
          avatar_url: string | null
          bio: string | null
          city: string | null
          course: string | null
          created_at: string
          deleted_at: string | null
          departure_date: string | null
          email: string | null
          email_notifications: boolean
          featured: boolean | null
          home_university: string | null
          id: string
          invited_by: string | null
          last_active_at: string | null
          looking_for: string[] | null
          name: string | null
          onboarding_complete: boolean | null
          onboarding_step: number
          personality_tags: string[] | null
          privacy_consent_at: string | null
          ref_code: string | null
          semester: string | null
          university: string | null
        }
        Insert: {
          arrival_date?: string | null
          avatar_url?: string | null
          bio?: string | null
          city?: string | null
          course?: string | null
          created_at?: string
          deleted_at?: string | null
          departure_date?: string | null
          email?: string | null
          email_notifications?: boolean
          featured?: boolean | null
          home_university?: string | null
          id: string
          invited_by?: string | null
          last_active_at?: string | null
          looking_for?: string[] | null
          name?: string | null
          onboarding_complete?: boolean | null
          onboarding_step?: number
          personality_tags?: string[] | null
          privacy_consent_at?: string | null
          ref_code?: string | null
          semester?: string | null
          university?: string | null
        }
        Update: {
          arrival_date?: string | null
          avatar_url?: string | null
          bio?: string | null
          city?: string | null
          course?: string | null
          created_at?: string
          deleted_at?: string | null
          departure_date?: string | null
          email?: string | null
          email_notifications?: boolean
          featured?: boolean | null
          home_university?: string | null
          id?: string
          invited_by?: string | null
          last_active_at?: string | null
          looking_for?: string[] | null
          name?: string | null
          onboarding_complete?: boolean | null
          onboarding_step?: number
          personality_tags?: string[] | null
          privacy_consent_at?: string | null
          ref_code?: string | null
          semester?: string | null
          university?: string | null
        }
        Relationships: []
      }
      universities: {
        Row: {
          accommodation_info: string | null
          city: string | null
          country: string | null
          country_code: string | null
          eche_code: string | null
          erasmus_tips: string | null
          id: number
          image_url: string | null
          links: Json | null
          name: string
          overview: string | null
          popular_courses: string | null
          popularity: number
          slug: string | null
          source: string
          updated_at: string
        }
        Insert: {
          accommodation_info?: string | null
          city?: string | null
          country?: string | null
          country_code?: string | null
          eche_code?: string | null
          erasmus_tips?: string | null
          id?: number
          image_url?: string | null
          links?: Json | null
          name: string
          overview?: string | null
          popular_courses?: string | null
          popularity?: number
          slug?: string | null
          source?: string
          updated_at?: string
        }
        Update: {
          accommodation_info?: string | null
          city?: string | null
          country?: string | null
          country_code?: string | null
          eche_code?: string | null
          erasmus_tips?: string | null
          id?: number
          image_url?: string | null
          links?: Json | null
          name?: string
          overview?: string | null
          popular_courses?: string | null
          popularity?: number
          slug?: string | null
          source?: string
          updated_at?: string
        }
        Relationships: []
      }
      university_aliases: {
        Row: {
          alias: string
          created_at: string
          id: string
          university_id: number
        }
        Insert: {
          alias: string
          created_at?: string
          id?: string
          university_id: number
        }
        Update: {
          alias?: string
          created_at?: string
          id?: string
          university_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "university_aliases_university_id_fkey"
            columns: ["university_id"]
            isOneToOne: false
            referencedRelation: "universities"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      app_uni_norm: { Args: { t: string }; Returns: string }
      clean_city: { Args: { raw: string }; Returns: string }
      get_city_preview_avatars: {
        Args: { _city_name: string }
        Returns: {
          avatar_url: string
        }[]
      }
      get_city_stats: {
        Args: { _city_name: string }
        Returns: {
          student_count: number
          university_count: number
        }[]
      }
      get_distinct_cities: { Args: never; Returns: string[] }
      get_featured_avatars: {
        Args: never
        Returns: {
          avatar_url: string
        }[]
      }
      get_featured_activity_profiles: {
        Args: never
        Returns: {
          avatar_url: string
          country: string
          first_name: string
        }[]
      }
      flatmate_city_key: {
        Args: { t: string }
        Returns: string
      }
      get_flatmate_city_count: {
        Args: never
        Returns: number
      }
      get_flatmate_flags: {
        Args: { p_ids: string[] }
        Returns: string[]
      }
      get_flatmate_listing: {
        Args: { p_user: string }
        Returns: {
          avatar_url: string | null
          budget: number
          city_label: string
          first_name: string
          home_university: string | null
          is_near: boolean
          last_active_at: string | null
          mismatch: string | null
          mode: string
          move_in: string
          move_out: string | null
          note: string | null
          reasons: string[]
          schedule: string | null
          score: number
          smoker: boolean | null
          tidiness: string | null
          university: string | null
          user_id: string
          vibe: string | null
        }[]
      }
      get_flatmate_matches: {
        Args: never
        Returns: {
          avatar_url: string | null
          budget: number
          city_label: string
          first_name: string
          home_university: string | null
          is_near: boolean
          last_active_at: string | null
          mismatch: string | null
          mode: string
          move_in: string
          move_out: string | null
          note: string | null
          reasons: string[]
          schedule: string | null
          score: number
          smoker: boolean | null
          tidiness: string | null
          university: string | null
          user_id: string
          vibe: string | null
        }[]
      }
      move_flatmate_search: {
        Args: never
        Returns: string
      }
      get_landing_page_profiles: {
        Args: never
        Returns: {
          avatar_url: string
          city: string
          first_name: string
        }[]
      }
      get_referrer_profile: {
        Args: { _ref_code: string }
        Returns: {
          avatar_url: string
          first_name: string
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_blocked: { Args: { other_user: string }; Returns: boolean }
      join_group_by_slug: { Args: never; Returns: undefined }
      mark_thread_read: { Args: { p_partner_id: string }; Returns: undefined }
      normalize_text: { Args: { t: string }; Returns: string }
      report_user: {
        Args: { p_reported_id: string; p_reason: string; p_details?: string | null }
        Returns: undefined
      }
      search_universities: {
        Args: { _city: string; _limit: number; _q: string }
        Returns: {
          city: string
          country: string
          id: number
          name: string
          score: number
        }[]
      }
      show_limit: { Args: never; Returns: number }
      show_trgm: { Args: { "": string }; Returns: string[] }
      slugify: { Args: { input: string }; Returns: string }
      unaccent: { Args: { "": string }; Returns: string }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "moderator", "user"],
    },
  },
} as const
