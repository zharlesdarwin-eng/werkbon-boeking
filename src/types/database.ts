export type BookingStatus = "nieuw" | "bevestigd" | "afgerond" | "geannuleerd";
export type OrgMemberRole = "owner" | "staff";

export type Organization = {
  id: string;
  name: string;
  slug: string;
  contact_email: string;
  phone: string | null;
  city: string | null;
  calendar_token: string;
  created_at: string;
};

export type OrganizationMember = {
  id: string;
  organization_id: string;
  user_id: string;
  role: OrgMemberRole;
  created_at: string;
};

export type Service = {
  id: string;
  organization_id: string;
  name: string;
  description: string | null;
  duration_min: number;
  base_price_eur: number;
  is_active: boolean;
  created_at: string;
};

export type AvailabilityRule = {
  id: string;
  organization_id: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
};

export type Booking = {
  id: string;
  organization_id: string;
  service_id: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string | null;
  notes: string | null;
  start_at: string;
  end_at: string;
  estimated_price_eur: number;
  status: BookingStatus;
  internal_notes: string | null;
  created_at: string;
};

export type Database = {
  public: {
    Tables: {
      organizations: {
        Row: Organization;
        Insert: {
          id?: string;
          name: string;
          slug: string;
          contact_email: string;
          phone?: string | null;
          city?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          slug?: string;
          contact_email?: string;
          phone?: string | null;
          city?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      organization_members: {
        Row: OrganizationMember;
        Insert: {
          id?: string;
          organization_id: string;
          user_id: string;
          role?: OrgMemberRole;
          created_at?: string;
        };
        Update: {
          id?: string;
          organization_id?: string;
          user_id?: string;
          role?: OrgMemberRole;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "organization_members_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
        ];
      };
      services: {
        Row: Service;
        Insert: {
          id?: string;
          organization_id: string;
          name: string;
          description?: string | null;
          duration_min: number;
          base_price_eur: number;
          is_active?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          organization_id?: string;
          name?: string;
          description?: string | null;
          duration_min?: number;
          base_price_eur?: number;
          is_active?: boolean;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "services_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
        ];
      };
      availability_rules: {
        Row: AvailabilityRule;
        Insert: {
          id?: string;
          organization_id: string;
          day_of_week: number;
          start_time: string;
          end_time: string;
        };
        Update: {
          id?: string;
          organization_id?: string;
          day_of_week?: number;
          start_time?: string;
          end_time?: string;
        };
        Relationships: [
          {
            foreignKeyName: "availability_rules_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
        ];
      };
      bookings: {
        Row: Booking;
        Insert: {
          id?: string;
          organization_id: string;
          service_id: string;
          customer_name: string;
          customer_email: string;
          customer_phone?: string | null;
          notes?: string | null;
          start_at: string;
          end_at: string;
          estimated_price_eur: number;
          status?: BookingStatus;
          internal_notes?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          organization_id?: string;
          service_id?: string;
          customer_name?: string;
          customer_email?: string;
          customer_phone?: string | null;
          notes?: string | null;
          start_at?: string;
          end_at?: string;
          estimated_price_eur?: number;
          status?: BookingStatus;
          internal_notes?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "bookings_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "bookings_service_id_fkey";
            columns: ["service_id"];
            isOneToOne: false;
            referencedRelation: "services";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: Record<string, never>;
    Functions: {
      is_org_member: {
        Args: { target_org_id: string };
        Returns: boolean;
      };
      get_public_organization_by_slug: {
        Args: { target_slug: string };
        Returns: Array<{
          id: string;
          name: string;
          slug: string;
          city: string | null;
          phone: string | null;
          contact_email: string;
        }>;
      };
      get_busy_slots_for_org: {
        Args: {
          target_org_id: string;
          range_start: string;
          range_end: string;
        };
        Returns: Array<{
          start_at: string;
          end_at: string;
        }>;
      };
      create_public_booking: {
        Args: {
          p_organization_id: string;
          p_service_id: string;
          p_customer_name: string;
          p_customer_email: string;
          p_customer_phone: string | null;
          p_notes: string | null;
          p_start_at: string;
          p_end_at: string;
          p_estimated_price_eur: number;
        };
        Returns: string;
      };
      get_booking_for_manage: {
        Args: { p_booking_id: string };
        Returns: Array<{
          id: string;
          organization_id: string;
          organization_name: string;
          organization_slug: string;
          service_name: string;
          duration_min: number;
          customer_name: string;
          customer_email: string;
          start_at: string;
          end_at: string;
          estimated_price_eur: number;
          status: BookingStatus;
        }>;
      };
      cancel_public_booking: {
        Args: { p_booking_id: string };
        Returns: boolean;
      };
      get_calendar_bookings_by_token: {
        Args: { p_calendar_token: string };
        Returns: Array<{
          organization_name: string;
          booking_id: string;
          service_name: string;
          customer_name: string;
          customer_email: string;
          notes: string | null;
          start_at: string;
          end_at: string;
          status: BookingStatus;
        }>;
      };
    };
    Enums: {
      booking_status: BookingStatus;
      org_member_role: OrgMemberRole;
    };
    CompositeTypes: Record<string, never>;
  };
}
