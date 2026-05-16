/**
 * Database types stub
 *
 * For full type safety, generate with:
 * npx supabase gen types typescript --project-id YOUR_PROJECT_ID > src/lib/supabase/types.ts
 *
 * This stub allows the app to build without full type generation.
 */

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          username: string;
          email?: string;
          full_name: string;
          avatar_url?: string;
          bio: string;
          year_in_school?: string;
          organization_name?: string;
          is_admin: boolean;
          is_disabled: boolean;
          is_restricted: boolean;
          restrict_until?: string;
          ban_reason?: string;
          created_at: string;
          updated_at: string;
        };
      };
      reports: {
        Row: {
          id: string;
          reporter_id: string;
          target_type: string;
          target_id: string;
          reason: string;
          details?: string;
          status: "pending" | "reviewed" | "actioned" | "dismissed";
          priority: number;
          reviewed_by?: string;
          reviewed_at?: string;
          created_at: string;
        };
      };
      banned_phrases: {
        Row: {
          id: string;
          phrase: string;
          is_regex: boolean;
          severity: "low" | "medium" | "high";
          created_by?: string;
          created_at: string;
        };
      };
      user_strikes: {
        Row: {
          id: string;
          user_id: string;
          reason: string;
          strike_type: "warning" | "restrict_24h" | "restrict_7d" | "ban";
          issued_by?: string;
          expires_at?: string;
          is_active: boolean;
          created_at: string;
        };
      };
      user_blocks: {
        Row: {
          id: string;
          blocker_id: string;
          blocked_id: string;
          created_at: string;
        };
      };
      appeals: {
        Row: {
          id: string;
          user_id: string;
          strike_id: string;
          message: string;
          status: "pending" | "approved" | "denied";
          reviewed_by?: string;
          reviewed_at?: string;
          created_at: string;
        };
      };
      moderation_log: {
        Row: {
          id: string;
          action: string;
          target_type?: string;
          target_id?: string;
          target_user_id?: string;
          moderator_id?: string;
          notes?: string;
          created_at: string;
        };
      };
    };
  };
}
