export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type DegreeProgram =
  | "BE"
  | "BTech"
  | "MTech"
  | "MCA"
  | "MBA"
  | "MSc"
  | "PhD"

export type ProfileVisibility = "campus" | "connections" | "hidden"
export type SkillIntent = "has" | "teach" | "learn"
export type RequestStatus = "pending" | "accepted" | "rejected" | "cancelled"
export type MentorshipStatus = "active" | "ended"
export type TeamCategory =
  | "hackathon"
  | "competitive_programming"
  | "software_project"
  | "hardware_project"
  | "study_group"
  | "open_source"
  | "other"
export type RecruitmentStatus = "open" | "paused" | "filled" | "closed"
export type PostCategory =
  | "programming"
  | "academics"
  | "placements"
  | "internships"
  | "hackathons"
  | "career_guidance"
  | "open_source"
  | "general"
export type ResourceType =
  | "tutorial"
  | "course"
  | "documentation"
  | "notes"
  | "roadmap"
  | "interview_experience"
  | "project_idea"
  | "reference"
export type ConversationType = "direct" | "team"
export type ReportTargetType =
  | "profile"
  | "post"
  | "comment"
  | "team"
  | "teammate_listing"
  | "resource"
  | "message"
export type ReportStatus = "open" | "reviewing" | "resolved" | "dismissed"
export type UserRole = "student" | "moderator" | "admin"

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          username: string
          full_name: string
          avatar_url: string | null
          headline: string | null
          bio: string | null
          college_affiliation: string
          degree_program: DegreeProgram
          department: string
          academic_year: number
          semester: number
          role: UserRole
          is_mentor: boolean
          mentor_capacity: number
          mentor_headline: string | null
          availability_note: string | null
          visibility: ProfileVisibility
          github_url: string | null
          linkedin_url: string | null
          portfolio_url: string | null
          other_links: Json
          achievements: Json
          experience: Json
          onboarding_completed: boolean
          is_suspended: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          username: string
          full_name: string
          avatar_url?: string | null
          headline?: string | null
          bio?: string | null
          college_affiliation?: string
          degree_program?: DegreeProgram
          department?: string
          academic_year?: number
          semester?: number
          role?: UserRole
          is_mentor?: boolean
          mentor_capacity?: number
          mentor_headline?: string | null
          availability_note?: string | null
          visibility?: ProfileVisibility
          github_url?: string | null
          linkedin_url?: string | null
          portfolio_url?: string | null
          other_links?: Json
          achievements?: Json
          experience?: Json
          onboarding_completed?: boolean
          is_suspended?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: Partial<Database["public"]["Tables"]["profiles"]["Insert"]>
        Relationships: []
      }
      skills_catalog: {
        Row: {
          id: string
          slug: string
          name: string
          category: string
          created_at: string
        }
        Insert: {
          id?: string
          slug: string
          name: string
          category: string
          created_at?: string
        }
        Update: Partial<Database["public"]["Tables"]["skills_catalog"]["Insert"]>
        Relationships: []
      }
      profile_skills: {
        Row: {
          id: string
          profile_id: string
          skill_id: string
          intent: SkillIntent
          proficiency: number
          created_at: string
        }
        Insert: {
          id?: string
          profile_id: string
          skill_id: string
          intent: SkillIntent
          proficiency?: number
          created_at?: string
        }
        Update: Partial<Database["public"]["Tables"]["profile_skills"]["Insert"]>
        Relationships: []
      }
      interests_catalog: {
        Row: {
          id: string
          slug: string
          name: string
          created_at: string
        }
        Insert: {
          id?: string
          slug: string
          name: string
          created_at?: string
        }
        Update: Partial<Database["public"]["Tables"]["interests_catalog"]["Insert"]>
        Relationships: []
      }
      profile_interests: {
        Row: {
          profile_id: string
          interest_id: string
          created_at: string
        }
        Insert: {
          profile_id: string
          interest_id: string
          created_at?: string
        }
        Update: Partial<Database["public"]["Tables"]["profile_interests"]["Insert"]>
        Relationships: []
      }
      profile_projects: {
        Row: {
          id: string
          profile_id: string
          title: string
          description: string
          tech_stack: string[]
          repo_url: string | null
          demo_url: string | null
          highlight: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          profile_id: string
          title: string
          description: string
          tech_stack?: string[]
          repo_url?: string | null
          demo_url?: string | null
          highlight?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: Partial<Database["public"]["Tables"]["profile_projects"]["Insert"]>
        Relationships: []
      }
      mentorship_requests: {
        Row: {
          id: string
          mentee_id: string
          mentor_id: string
          message: string
          topics: string[]
          status: RequestStatus
          response_note: string | null
          created_at: string
          responded_at: string | null
        }
        Insert: {
          id?: string
          mentee_id: string
          mentor_id: string
          message: string
          topics?: string[]
          status?: RequestStatus
          response_note?: string | null
          created_at?: string
          responded_at?: string | null
        }
        Update: Partial<Database["public"]["Tables"]["mentorship_requests"]["Insert"]>
        Relationships: []
      }
      mentorship_connections: {
        Row: {
          id: string
          mentor_id: string
          mentee_id: string
          request_id: string | null
          focus_areas: string[]
          status: MentorshipStatus
          ended_by: string | null
          end_reason: string | null
          started_at: string
          ended_at: string | null
        }
        Insert: {
          id?: string
          mentor_id: string
          mentee_id: string
          request_id?: string | null
          focus_areas?: string[]
          status?: MentorshipStatus
          ended_by?: string | null
          end_reason?: string | null
          started_at?: string
          ended_at?: string | null
        }
        Update: Partial<Database["public"]["Tables"]["mentorship_connections"]["Insert"]>
        Relationships: []
      }
      teams: {
        Row: {
          id: string
          leader_id: string
          title: string
          slug: string
          description: string
          category: TeamCategory
          required_skills: string[]
          preferred_experience: string | null
          open_roles: Json
          max_members: number
          recruitment_status: RecruitmentStatus
          target_years: number[]
          cross_department_open: boolean
          project_links: Json
          event_deadline: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          leader_id: string
          title: string
          slug: string
          description: string
          category: TeamCategory
          required_skills?: string[]
          preferred_experience?: string | null
          open_roles?: Json
          max_members?: number
          recruitment_status?: RecruitmentStatus
          target_years?: number[]
          cross_department_open?: boolean
          project_links?: Json
          event_deadline?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: Partial<Database["public"]["Tables"]["teams"]["Insert"]>
        Relationships: []
      }
      team_members: {
        Row: {
          id: string
          team_id: string
          profile_id: string
          role_title: string
          is_leader: boolean
          joined_at: string
        }
        Insert: {
          id?: string
          team_id: string
          profile_id: string
          role_title?: string
          is_leader?: boolean
          joined_at?: string
        }
        Update: Partial<Database["public"]["Tables"]["team_members"]["Insert"]>
        Relationships: []
      }
      team_join_requests: {
        Row: {
          id: string
          team_id: string
          applicant_id: string
          desired_role: string | null
          message: string
          relevant_links: string[]
          status: RequestStatus
          reviewed_by: string | null
          created_at: string
          responded_at: string | null
        }
        Insert: {
          id?: string
          team_id: string
          applicant_id: string
          desired_role?: string | null
          message: string
          relevant_links?: string[]
          status?: RequestStatus
          reviewed_by?: string | null
          created_at?: string
          responded_at?: string | null
        }
        Update: Partial<Database["public"]["Tables"]["team_join_requests"]["Insert"]>
        Relationships: []
      }
      teammate_listings: {
        Row: {
          id: string
          profile_id: string
          headline: string
          bio: string
          preferred_categories: TeamCategory[]
          skills: string[]
          preferred_roles: string[]
          availability: string | null
          is_active: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          profile_id: string
          headline: string
          bio: string
          preferred_categories?: TeamCategory[]
          skills?: string[]
          preferred_roles?: string[]
          availability?: string | null
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: Partial<Database["public"]["Tables"]["teammate_listings"]["Insert"]>
        Relationships: []
      }
      community_posts: {
        Row: {
          id: string
          author_id: string
          title: string
          body: string
          category: PostCategory
          tags: string[]
          is_anonymous: boolean
          is_pinned: boolean
          is_hidden: boolean
          upvotes_count: number
          comments_count: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          author_id: string
          title: string
          body: string
          category: PostCategory
          tags?: string[]
          is_anonymous?: boolean
          is_pinned?: boolean
          is_hidden?: boolean
          upvotes_count?: number
          comments_count?: number
          created_at?: string
          updated_at?: string
        }
        Update: Partial<Database["public"]["Tables"]["community_posts"]["Insert"]>
        Relationships: []
      }
      community_comments: {
        Row: {
          id: string
          post_id: string
          author_id: string
          parent_comment_id: string | null
          body: string
          is_anonymous: boolean
          is_hidden: boolean
          upvotes_count: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          post_id: string
          author_id: string
          parent_comment_id?: string | null
          body: string
          is_anonymous?: boolean
          is_hidden?: boolean
          upvotes_count?: number
          created_at?: string
          updated_at?: string
        }
        Update: Partial<Database["public"]["Tables"]["community_comments"]["Insert"]>
        Relationships: []
      }
      community_votes: {
        Row: {
          profile_id: string
          target_type: "post" | "comment"
          target_id: string
          value: number
          created_at: string
        }
        Insert: {
          profile_id: string
          target_type: "post" | "comment"
          target_id: string
          value?: number
          created_at?: string
        }
        Update: Partial<Database["public"]["Tables"]["community_votes"]["Insert"]>
        Relationships: []
      }
      learning_resources: {
        Row: {
          id: string
          author_id: string
          title: string
          description: string
          resource_type: ResourceType
          category: string
          tags: string[]
          external_url: string | null
          attachment_path: string | null
          content_markdown: string | null
          difficulty: "beginner" | "intermediate" | "advanced" | null
          department_relevance: string[]
          bookmarks_count: number
          is_hidden: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          author_id: string
          title: string
          description: string
          resource_type: ResourceType
          category: string
          tags?: string[]
          external_url?: string | null
          attachment_path?: string | null
          content_markdown?: string | null
          difficulty?: "beginner" | "intermediate" | "advanced" | null
          department_relevance?: string[]
          bookmarks_count?: number
          is_hidden?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: Partial<Database["public"]["Tables"]["learning_resources"]["Insert"]>
        Relationships: []
      }
      resource_bookmarks: {
        Row: {
          profile_id: string
          resource_id: string
          created_at: string
        }
        Insert: {
          profile_id: string
          resource_id: string
          created_at?: string
        }
        Update: Partial<Database["public"]["Tables"]["resource_bookmarks"]["Insert"]>
        Relationships: []
      }
      conversations: {
        Row: {
          id: string
          type: ConversationType
          team_id: string | null
          direct_key: string | null
          title: string | null
          last_message_at: string | null
          last_message_preview: string | null
          created_at: string
        }
        Insert: {
          id?: string
          type: ConversationType
          team_id?: string | null
          direct_key?: string | null
          title?: string | null
          last_message_at?: string | null
          last_message_preview?: string | null
          created_at?: string
        }
        Update: Partial<Database["public"]["Tables"]["conversations"]["Insert"]>
        Relationships: []
      }
      conversation_participants: {
        Row: {
          conversation_id: string
          profile_id: string
          last_read_at: string
          unread_count: number
          is_muted: boolean
          joined_at: string
        }
        Insert: {
          conversation_id: string
          profile_id: string
          last_read_at?: string
          unread_count?: number
          is_muted?: boolean
          joined_at?: string
        }
        Update: Partial<Database["public"]["Tables"]["conversation_participants"]["Insert"]>
        Relationships: []
      }
      messages: {
        Row: {
          id: string
          conversation_id: string
          sender_id: string
          body: string
          attachments: Json
          is_deleted: boolean
          created_at: string
          edited_at: string | null
        }
        Insert: {
          id?: string
          conversation_id: string
          sender_id: string
          body: string
          attachments?: Json
          is_deleted?: boolean
          created_at?: string
          edited_at?: string | null
        }
        Update: Partial<Database["public"]["Tables"]["messages"]["Insert"]>
        Relationships: []
      }
      notifications: {
        Row: {
          id: string
          recipient_id: string
          actor_id: string | null
          type: string
          title: string
          body: string | null
          href: string
          metadata: Json
          is_read: boolean
          created_at: string
        }
        Insert: {
          id?: string
          recipient_id: string
          actor_id?: string | null
          type: string
          title: string
          body?: string | null
          href: string
          metadata?: Json
          is_read?: boolean
          created_at?: string
        }
        Update: Partial<Database["public"]["Tables"]["notifications"]["Insert"]>
        Relationships: []
      }
      user_blocks: {
        Row: {
          blocker_id: string
          blocked_id: string
          created_at: string
        }
        Insert: {
          blocker_id: string
          blocked_id: string
          created_at?: string
        }
        Update: Partial<Database["public"]["Tables"]["user_blocks"]["Insert"]>
        Relationships: []
      }
      content_reports: {
        Row: {
          id: string
          reporter_id: string
          target_type: ReportTargetType
          target_id: string
          reported_user_id: string | null
          reason: string
          details: string | null
          status: ReportStatus
          reviewed_by: string | null
          resolution_note: string | null
          created_at: string
          resolved_at: string | null
        }
        Insert: {
          id?: string
          reporter_id: string
          target_type: ReportTargetType
          target_id: string
          reported_user_id?: string | null
          reason: string
          details?: string | null
          status?: ReportStatus
          reviewed_by?: string | null
          resolution_note?: string | null
          created_at?: string
          resolved_at?: string | null
        }
        Update: Partial<Database["public"]["Tables"]["content_reports"]["Insert"]>
        Relationships: []
      }
    }
    Views: Record<string, never>
    Functions: {
      get_community_posts: {
        Args: {
          p_search?: string | null
          p_category?: PostCategory | null
          p_tag?: string | null
          p_sort?: string
          p_limit?: number
          p_offset?: number
        }
        Returns: Array<{
          id: string
          title: string
          body: string
          category: PostCategory
          tags: string[]
          is_anonymous: boolean
          is_pinned: boolean
          upvotes_count: number
          comments_count: number
          created_at: string
          updated_at: string
          author_id: string | null
          author_username: string | null
          author_full_name: string
          author_avatar_url: string | null
          author_department: string | null
          author_academic_year: number | null
          is_own_post: boolean
          viewer_has_upvoted: boolean
        }>
      }
      get_community_post_detail: {
        Args: { p_post_id: string }
        Returns: Array<{
          id: string
          title: string
          body: string
          category: PostCategory
          tags: string[]
          is_anonymous: boolean
          is_pinned: boolean
          is_hidden: boolean
          upvotes_count: number
          comments_count: number
          created_at: string
          updated_at: string
          author_id: string | null
          author_username: string | null
          author_full_name: string
          author_avatar_url: string | null
          author_department: string | null
          author_academic_year: number | null
          is_own_post: boolean
          viewer_has_upvoted: boolean
        }>
      }
      get_community_comments: {
        Args: { p_post_id: string }
        Returns: Array<{
          id: string
          post_id: string
          parent_comment_id: string | null
          body: string
          is_anonymous: boolean
          upvotes_count: number
          created_at: string
          author_id: string | null
          author_username: string | null
          author_full_name: string
          author_avatar_url: string | null
          author_department: string | null
          author_academic_year: number | null
          is_own_comment: boolean
          viewer_has_upvoted: boolean
        }>
      }
      search_profiles: {
        Args: {
          p_search?: string | null
          p_departments?: string[] | null
          p_years?: number[] | null
          p_skill_slugs?: string[] | null
          p_only_mentors?: boolean
          p_limit?: number
          p_offset?: number
        }
        Returns: Array<{
          id: string
          username: string
          full_name: string
          avatar_url: string | null
          headline: string | null
          degree_program: DegreeProgram
          department: string
          academic_year: number
          semester: number
          is_mentor: boolean
          mentor_capacity: number
          mentor_headline: string | null
          availability_note: string | null
          relevance: number
        }>
      }
      search_teams: {
        Args: {
          p_search?: string | null
          p_categories?: TeamCategory[] | null
          p_skills?: string[] | null
          p_only_open?: boolean
          p_limit?: number
          p_offset?: number
        }
        Returns: Array<{
          id: string
          leader_id: string
          title: string
          slug: string
          description: string
          category: TeamCategory
          required_skills: string[]
          preferred_experience: string | null
          open_roles: Json
          max_members: number
          recruitment_status: RecruitmentStatus
          target_years: number[]
          cross_department_open: boolean
          event_deadline: string | null
          created_at: string
          member_count: number
        }>
      }
      search_teammate_listings: {
        Args: {
          p_search?: string | null
          p_categories?: TeamCategory[] | null
          p_skills?: string[] | null
          p_limit?: number
          p_offset?: number
        }
        Returns: Array<{
          id: string
          profile_id: string
          headline: string
          bio: string
          preferred_categories: TeamCategory[]
          skills: string[]
          preferred_roles: string[]
          availability: string | null
          created_at: string
        }>
      }
      search_learning_resources: {
        Args: {
          p_search?: string | null
          p_types?: ResourceType[] | null
          p_category?: string | null
          p_difficulty?: string | null
          p_only_bookmarked?: boolean
          p_limit?: number
          p_offset?: number
        }
        Returns: Array<{
          id: string
          author_id: string
          title: string
          description: string
          resource_type: ResourceType
          category: string
          tags: string[]
          external_url: string | null
          attachment_path: string | null
          content_markdown: string | null
          difficulty: string | null
          department_relevance: string[]
          bookmarks_count: number
          created_at: string
          viewer_has_bookmarked: boolean
        }>
      }
      get_or_create_direct_conversation: {
        Args: { p_other_user_id: string }
        Returns: string
      }
      mark_conversation_read: {
        Args: { p_conversation_id: string }
        Returns: undefined
      }
      is_blocked_between: {
        Args: { a: string; b: string }
        Returns: boolean
      }
    }
    Enums: {
      degree_program: DegreeProgram
      profile_visibility: ProfileVisibility
      skill_intent: SkillIntent
      request_status: RequestStatus
      mentorship_status: MentorshipStatus
      team_category: TeamCategory
      recruitment_status: RecruitmentStatus
      post_category: PostCategory
      resource_type: ResourceType
      conversation_type: ConversationType
      report_target_type: ReportTargetType
      report_status: ReportStatus
      user_role: UserRole
    }
    CompositeTypes: Record<string, never>
  }
}
