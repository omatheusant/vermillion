export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      audit_events: {
        Row: {
          action: string;
          actor_id: string | null;
          character_id: string | null;
          chronicle_id: string | null;
          created_at: string;
          id: string;
          justification: string | null;
          payload: NonNullable<Json>;
        };
        ComputedFields: never;
        Insert: {
          action: string;
          actor_id?: string | null;
          character_id?: string | null;
          chronicle_id?: string | null;
          created_at?: string;
          id?: string;
          justification?: string | null;
          payload?: NonNullable<Json>;
        };
        Update: {
          action?: string;
          actor_id?: string | null;
          character_id?: string | null;
          chronicle_id?: string | null;
          created_at?: string;
          id?: string;
          justification?: string | null;
          payload?: NonNullable<Json>;
        };
        Relationships: [
          {
            foreignKeyName: "audit_events_actor_id_fkey";
            columns: ["actor_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "audit_events_actor_id_fkey";
            columns: ["actor_id"];
            isOneToOne: false;
            referencedRelation: "public_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "audit_events_character_id_fkey";
            columns: ["character_id"];
            isOneToOne: false;
            referencedRelation: "characters";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "audit_events_character_id_fkey";
            columns: ["character_id"];
            isOneToOne: false;
            referencedRelation: "public_characters";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "audit_events_chronicle_id_fkey";
            columns: ["chronicle_id"];
            isOneToOne: false;
            referencedRelation: "chronicles";
            referencedColumns: ["id"];
          },
        ];
      };
      character_advantages: {
        Row: {
          character_id: string;
          created_at: string;
          custom_label: string | null;
          dots: number;
          id: string;
          kind: string;
          ref_id: string | null;
          source: Database["public"]["Enums"]["character_advantage_source"];
        };
        ComputedFields: never;
        Insert: {
          character_id: string;
          created_at?: string;
          custom_label?: string | null;
          dots: number;
          id?: string;
          kind: string;
          ref_id?: string | null;
          source?: Database["public"]["Enums"]["character_advantage_source"];
        };
        Update: {
          character_id?: string;
          created_at?: string;
          custom_label?: string | null;
          dots?: number;
          id?: string;
          kind?: string;
          ref_id?: string | null;
          source?: Database["public"]["Enums"]["character_advantage_source"];
        };
        Relationships: [
          {
            foreignKeyName: "character_advantages_character_id_fkey";
            columns: ["character_id"];
            isOneToOne: false;
            referencedRelation: "characters";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "character_advantages_character_id_fkey";
            columns: ["character_id"];
            isOneToOne: false;
            referencedRelation: "public_characters";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "character_advantages_ref_id_fkey";
            columns: ["ref_id"];
            isOneToOne: false;
            referencedRelation: "reference_advantages";
            referencedColumns: ["id"];
          },
        ];
      };
      character_attributes: {
        Row: {
          attribute_id: string;
          character_id: string;
          value: number;
        };
        ComputedFields: never;
        Insert: {
          attribute_id: string;
          character_id: string;
          value: number;
        };
        Update: {
          attribute_id?: string;
          character_id?: string;
          value?: number;
        };
        Relationships: [
          {
            foreignKeyName: "character_attributes_character_id_fkey";
            columns: ["character_id"];
            isOneToOne: false;
            referencedRelation: "characters";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "character_attributes_character_id_fkey";
            columns: ["character_id"];
            isOneToOne: false;
            referencedRelation: "public_characters";
            referencedColumns: ["id"];
          },
        ];
      };
      character_convictions: {
        Row: {
          character_id: string;
          created_at: string;
          id: string;
          label: string;
          position: number;
        };
        ComputedFields: never;
        Insert: {
          character_id: string;
          created_at?: string;
          id?: string;
          label: string;
          position?: number;
        };
        Update: {
          character_id?: string;
          created_at?: string;
          id?: string;
          label?: string;
          position?: number;
        };
        Relationships: [
          {
            foreignKeyName: "character_convictions_character_id_fkey";
            columns: ["character_id"];
            isOneToOne: false;
            referencedRelation: "characters";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "character_convictions_character_id_fkey";
            columns: ["character_id"];
            isOneToOne: false;
            referencedRelation: "public_characters";
            referencedColumns: ["id"];
          },
        ];
      };
      character_details: {
        Row: {
          generation: number | null;
          resonance: string | null;
          distinguishing_features: string | null;
          birth_date: string | null;
          embrace_age: number | null;
          public_story: string | null;
          creation_choices: Json | null;
          suspect_sect: string | null;
          public_clan_id: string | null;
          creation_review: boolean;
          after_embrace: string | null;
          ambition: string | null;
          apparent_age: number | null;
          appearance: string | null;
          character_id: string;
          concept: string | null;
          desire: string | null;
          embrace_account: string | null;
          embrace_date: string | null;
          haven_notes: string | null;
          human_history: string | null;
          nationality: string | null;
          occupation: string | null;
          personality: string | null;
          portrait_media_id: string | null;
          possessions: string | null;
          private_notes: string | null;
          real_age: number | null;
          real_name: string | null;
          relationships: string | null;
          sire_name: string | null;
          social_name: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          birth_date?: string | null;
          embrace_age?: number | null;
          public_story?: string | null;
          creation_choices?: Json | null;
          suspect_sect?: string | null;
          public_clan_id?: string | null;
          creation_review?: boolean;
          after_embrace?: string | null;
          ambition?: string | null;
          apparent_age?: number | null;
          appearance?: string | null;
          character_id: string;
          concept?: string | null;
          desire?: string | null;
          embrace_account?: string | null;
          embrace_date?: string | null;
          haven_notes?: string | null;
          human_history?: string | null;
          nationality?: string | null;
          occupation?: string | null;
          personality?: string | null;
          portrait_media_id?: string | null;
          possessions?: string | null;
          private_notes?: string | null;
          real_age?: number | null;
          real_name?: string | null;
          relationships?: string | null;
          sire_name?: string | null;
          social_name?: string | null;
          updated_at?: string;
        };
        Update: {
          birth_date?: string | null;
          embrace_age?: number | null;
          public_story?: string | null;
          creation_choices?: Json | null;
          suspect_sect?: string | null;
          public_clan_id?: string | null;
          creation_review?: boolean;
          after_embrace?: string | null;
          ambition?: string | null;
          apparent_age?: number | null;
          appearance?: string | null;
          character_id?: string;
          concept?: string | null;
          desire?: string | null;
          embrace_account?: string | null;
          embrace_date?: string | null;
          haven_notes?: string | null;
          human_history?: string | null;
          nationality?: string | null;
          occupation?: string | null;
          personality?: string | null;
          portrait_media_id?: string | null;
          possessions?: string | null;
          private_notes?: string | null;
          real_age?: number | null;
          real_name?: string | null;
          relationships?: string | null;
          sire_name?: string | null;
          social_name?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "character_details_character_id_fkey";
            columns: ["character_id"];
            isOneToOne: true;
            referencedRelation: "characters";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "character_details_public_clan_id_fkey";
            columns: ["public_clan_id"];
            isOneToOne: false;
            referencedRelation: "reference_clans";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "character_details_character_id_fkey";
            columns: ["character_id"];
            isOneToOne: true;
            referencedRelation: "public_characters";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "character_details_portrait_media_id_fkey";
            columns: ["portrait_media_id"];
            isOneToOne: false;
            referencedRelation: "media_assets";
            referencedColumns: ["id"];
          },
        ];
      };
      character_disciplines: {
        Row: {
          character_id: string;
          created_at: string;
          discipline_id: string;
          id: string;
          notes: string | null;
          source: Database["public"]["Enums"]["character_discipline_source"];
          value: number;
        };
        ComputedFields: never;
        Insert: {
          character_id: string;
          created_at?: string;
          discipline_id: string;
          id?: string;
          notes?: string | null;
          source?: Database["public"]["Enums"]["character_discipline_source"];
          value: number;
        };
        Update: {
          character_id?: string;
          created_at?: string;
          discipline_id?: string;
          id?: string;
          notes?: string | null;
          source?: Database["public"]["Enums"]["character_discipline_source"];
          value?: number;
        };
        Relationships: [
          {
            foreignKeyName: "character_disciplines_character_id_fkey";
            columns: ["character_id"];
            isOneToOne: false;
            referencedRelation: "characters";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "character_disciplines_character_id_fkey";
            columns: ["character_id"];
            isOneToOne: false;
            referencedRelation: "public_characters";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "character_disciplines_discipline_id_fkey";
            columns: ["discipline_id"];
            isOneToOne: false;
            referencedRelation: "reference_disciplines";
            referencedColumns: ["id"];
          },
        ];
      };
      character_edit_sessions: {
        Row: {
          character_id: string;
          client_label: string | null;
          last_seen_at: string;
          session_id: string;
          step: number;
        };
        ComputedFields: never;
        Insert: {
          character_id: string;
          client_label?: string | null;
          last_seen_at?: string;
          session_id: string;
          step: number;
        };
        Update: {
          character_id?: string;
          client_label?: string | null;
          last_seen_at?: string;
          session_id?: string;
          step?: number;
        };
        Relationships: [
          {
            foreignKeyName: "character_edit_sessions_character_id_fkey";
            columns: ["character_id"];
            isOneToOne: false;
            referencedRelation: "characters";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "character_edit_sessions_character_id_fkey";
            columns: ["character_id"];
            isOneToOne: false;
            referencedRelation: "public_characters";
            referencedColumns: ["id"];
          },
        ];
      };
      character_flaws: {
        Row: {
          character_id: string;
          created_at: string;
          custom_label: string | null;
          dots: number;
          id: string;
          ref_id: string | null;
          source: Database["public"]["Enums"]["character_advantage_source"];
        };
        ComputedFields: never;
        Insert: {
          character_id: string;
          created_at?: string;
          custom_label?: string | null;
          dots: number;
          id?: string;
          ref_id?: string | null;
          source?: Database["public"]["Enums"]["character_advantage_source"];
        };
        Update: {
          character_id?: string;
          created_at?: string;
          custom_label?: string | null;
          dots?: number;
          id?: string;
          ref_id?: string | null;
          source?: Database["public"]["Enums"]["character_advantage_source"];
        };
        Relationships: [
          {
            foreignKeyName: "character_flaws_character_id_fkey";
            columns: ["character_id"];
            isOneToOne: false;
            referencedRelation: "characters";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "character_flaws_character_id_fkey";
            columns: ["character_id"];
            isOneToOne: false;
            referencedRelation: "public_characters";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "character_flaws_ref_id_fkey";
            columns: ["ref_id"];
            isOneToOne: false;
            referencedRelation: "reference_advantages";
            referencedColumns: ["id"];
          },
        ];
      };
      character_note_entries: {
        Row: {
          author_id: string | null;
          portal_author: Json | null;
          body: string;
          chronicle_id: string;
          created_at: string;
          id: string;
          note_id: string;
        };
        ComputedFields: never;
        Insert: {
          author_id?: string | null;
          portal_author?: Json | null;
          body: string;
          chronicle_id: string;
          created_at?: string;
          id?: string;
          note_id: string;
        };
        Update: {
          author_id?: string | null;
          portal_author?: Json | null;
          body?: string;
          chronicle_id?: string;
          created_at?: string;
          id?: string;
          note_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "character_note_entries_author_id_fkey";
            columns: ["author_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "character_note_entries_author_id_fkey";
            columns: ["author_id"];
            isOneToOne: false;
            referencedRelation: "public_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "character_note_entries_chronicle_id_fkey";
            columns: ["chronicle_id"];
            isOneToOne: false;
            referencedRelation: "chronicles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "character_note_entries_note_id_fkey";
            columns: ["note_id"];
            isOneToOne: false;
            referencedRelation: "character_notes";
            referencedColumns: ["id"];
          },
        ];
      };
      character_notes: {
        Row: {
          author_id: string | null;
          portal_author: Json | null;
          body: string;
          category: Database["public"]["Enums"]["character_note_category"];
          character_id: string;
          chronicle_id: string;
          created_at: string;
          id: string;
          title: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          author_id?: string | null;
          portal_author?: Json | null;
          body: string;
          category?: Database["public"]["Enums"]["character_note_category"];
          character_id: string;
          chronicle_id: string;
          created_at?: string;
          id?: string;
          title?: string | null;
          updated_at?: string;
        };
        Update: {
          author_id?: string | null;
          portal_author?: Json | null;
          body?: string;
          category?: Database["public"]["Enums"]["character_note_category"];
          character_id?: string;
          chronicle_id?: string;
          created_at?: string;
          id?: string;
          title?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "character_notes_author_id_fkey";
            columns: ["author_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "character_notes_author_id_fkey";
            columns: ["author_id"];
            isOneToOne: false;
            referencedRelation: "public_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "character_notes_character_id_fkey";
            columns: ["character_id"];
            isOneToOne: false;
            referencedRelation: "characters";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "character_notes_character_id_fkey";
            columns: ["character_id"];
            isOneToOne: false;
            referencedRelation: "public_characters";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "character_notes_chronicle_id_fkey";
            columns: ["chronicle_id"];
            isOneToOne: false;
            referencedRelation: "chronicles";
            referencedColumns: ["id"];
          },
        ];
      };
      character_powers: {
        Row: {
          character_id: string;
          created_at: string;
          custom_level: number | null;
          custom_name: string | null;
          custom_summary: string | null;
          discipline_id: string;
          granted_by_narrator_id: string | null;
          id: string;
          power_ref_id: string | null;
          source_reference: string | null;
        };
        ComputedFields: never;
        Insert: {
          character_id: string;
          created_at?: string;
          custom_level?: number | null;
          custom_name?: string | null;
          custom_summary?: string | null;
          discipline_id: string;
          granted_by_narrator_id?: string | null;
          id?: string;
          power_ref_id?: string | null;
          source_reference?: string | null;
        };
        Update: {
          character_id?: string;
          created_at?: string;
          custom_level?: number | null;
          custom_name?: string | null;
          custom_summary?: string | null;
          discipline_id?: string;
          granted_by_narrator_id?: string | null;
          id?: string;
          power_ref_id?: string | null;
          source_reference?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "character_powers_character_id_fkey";
            columns: ["character_id"];
            isOneToOne: false;
            referencedRelation: "characters";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "character_powers_character_id_fkey";
            columns: ["character_id"];
            isOneToOne: false;
            referencedRelation: "public_characters";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "character_powers_discipline_id_fkey";
            columns: ["discipline_id"];
            isOneToOne: false;
            referencedRelation: "reference_disciplines";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "character_powers_granted_by_narrator_id_fkey";
            columns: ["granted_by_narrator_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "character_powers_granted_by_narrator_id_fkey";
            columns: ["granted_by_narrator_id"];
            isOneToOne: false;
            referencedRelation: "public_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "character_powers_power_ref_id_fkey";
            columns: ["power_ref_id"];
            isOneToOne: false;
            referencedRelation: "reference_powers";
            referencedColumns: ["id"];
          },
        ];
      };
      character_revisions: {
        Row: {
          character_id: string;
          created_at: string;
          created_by: string | null;
          id: string;
          reason: Database["public"]["Enums"]["character_revision_reason"];
          snapshot: NonNullable<Json>;
        };
        ComputedFields: never;
        Insert: {
          character_id: string;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          reason: Database["public"]["Enums"]["character_revision_reason"];
          snapshot: NonNullable<Json>;
        };
        Update: {
          character_id?: string;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          reason?: Database["public"]["Enums"]["character_revision_reason"];
          snapshot?: NonNullable<Json>;
        };
        Relationships: [
          {
            foreignKeyName: "character_revisions_character_id_fkey";
            columns: ["character_id"];
            isOneToOne: false;
            referencedRelation: "characters";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "character_revisions_character_id_fkey";
            columns: ["character_id"];
            isOneToOne: false;
            referencedRelation: "public_characters";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "character_revisions_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "character_revisions_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "public_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      character_skills: {
        Row: {
          character_id: string;
          skill_id: string;
          value: number;
        };
        ComputedFields: never;
        Insert: {
          character_id: string;
          skill_id: string;
          value: number;
        };
        Update: {
          character_id?: string;
          skill_id?: string;
          value?: number;
        };
        Relationships: [
          {
            foreignKeyName: "character_skills_character_id_fkey";
            columns: ["character_id"];
            isOneToOne: false;
            referencedRelation: "characters";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "character_skills_character_id_fkey";
            columns: ["character_id"];
            isOneToOne: false;
            referencedRelation: "public_characters";
            referencedColumns: ["id"];
          },
        ];
      };
      character_specializations: {
        Row: {
          origin: string | null;
          character_id: string;
          created_at: string;
          id: string;
          is_free: boolean;
          label: string;
          skill_id: string;
        };
        ComputedFields: never;
        Insert: {
          origin?: string | null;
          character_id: string;
          created_at?: string;
          id?: string;
          is_free?: boolean;
          label: string;
          skill_id: string;
        };
        Update: {
          origin?: string | null;
          character_id?: string;
          created_at?: string;
          id?: string;
          is_free?: boolean;
          label?: string;
          skill_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "character_specializations_character_id_fkey";
            columns: ["character_id"];
            isOneToOne: false;
            referencedRelation: "characters";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "character_specializations_character_id_fkey";
            columns: ["character_id"];
            isOneToOne: false;
            referencedRelation: "public_characters";
            referencedColumns: ["id"];
          },
        ];
      };
      character_touchstones: {
        Row: {
          bond: string | null;
          character_id: string;
          conviction_id: string | null;
          created_at: string;
          id: string;
          is_private: boolean;
          meaning: string | null;
          name: string;
          status: string | null;
        };
        ComputedFields: never;
        Insert: {
          bond?: string | null;
          character_id: string;
          conviction_id?: string | null;
          created_at?: string;
          id?: string;
          is_private?: boolean;
          meaning?: string | null;
          name: string;
          status?: string | null;
        };
        Update: {
          bond?: string | null;
          character_id?: string;
          conviction_id?: string | null;
          created_at?: string;
          id?: string;
          is_private?: boolean;
          meaning?: string | null;
          name?: string;
          status?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "character_touchstones_character_id_fkey";
            columns: ["character_id"];
            isOneToOne: false;
            referencedRelation: "characters";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "character_touchstones_character_id_fkey";
            columns: ["character_id"];
            isOneToOne: false;
            referencedRelation: "public_characters";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "character_touchstones_conviction_id_fkey";
            columns: ["conviction_id"];
            isOneToOne: false;
            referencedRelation: "character_convictions";
            referencedColumns: ["id"];
          },
        ];
      };
      character_tracks: {
        Row: {
          blood_potency: number;
          character_id: string;
          health_aggravated: number;
          health_max: number;
          health_superficial: number;
          humanity: number;
          hunger: number;
          updated_at: string;
          willpower_aggravated: number;
          willpower_max: number;
          willpower_superficial: number;
        };
        ComputedFields: never;
        Insert: {
          blood_potency?: number;
          character_id: string;
          health_aggravated?: number;
          health_max?: number;
          health_superficial?: number;
          humanity?: number;
          hunger?: number;
          updated_at?: string;
          willpower_aggravated?: number;
          willpower_max?: number;
          willpower_superficial?: number;
        };
        Update: {
          blood_potency?: number;
          character_id?: string;
          health_aggravated?: number;
          health_max?: number;
          health_superficial?: number;
          humanity?: number;
          hunger?: number;
          updated_at?: string;
          willpower_aggravated?: number;
          willpower_max?: number;
          willpower_superficial?: number;
        };
        Relationships: [
          {
            foreignKeyName: "character_tracks_character_id_fkey";
            columns: ["character_id"];
            isOneToOne: true;
            referencedRelation: "characters";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "character_tracks_character_id_fkey";
            columns: ["character_id"];
            isOneToOne: true;
            referencedRelation: "public_characters";
            referencedColumns: ["id"];
          },
        ];
      };
      characters: {
        Row: {
          edit_window: string | null;
          chronicle_id: string;
          clan_id: string | null;
          created_at: string;
          creation_step: number;
          id: string;
          lineage: Database["public"]["Enums"]["character_lineage"];
          name: string;
          owner_id: string;
          public_share_token: string | null;
          ruleset_version: string;
          sect: Database["public"]["Enums"]["character_sect"] | null;
          skill_preset: string | null;
          slot_number: number | null;
          slug: string | null;
          status: Database["public"]["Enums"]["character_status"];
          updated_at: string;
          version: number;
          visibility: Database["public"]["Enums"]["character_visibility"];
        };
        ComputedFields: never;
        Insert: {
          chronicle_id: string;
          clan_id?: string | null;
          created_at?: string;
          creation_step?: number;
          id?: string;
          lineage?: Database["public"]["Enums"]["character_lineage"];
          name: string;
          owner_id: string;
          public_share_token?: string | null;
          ruleset_version?: string;
          sect?: Database["public"]["Enums"]["character_sect"] | null;
          skill_preset?: string | null;
          slot_number?: number | null;
          slug?: string | null;
          status?: Database["public"]["Enums"]["character_status"];
          updated_at?: string;
          version?: number;
          visibility?: Database["public"]["Enums"]["character_visibility"];
        };
        Update: {
          chronicle_id?: string;
          clan_id?: string | null;
          created_at?: string;
          creation_step?: number;
          id?: string;
          lineage?: Database["public"]["Enums"]["character_lineage"];
          name?: string;
          owner_id?: string;
          public_share_token?: string | null;
          ruleset_version?: string;
          sect?: Database["public"]["Enums"]["character_sect"] | null;
          skill_preset?: string | null;
          slot_number?: number | null;
          slug?: string | null;
          status?: Database["public"]["Enums"]["character_status"];
          updated_at?: string;
          version?: number;
          visibility?: Database["public"]["Enums"]["character_visibility"];
        };
        Relationships: [
          {
            foreignKeyName: "characters_chronicle_id_fkey";
            columns: ["chronicle_id"];
            isOneToOne: false;
            referencedRelation: "chronicles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "characters_clan_id_fkey";
            columns: ["clan_id"];
            isOneToOne: false;
            referencedRelation: "reference_clans";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "characters_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "characters_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "public_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      chronicle_memberships: {
        Row: {
          chronicle_id: string;
          created_at: string;
          id: string;
          invited_by: string | null;
          role: Database["public"]["Enums"]["chronicle_role"];
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          chronicle_id: string;
          created_at?: string;
          id?: string;
          invited_by?: string | null;
          role: Database["public"]["Enums"]["chronicle_role"];
          user_id: string;
        };
        Update: {
          chronicle_id?: string;
          created_at?: string;
          id?: string;
          invited_by?: string | null;
          role?: Database["public"]["Enums"]["chronicle_role"];
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "chronicle_memberships_chronicle_id_fkey";
            columns: ["chronicle_id"];
            isOneToOne: false;
            referencedRelation: "chronicles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "chronicle_memberships_invited_by_fkey";
            columns: ["invited_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "chronicle_memberships_invited_by_fkey";
            columns: ["invited_by"];
            isOneToOne: false;
            referencedRelation: "public_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "chronicle_memberships_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "chronicle_memberships_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "public_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      chronicles: {
        Row: {
          created_at: string;
          id: string;
          name: string;
          settings: NonNullable<Json>;
          slug: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          name: string;
          settings?: NonNullable<Json>;
          slug: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          name?: string;
          settings?: NonNullable<Json>;
          slug?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      darkgram_discord_webhook: {
        Row: {
          channel_id: string;
          updated_at: string;
          webhook_id: string;
          webhook_token: string;
        };
        ComputedFields: never;
        Insert: {
          channel_id: string;
          updated_at?: string;
          webhook_id: string;
          webhook_token: string;
        };
        Update: {
          channel_id?: string;
          updated_at?: string;
          webhook_id?: string;
          webhook_token?: string;
        };
        Relationships: [];
      };
      discord_bot_settings: {
        Row: {
          connected_at: string | null;
          connected_by: string | null;
          connected_by_discord_id: string | null;
          connected_by_discord_username: string | null;
          darkgram_channel_id: string | null;
          darkgram_stories_channel_id: string | null;
          guild_id: string | null;
          guild_name: string | null;
          id: boolean;
          narration_category_id: string | null;
          narrator_role_ids: string[];
          panel_button_label: string | null;
          panel_channel_id: string | null;
          panel_embed_color: string | null;
          panel_embed_description: string | null;
          panel_embed_footer: string | null;
          panel_embed_title: string | null;
          panel_message_id: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          connected_at?: string | null;
          connected_by?: string | null;
          connected_by_discord_id?: string | null;
          connected_by_discord_username?: string | null;
          darkgram_channel_id?: string | null;
          darkgram_stories_channel_id?: string | null;
          guild_id?: string | null;
          guild_name?: string | null;
          id?: boolean;
          narration_category_id?: string | null;
          narrator_role_ids?: string[];
          panel_button_label?: string | null;
          panel_channel_id?: string | null;
          panel_embed_color?: string | null;
          panel_embed_description?: string | null;
          panel_embed_footer?: string | null;
          panel_embed_title?: string | null;
          panel_message_id?: string | null;
          updated_at?: string;
        };
        Update: {
          connected_at?: string | null;
          connected_by?: string | null;
          connected_by_discord_id?: string | null;
          connected_by_discord_username?: string | null;
          darkgram_channel_id?: string | null;
          darkgram_stories_channel_id?: string | null;
          guild_id?: string | null;
          guild_name?: string | null;
          id?: boolean;
          narration_category_id?: string | null;
          narrator_role_ids?: string[];
          panel_button_label?: string | null;
          panel_channel_id?: string | null;
          panel_embed_color?: string | null;
          panel_embed_description?: string | null;
          panel_embed_footer?: string | null;
          panel_embed_title?: string | null;
          panel_message_id?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "discord_bot_settings_connected_by_fkey";
            columns: ["connected_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "discord_bot_settings_connected_by_fkey";
            columns: ["connected_by"];
            isOneToOne: false;
            referencedRelation: "public_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      library_documents: {
        Row: {
          categories: string[];
          cover_storage_path: string | null;
          created_at: string;
          created_by: string | null;
          description: string | null;
          id: string;
          page_count: number | null;
          pdf_storage_path: string;
          slug: string;
          subtitle: string | null;
          title: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          categories?: string[];
          cover_storage_path?: string | null;
          created_at?: string;
          created_by?: string | null;
          description?: string | null;
          id?: string;
          page_count?: number | null;
          pdf_storage_path: string;
          slug: string;
          subtitle?: string | null;
          title: string;
          updated_at?: string;
        };
        Update: {
          categories?: string[];
          cover_storage_path?: string | null;
          created_at?: string;
          created_by?: string | null;
          description?: string | null;
          id?: string;
          page_count?: number | null;
          pdf_storage_path?: string;
          slug?: string;
          subtitle?: string | null;
          title?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "library_documents_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "library_documents_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "public_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      locations: {
        Row: {
          area: string | null;
          category: string;
          chronicle_id: string;
          cover_path: string | null;
          created_at: string;
          created_by: string | null;
          facts: NonNullable<Json>;
          gallery_paths: string[];
          id: string;
          name: string;
          quote: string | null;
          slug: string;
          sort_order: number;
          status: string;
          summary: string | null;
          type_label: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          area?: string | null;
          category: string;
          chronicle_id: string;
          cover_path?: string | null;
          created_at?: string;
          created_by?: string | null;
          facts?: NonNullable<Json>;
          gallery_paths?: string[];
          id?: string;
          name: string;
          quote?: string | null;
          slug: string;
          sort_order?: number;
          status?: string;
          summary?: string | null;
          type_label?: string | null;
          updated_at?: string;
        };
        Update: {
          area?: string | null;
          category?: string;
          chronicle_id?: string;
          cover_path?: string | null;
          created_at?: string;
          created_by?: string | null;
          facts?: NonNullable<Json>;
          gallery_paths?: string[];
          id?: string;
          name?: string;
          quote?: string | null;
          slug?: string;
          sort_order?: number;
          status?: string;
          summary?: string | null;
          type_label?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "locations_chronicle_id_fkey";
            columns: ["chronicle_id"];
            isOneToOne: false;
            referencedRelation: "chronicles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "locations_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "locations_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "public_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      media_assets: {
        Row: {
          character_id: string | null;
          created_at: string;
          id: string;
          kind: Database["public"]["Enums"]["media_kind"];
          mime_type: string;
          owner_id: string;
          storage_path: string;
        };
        ComputedFields: never;
        Insert: {
          character_id?: string | null;
          created_at?: string;
          id?: string;
          kind: Database["public"]["Enums"]["media_kind"];
          mime_type: string;
          owner_id: string;
          storage_path: string;
        };
        Update: {
          character_id?: string | null;
          created_at?: string;
          id?: string;
          kind?: Database["public"]["Enums"]["media_kind"];
          mime_type?: string;
          owner_id?: string;
          storage_path?: string;
        };
        Relationships: [
          {
            foreignKeyName: "media_assets_character_id_fkey";
            columns: ["character_id"];
            isOneToOne: false;
            referencedRelation: "characters";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "media_assets_character_id_fkey";
            columns: ["character_id"];
            isOneToOne: false;
            referencedRelation: "public_characters";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "media_assets_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "media_assets_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "public_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      narration_npcs: {
        Row: {
          created_at: string;
          description: string | null;
          id: string;
          is_available: boolean;
          name: string;
          sort_order: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          description?: string | null;
          id?: string;
          is_available?: boolean;
          name: string;
          sort_order?: number;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          description?: string | null;
          id?: string;
          is_available?: boolean;
          name?: string;
          sort_order?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
      narration_scenes: {
        Row: {
          created_at: string;
          description: string | null;
          id: string;
          is_available: boolean;
          name: string;
          sort_order: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          description?: string | null;
          id?: string;
          is_available?: boolean;
          name: string;
          sort_order?: number;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          description?: string | null;
          id?: string;
          is_available?: boolean;
          name?: string;
          sort_order?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
      narration_tickets: {
        Row: {
          channel_id: string | null;
          claimed_at: string | null;
          claimed_by_discord_id: string | null;
          claimed_by_username: string | null;
          closed_at: string | null;
          closed_by_discord_id: string | null;
          closed_by_username: string | null;
          created_at: string;
          discord_user_id: string;
          discord_username: string;
          id: string;
          message_count: number | null;
          npc_id: string | null;
          npc_name: string | null;
          reason: string;
          scene_id: string | null;
          scene_name: string;
          status: Database["public"]["Enums"]["narration_ticket_status"];
          transcript_storage_path: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          channel_id?: string | null;
          claimed_at?: string | null;
          claimed_by_discord_id?: string | null;
          claimed_by_username?: string | null;
          closed_at?: string | null;
          closed_by_discord_id?: string | null;
          closed_by_username?: string | null;
          created_at?: string;
          discord_user_id: string;
          discord_username: string;
          id?: string;
          message_count?: number | null;
          npc_id?: string | null;
          npc_name?: string | null;
          reason: string;
          scene_id?: string | null;
          scene_name: string;
          status?: Database["public"]["Enums"]["narration_ticket_status"];
          transcript_storage_path?: string | null;
          updated_at?: string;
        };
        Update: {
          channel_id?: string | null;
          claimed_at?: string | null;
          claimed_by_discord_id?: string | null;
          claimed_by_username?: string | null;
          closed_at?: string | null;
          closed_by_discord_id?: string | null;
          closed_by_username?: string | null;
          created_at?: string;
          discord_user_id?: string;
          discord_username?: string;
          id?: string;
          message_count?: number | null;
          npc_id?: string | null;
          npc_name?: string | null;
          reason?: string;
          scene_id?: string | null;
          scene_name?: string;
          status?: Database["public"]["Enums"]["narration_ticket_status"];
          transcript_storage_path?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "narration_tickets_npc_id_fkey";
            columns: ["npc_id"];
            isOneToOne: false;
            referencedRelation: "narration_npcs";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "narration_tickets_scene_id_fkey";
            columns: ["scene_id"];
            isOneToOne: false;
            referencedRelation: "narration_scenes";
            referencedColumns: ["id"];
          },
        ];
      };
      npc_note_entries: {
        Row: {
          author_id: string | null;
          body: string;
          chronicle_id: string;
          created_at: string;
          id: string;
          note_id: string;
        };
        ComputedFields: never;
        Insert: {
          author_id?: string | null;
          body: string;
          chronicle_id: string;
          created_at?: string;
          id?: string;
          note_id: string;
        };
        Update: {
          author_id?: string | null;
          body?: string;
          chronicle_id?: string;
          created_at?: string;
          id?: string;
          note_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "npc_note_entries_author_id_fkey";
            columns: ["author_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "npc_note_entries_author_id_fkey";
            columns: ["author_id"];
            isOneToOne: false;
            referencedRelation: "public_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "npc_note_entries_chronicle_id_fkey";
            columns: ["chronicle_id"];
            isOneToOne: false;
            referencedRelation: "chronicles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "npc_note_entries_note_id_fkey";
            columns: ["note_id"];
            isOneToOne: false;
            referencedRelation: "npc_notes";
            referencedColumns: ["id"];
          },
        ];
      };
      npc_notes: {
        Row: {
          author_id: string | null;
          body: string;
          category: Database["public"]["Enums"]["npc_note_category"];
          chronicle_id: string;
          created_at: string;
          id: string;
          npc_id: string;
          title: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          author_id?: string | null;
          body: string;
          category?: Database["public"]["Enums"]["npc_note_category"];
          chronicle_id: string;
          created_at?: string;
          id?: string;
          npc_id: string;
          title?: string | null;
          updated_at?: string;
        };
        Update: {
          author_id?: string | null;
          body?: string;
          category?: Database["public"]["Enums"]["npc_note_category"];
          chronicle_id?: string;
          created_at?: string;
          id?: string;
          npc_id?: string;
          title?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "npc_notes_author_id_fkey";
            columns: ["author_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "npc_notes_author_id_fkey";
            columns: ["author_id"];
            isOneToOne: false;
            referencedRelation: "public_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "npc_notes_chronicle_id_fkey";
            columns: ["chronicle_id"];
            isOneToOne: false;
            referencedRelation: "chronicles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "npc_notes_npc_id_fkey";
            columns: ["npc_id"];
            isOneToOne: false;
            referencedRelation: "npcs";
            referencedColumns: ["id"];
          },
        ];
      };
      npc_private_details: {
        Row: {
          chronicle_id: string;
          npc_id: string;
          private_sections: NonNullable<Json>;
          source_url: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          chronicle_id: string;
          npc_id: string;
          private_sections?: NonNullable<Json>;
          source_url?: string | null;
          updated_at?: string;
        };
        Update: {
          chronicle_id?: string;
          npc_id?: string;
          private_sections?: NonNullable<Json>;
          source_url?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "npc_private_details_chronicle_id_fkey";
            columns: ["chronicle_id"];
            isOneToOne: false;
            referencedRelation: "chronicles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "npc_private_details_npc_id_fkey";
            columns: ["npc_id"];
            isOneToOne: true;
            referencedRelation: "npcs";
            referencedColumns: ["id"];
          },
        ];
      };
      npcs: {
        Row: {
          chronicle_id: string;
          clan_id: string | null;
          created_at: string;
          created_by: string | null;
          domain: string | null;
          gallery_paths: string[];
          id: string;
          name: string;
          npc_group: string;
          portrait_path: string | null;
          quote: string | null;
          role: string | null;
          slug: string;
          sort_order: number;
          status: string;
          summary: string | null;
          updated_at: string;
          vampire_portrait_path: string | null;
        };
        ComputedFields: never;
        Insert: {
          chronicle_id: string;
          clan_id?: string | null;
          created_at?: string;
          created_by?: string | null;
          domain?: string | null;
          gallery_paths?: string[];
          id?: string;
          name: string;
          npc_group?: string;
          portrait_path?: string | null;
          quote?: string | null;
          role?: string | null;
          slug: string;
          sort_order?: number;
          status?: string;
          summary?: string | null;
          updated_at?: string;
          vampire_portrait_path?: string | null;
        };
        Update: {
          chronicle_id?: string;
          clan_id?: string | null;
          created_at?: string;
          created_by?: string | null;
          domain?: string | null;
          gallery_paths?: string[];
          id?: string;
          name?: string;
          npc_group?: string;
          portrait_path?: string | null;
          quote?: string | null;
          role?: string | null;
          slug?: string;
          sort_order?: number;
          status?: string;
          summary?: string | null;
          updated_at?: string;
          vampire_portrait_path?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "npcs_chronicle_id_fkey";
            columns: ["chronicle_id"];
            isOneToOne: false;
            referencedRelation: "chronicles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "npcs_clan_id_fkey";
            columns: ["clan_id"];
            isOneToOne: false;
            referencedRelation: "reference_clans";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "npcs_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "npcs_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "public_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      player_note_entries: {
        Row: {
          author_id: string | null;
          portal_author: Json | null;
          body: string;
          chronicle_id: string;
          created_at: string;
          id: string;
          note_id: string;
        };
        ComputedFields: never;
        Insert: {
          author_id?: string | null;
          portal_author?: Json | null;
          body: string;
          chronicle_id: string;
          created_at?: string;
          id?: string;
          note_id: string;
        };
        Update: {
          author_id?: string | null;
          portal_author?: Json | null;
          body?: string;
          chronicle_id?: string;
          created_at?: string;
          id?: string;
          note_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "player_note_entries_author_id_fkey";
            columns: ["author_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "player_note_entries_author_id_fkey";
            columns: ["author_id"];
            isOneToOne: false;
            referencedRelation: "public_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "player_note_entries_chronicle_id_fkey";
            columns: ["chronicle_id"];
            isOneToOne: false;
            referencedRelation: "chronicles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "player_note_entries_note_id_fkey";
            columns: ["note_id"];
            isOneToOne: false;
            referencedRelation: "player_notes";
            referencedColumns: ["id"];
          },
        ];
      };
      player_notes: {
        Row: {
          author_id: string | null;
          portal_author: Json | null;
          body: string;
          category: Database["public"]["Enums"]["player_note_category"];
          chronicle_id: string;
          created_at: string;
          id: string;
          subject_user_id: string;
          title: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          author_id?: string | null;
          portal_author?: Json | null;
          body: string;
          category?: Database["public"]["Enums"]["player_note_category"];
          chronicle_id: string;
          created_at?: string;
          id?: string;
          subject_user_id: string;
          title?: string | null;
          updated_at?: string;
        };
        Update: {
          author_id?: string | null;
          portal_author?: Json | null;
          body?: string;
          category?: Database["public"]["Enums"]["player_note_category"];
          chronicle_id?: string;
          created_at?: string;
          id?: string;
          subject_user_id?: string;
          title?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "player_notes_author_id_fkey";
            columns: ["author_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "player_notes_author_id_fkey";
            columns: ["author_id"];
            isOneToOne: false;
            referencedRelation: "public_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "player_notes_chronicle_id_fkey";
            columns: ["chronicle_id"];
            isOneToOne: false;
            referencedRelation: "chronicles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "player_notes_subject_user_id_fkey";
            columns: ["subject_user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "player_notes_subject_user_id_fkey";
            columns: ["subject_user_id"];
            isOneToOne: false;
            referencedRelation: "public_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          avatar_media_id: string | null;
          bio: string | null;
          created_at: string;
          display_name: string | null;
          id: string;
          preferences: NonNullable<Json>;
          updated_at: string;
          username: string;
        };
        ComputedFields: never;
        Insert: {
          avatar_media_id?: string | null;
          bio?: string | null;
          created_at?: string;
          display_name?: string | null;
          id: string;
          preferences?: NonNullable<Json>;
          updated_at?: string;
          username: string;
        };
        Update: {
          avatar_media_id?: string | null;
          bio?: string | null;
          created_at?: string;
          display_name?: string | null;
          id?: string;
          preferences?: NonNullable<Json>;
          updated_at?: string;
          username?: string;
        };
        Relationships: [
          {
            foreignKeyName: "fk_profiles_avatar_media";
            columns: ["avatar_media_id"];
            isOneToOne: false;
            referencedRelation: "media_assets";
            referencedColumns: ["id"];
          },
        ];
      };
      reference_advantages: {
        Row: {
          created_at: string;
          dots_max: number;
          dots_min: number;
          id: string;
          kind: Database["public"]["Enums"]["reference_advantage_kind"];
          lineage_restriction: string | null;
          name: string;
          source_document: string | null;
          source_page: string | null;
          summary: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          dots_max?: number;
          dots_min?: number;
          id?: string;
          kind: Database["public"]["Enums"]["reference_advantage_kind"];
          lineage_restriction?: string | null;
          name: string;
          source_document?: string | null;
          source_page?: string | null;
          summary: string;
        };
        Update: {
          created_at?: string;
          dots_max?: number;
          dots_min?: number;
          id?: string;
          kind?: Database["public"]["Enums"]["reference_advantage_kind"];
          lineage_restriction?: string | null;
          name?: string;
          source_document?: string | null;
          source_page?: string | null;
          summary?: string;
        };
        Relationships: [];
      };
      lineage_portraits: {
        Row: { id: string; name: string; portrait_path: string | null }
        Insert: { id: string; name: string; portrait_path?: string | null }
        Update: { portrait_path?: string | null }
        Relationships: []
      }
      reference_clans: {
        Row: {
          portrait_path: string | null;
          bane_summary: string | null;
          compulsion_summary: string | null;
          created_at: string;
          disciplines: string[];
          epithet: string | null;
          flavor_text: string | null;
          id: string;
          name: string;
          source_document: string;
          source_page: string | null;
          strengths_summary: string | null;
          typical_affiliations: string[];
        };
        ComputedFields: never;
        Insert: {
          portrait_path?: string | null;
          bane_summary?: string | null;
          compulsion_summary?: string | null;
          created_at?: string;
          disciplines?: string[];
          epithet?: string | null;
          flavor_text?: string | null;
          id: string;
          name: string;
          source_document: string;
          source_page?: string | null;
          strengths_summary?: string | null;
          typical_affiliations?: string[];
        };
        Update: {
          portrait_path?: string | null;
          bane_summary?: string | null;
          compulsion_summary?: string | null;
          created_at?: string;
          disciplines?: string[];
          epithet?: string | null;
          flavor_text?: string | null;
          id?: string;
          name?: string;
          source_document?: string;
          source_page?: string | null;
          strengths_summary?: string | null;
          typical_affiliations?: string[];
        };
        Relationships: [];
      };
      reference_disciplines: {
        Row: {
          clans: string[];
          created_at: string;
          id: string;
          name: string;
          source_document: string | null;
          source_page: string | null;
        };
        ComputedFields: never;
        Insert: {
          clans?: string[];
          created_at?: string;
          id: string;
          name: string;
          source_document?: string | null;
          source_page?: string | null;
        };
        Update: {
          clans?: string[];
          created_at?: string;
          id?: string;
          name?: string;
          source_document?: string | null;
          source_page?: string | null;
        };
        Relationships: [];
      };
      reference_powers: {
        Row: {
          amalgam: string | null;
          created_at: string;
          discipline_id: string;
          id: string;
          level: number;
          name: string;
          prerequisites: string | null;
          source_document: string | null;
          source_page: string | null;
          summary: string | null;
          verification_status: Database["public"]["Enums"]["reference_verification_status"];
        };
        ComputedFields: never;
        Insert: {
          amalgam?: string | null;
          created_at?: string;
          discipline_id: string;
          id?: string;
          level: number;
          name: string;
          prerequisites?: string | null;
          source_document?: string | null;
          source_page?: string | null;
          summary?: string | null;
          verification_status?: Database["public"]["Enums"]["reference_verification_status"];
        };
        Update: {
          amalgam?: string | null;
          created_at?: string;
          discipline_id?: string;
          id?: string;
          level?: number;
          name?: string;
          prerequisites?: string | null;
          source_document?: string | null;
          source_page?: string | null;
          summary?: string | null;
          verification_status?: Database["public"]["Enums"]["reference_verification_status"];
        };
        Relationships: [
          {
            foreignKeyName: "reference_powers_discipline_id_fkey";
            columns: ["discipline_id"];
            isOneToOne: false;
            referencedRelation: "reference_disciplines";
            referencedColumns: ["id"];
          },
        ];
      };
      reference_predator_types: {
        Row: {
          created_at: string;
          disciplines: string[];
          id: string;
          name: string;
          source_document: string | null;
          source_page: string | null;
          summary: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          disciplines?: string[];
          id: string;
          name: string;
          source_document?: string | null;
          source_page?: string | null;
          summary: string;
        };
        Update: {
          created_at?: string;
          disciplines?: string[];
          id?: string;
          name?: string;
          source_document?: string | null;
          source_page?: string | null;
          summary?: string;
        };
        Relationships: [];
      };
      review_events: {
        Row: {
          action: Database["public"]["Enums"]["review_event_action"];
          character_id: string;
          comment: string | null;
          created_at: string;
          id: string;
          reviewer_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          action: Database["public"]["Enums"]["review_event_action"];
          character_id: string;
          comment?: string | null;
          created_at?: string;
          id?: string;
          reviewer_id?: string | null;
        };
        Update: {
          action?: Database["public"]["Enums"]["review_event_action"];
          character_id?: string;
          comment?: string | null;
          created_at?: string;
          id?: string;
          reviewer_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "review_events_character_id_fkey";
            columns: ["character_id"];
            isOneToOne: false;
            referencedRelation: "characters";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "review_events_character_id_fkey";
            columns: ["character_id"];
            isOneToOne: false;
            referencedRelation: "public_characters";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "review_events_reviewer_id_fkey";
            columns: ["reviewer_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "review_events_reviewer_id_fkey";
            columns: ["reviewer_id"];
            isOneToOne: false;
            referencedRelation: "public_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      social_comments: {
        Row: {
          body: string;
          chronicle_id: string;
          created_at: string;
          id: string;
          post_id: string;
          profile_id: string;
        };
        ComputedFields: never;
        Insert: {
          body: string;
          chronicle_id: string;
          created_at?: string;
          id?: string;
          post_id: string;
          profile_id: string;
        };
        Update: {
          body?: string;
          chronicle_id?: string;
          created_at?: string;
          id?: string;
          post_id?: string;
          profile_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "social_comments_chronicle_id_fkey";
            columns: ["chronicle_id"];
            isOneToOne: false;
            referencedRelation: "chronicles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "social_comments_post_id_fkey";
            columns: ["post_id"];
            isOneToOne: false;
            referencedRelation: "social_posts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "social_comments_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: false;
            referencedRelation: "social_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      social_follows: {
        Row: {
          chronicle_id: string;
          created_at: string;
          followed_id: string;
          follower_id: string;
        };
        ComputedFields: never;
        Insert: {
          chronicle_id: string;
          created_at?: string;
          followed_id: string;
          follower_id: string;
        };
        Update: {
          chronicle_id?: string;
          created_at?: string;
          followed_id?: string;
          follower_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "social_follows_chronicle_id_fkey";
            columns: ["chronicle_id"];
            isOneToOne: false;
            referencedRelation: "chronicles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "social_follows_followed_id_fkey";
            columns: ["followed_id"];
            isOneToOne: false;
            referencedRelation: "social_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "social_follows_follower_id_fkey";
            columns: ["follower_id"];
            isOneToOne: false;
            referencedRelation: "social_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      social_likes: {
        Row: {
          chronicle_id: string;
          created_at: string;
          post_id: string;
          profile_id: string;
        };
        ComputedFields: never;
        Insert: {
          chronicle_id: string;
          created_at?: string;
          post_id: string;
          profile_id: string;
        };
        Update: {
          chronicle_id?: string;
          created_at?: string;
          post_id?: string;
          profile_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "social_likes_chronicle_id_fkey";
            columns: ["chronicle_id"];
            isOneToOne: false;
            referencedRelation: "chronicles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "social_likes_post_id_fkey";
            columns: ["post_id"];
            isOneToOne: false;
            referencedRelation: "social_posts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "social_likes_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: false;
            referencedRelation: "social_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      social_notifications: {
        Row: {
          actor_profile_id: string;
          chronicle_id: string;
          comment_id: string | null;
          created_at: string;
          id: string;
          kind: Database["public"]["Enums"]["social_notification_kind"];
          post_id: string | null;
          read_at: string | null;
          recipient_profile_id: string;
        };
        ComputedFields: never;
        Insert: {
          actor_profile_id: string;
          chronicle_id: string;
          comment_id?: string | null;
          created_at?: string;
          id?: string;
          kind: Database["public"]["Enums"]["social_notification_kind"];
          post_id?: string | null;
          read_at?: string | null;
          recipient_profile_id: string;
        };
        Update: {
          actor_profile_id?: string;
          chronicle_id?: string;
          comment_id?: string | null;
          created_at?: string;
          id?: string;
          kind?: Database["public"]["Enums"]["social_notification_kind"];
          post_id?: string | null;
          read_at?: string | null;
          recipient_profile_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "social_notifications_actor_profile_id_fkey";
            columns: ["actor_profile_id"];
            isOneToOne: false;
            referencedRelation: "social_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "social_notifications_chronicle_id_fkey";
            columns: ["chronicle_id"];
            isOneToOne: false;
            referencedRelation: "chronicles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "social_notifications_comment_id_fkey";
            columns: ["comment_id"];
            isOneToOne: false;
            referencedRelation: "social_comments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "social_notifications_post_id_fkey";
            columns: ["post_id"];
            isOneToOne: false;
            referencedRelation: "social_posts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "social_notifications_recipient_profile_id_fkey";
            columns: ["recipient_profile_id"];
            isOneToOne: false;
            referencedRelation: "social_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      social_photo_tags: {
        Row: {
          chronicle_id: string;
          created_at: string;
          post_id: string;
          profile_id: string;
        };
        ComputedFields: never;
        Insert: {
          chronicle_id: string;
          created_at?: string;
          post_id: string;
          profile_id: string;
        };
        Update: {
          chronicle_id?: string;
          created_at?: string;
          post_id?: string;
          profile_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "social_photo_tags_chronicle_id_fkey";
            columns: ["chronicle_id"];
            isOneToOne: false;
            referencedRelation: "chronicles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "social_photo_tags_post_id_fkey";
            columns: ["post_id"];
            isOneToOne: false;
            referencedRelation: "social_posts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "social_photo_tags_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: false;
            referencedRelation: "social_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      social_post_media: {
        Row: {
          chronicle_id: string;
          height: number | null;
          id: string;
          position: number;
          post_id: string;
          storage_path: string;
          width: number | null;
        };
        ComputedFields: never;
        Insert: {
          chronicle_id: string;
          height?: number | null;
          id?: string;
          position: number;
          post_id: string;
          storage_path: string;
          width?: number | null;
        };
        Update: {
          chronicle_id?: string;
          height?: number | null;
          id?: string;
          position?: number;
          post_id?: string;
          storage_path?: string;
          width?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "social_post_media_chronicle_id_fkey";
            columns: ["chronicle_id"];
            isOneToOne: false;
            referencedRelation: "chronicles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "social_post_media_post_id_fkey";
            columns: ["post_id"];
            isOneToOne: false;
            referencedRelation: "social_posts";
            referencedColumns: ["id"];
          },
        ];
      };
      social_post_tags: {
        Row: {
          chronicle_id: string;
          created_at: string;
          post_id: string;
          tag: string;
        };
        ComputedFields: never;
        Insert: {
          chronicle_id: string;
          created_at?: string;
          post_id: string;
          tag: string;
        };
        Update: {
          chronicle_id?: string;
          created_at?: string;
          post_id?: string;
          tag?: string;
        };
        Relationships: [
          {
            foreignKeyName: "social_post_tags_chronicle_id_fkey";
            columns: ["chronicle_id"];
            isOneToOne: false;
            referencedRelation: "chronicles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "social_post_tags_post_id_fkey";
            columns: ["post_id"];
            isOneToOne: false;
            referencedRelation: "social_posts";
            referencedColumns: ["id"];
          },
        ];
      };
      social_posts: {
        Row: {
          caption: string | null;
          chronicle_id: string;
          created_at: string;
          post_date: string | null;
          feed_at: string;
          discord_channel_id: string | null;
          discord_message_id: string | null;
          discord_status: string;
          discord_webhook_id: string | null;
          extra_likes: number;
          is_pinned: boolean;
          id: string;
          location_id: string | null;
          location_name: string | null;
          profile_id: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          caption?: string | null;
          chronicle_id: string;
          created_at?: string;
          post_date?: string | null;
          feed_at?: string;
          discord_channel_id?: string | null;
          discord_message_id?: string | null;
          discord_status?: string;
          discord_webhook_id?: string | null;
          extra_likes?: number;
          is_pinned?: boolean;
          id?: string;
          location_id?: string | null;
          location_name?: string | null;
          profile_id: string;
          updated_at?: string;
        };
        Update: {
          caption?: string | null;
          chronicle_id?: string;
          created_at?: string;
          post_date?: string | null;
          feed_at?: string;
          discord_channel_id?: string | null;
          discord_message_id?: string | null;
          discord_status?: string;
          discord_webhook_id?: string | null;
          extra_likes?: number;
          is_pinned?: boolean;
          id?: string;
          location_id?: string | null;
          location_name?: string | null;
          profile_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "social_posts_chronicle_id_fkey";
            columns: ["chronicle_id"];
            isOneToOne: false;
            referencedRelation: "chronicles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "social_posts_location_id_fkey";
            columns: ["location_id"];
            isOneToOne: false;
            referencedRelation: "locations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "social_posts_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: false;
            referencedRelation: "social_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      social_profiles: {
        Row: {
          is_other: boolean;
          is_private: boolean;
          avatar_path: string | null;
          bio: string | null;
          character_id: string | null;
          chronicle_id: string;
          created_at: string;
          created_by: string | null;
          display_name: string;
          subtitle: string | null;
          spotify_track_id: string | null;
          extra_followers: number;
          extra_following: number;
          handle: string;
          id: string;
          location_id: string | null;
          npc_id: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          is_other?: boolean;
          is_private?: boolean;
          avatar_path?: string | null;
          bio?: string | null;
          character_id?: string | null;
          chronicle_id: string;
          created_at?: string;
          created_by?: string | null;
          display_name: string;
          subtitle: string | null;
          spotify_track_id?: string | null;
          extra_followers?: number;
          extra_following?: number;
          handle: string;
          id?: string;
          location_id?: string | null;
          npc_id?: string | null;
          updated_at?: string;
        };
        Update: {
          is_other?: boolean;
          is_private?: boolean;
          avatar_path?: string | null;
          bio?: string | null;
          character_id?: string | null;
          chronicle_id?: string;
          created_at?: string;
          created_by?: string | null;
          display_name?: string;
          subtitle?: string | null;
          spotify_track_id?: string | null;
          extra_followers?: number;
          extra_following?: number;
          handle?: string;
          id?: string;
          location_id?: string | null;
          npc_id?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "social_profiles_location_id_fkey";
            columns: ["location_id"];
            isOneToOne: true;
            referencedRelation: "locations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "social_profiles_character_id_fkey";
            columns: ["character_id"];
            isOneToOne: true;
            referencedRelation: "characters";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "social_profiles_character_id_fkey";
            columns: ["character_id"];
            isOneToOne: true;
            referencedRelation: "public_characters";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "social_profiles_chronicle_id_fkey";
            columns: ["chronicle_id"];
            isOneToOne: false;
            referencedRelation: "chronicles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "social_profiles_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "social_profiles_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "public_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "social_profiles_npc_id_fkey";
            columns: ["npc_id"];
            isOneToOne: true;
            referencedRelation: "npcs";
            referencedColumns: ["id"];
          },
        ];
      };
      social_reports: {
        Row: {
          chronicle_id: string;
          created_at: string;
          details: string | null;
          id: string;
          reason: Database["public"]["Enums"]["social_report_reason"];
          reporter_id: string;
          resolution: string | null;
          resolved_at: string | null;
          resolved_by: string | null;
          status: Database["public"]["Enums"]["social_report_status"];
          target_id: string;
          target_kind: Database["public"]["Enums"]["social_report_target"];
        };
        ComputedFields: never;
        Insert: {
          chronicle_id: string;
          created_at?: string;
          details?: string | null;
          id?: string;
          reason: Database["public"]["Enums"]["social_report_reason"];
          reporter_id: string;
          resolution?: string | null;
          resolved_at?: string | null;
          resolved_by?: string | null;
          status?: Database["public"]["Enums"]["social_report_status"];
          target_id: string;
          target_kind: Database["public"]["Enums"]["social_report_target"];
        };
        Update: {
          chronicle_id?: string;
          created_at?: string;
          details?: string | null;
          id?: string;
          reason?: Database["public"]["Enums"]["social_report_reason"];
          reporter_id?: string;
          resolution?: string | null;
          resolved_at?: string | null;
          resolved_by?: string | null;
          status?: Database["public"]["Enums"]["social_report_status"];
          target_id?: string;
          target_kind?: Database["public"]["Enums"]["social_report_target"];
        };
        Relationships: [
          {
            foreignKeyName: "social_reports_chronicle_id_fkey";
            columns: ["chronicle_id"];
            isOneToOne: false;
            referencedRelation: "chronicles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "social_reports_reporter_id_fkey";
            columns: ["reporter_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "social_reports_reporter_id_fkey";
            columns: ["reporter_id"];
            isOneToOne: false;
            referencedRelation: "public_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "social_reports_resolved_by_fkey";
            columns: ["resolved_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "social_reports_resolved_by_fkey";
            columns: ["resolved_by"];
            isOneToOne: false;
            referencedRelation: "public_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      social_requests: {
        Row: {requester:string;recipient:string;created_at:string};
        Insert: never; Update: never; Relationships: [];
      };
      social_close_friends: {
        Row: {owner_id:string;member_id:string};
        Insert: never; Update: never; Relationships: [];
      };
      social_stories: {
        Row: {
          close_only: boolean;
          caption: string | null;
          chronicle_id: string;
          created_at: string;
          discord_channel_id: string | null;
          discord_message_id: string | null;
          discord_status: string;
          discord_webhook_id: string | null;
          expires_at: string;
          height: number | null;
          id: string;
          profile_id: string;
          storage_path: string;
          width: number | null;
        };
        ComputedFields: never;
        Insert: {
          close_only?: boolean;
          caption?: string | null;
          chronicle_id: string;
          created_at?: string;
          discord_channel_id?: string | null;
          discord_message_id?: string | null;
          discord_status?: string;
          discord_webhook_id?: string | null;
          expires_at?: string;
          height?: number | null;
          id?: string;
          profile_id: string;
          storage_path: string;
          width?: number | null;
        };
        Update: {
          close_only?: boolean;
          caption?: string | null;
          chronicle_id?: string;
          created_at?: string;
          discord_channel_id?: string | null;
          discord_message_id?: string | null;
          discord_status?: string;
          discord_webhook_id?: string | null;
          expires_at?: string;
          height?: number | null;
          id?: string;
          profile_id?: string;
          storage_path?: string;
          width?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "social_stories_chronicle_id_fkey";
            columns: ["chronicle_id"];
            isOneToOne: false;
            referencedRelation: "chronicles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "social_stories_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: false;
            referencedRelation: "social_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      social_story_views: {
        Row: {
          chronicle_id: string;
          story_id: string;
          viewed_at: string;
          viewer_profile_id: string;
        };
        ComputedFields: never;
        Insert: {
          chronicle_id: string;
          story_id: string;
          viewed_at?: string;
          viewer_profile_id: string;
        };
        Update: {
          chronicle_id?: string;
          story_id?: string;
          viewed_at?: string;
          viewer_profile_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "social_story_views_chronicle_id_fkey";
            columns: ["chronicle_id"];
            isOneToOne: false;
            referencedRelation: "chronicles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "social_story_views_story_id_fkey";
            columns: ["story_id"];
            isOneToOne: false;
            referencedRelation: "social_stories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "social_story_views_viewer_profile_id_fkey";
            columns: ["viewer_profile_id"];
            isOneToOne: false;
            referencedRelation: "social_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      waitlist_entries: {
        Row: {
          created_at: string;
          discord_username: string;
          email: string;
          id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          discord_username: string;
          email: string;
          id?: string;
        };
        Update: {
          created_at?: string;
          discord_username?: string;
          email?: string;
          id?: string;
        };
        Relationships: [];
      };
      xp_ledger: {
        Row: {
          applied_at: string | null;
          approved_by: string | null;
          category: string;
          character_id: string;
          created_at: string;
          created_by: string | null;
          delta: number;
          id: string;
          reason: string;
        };
        ComputedFields: never;
        Insert: {
          applied_at?: string | null;
          approved_by?: string | null;
          category: string;
          character_id: string;
          created_at?: string;
          created_by?: string | null;
          delta: number;
          id?: string;
          reason: string;
        };
        Update: {
          applied_at?: string | null;
          approved_by?: string | null;
          category?: string;
          character_id?: string;
          created_at?: string;
          created_by?: string | null;
          delta?: number;
          id?: string;
          reason?: string;
        };
        Relationships: [
          {
            foreignKeyName: "xp_ledger_approved_by_fkey";
            columns: ["approved_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "xp_ledger_approved_by_fkey";
            columns: ["approved_by"];
            isOneToOne: false;
            referencedRelation: "public_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "xp_ledger_character_id_fkey";
            columns: ["character_id"];
            isOneToOne: false;
            referencedRelation: "characters";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "xp_ledger_character_id_fkey";
            columns: ["character_id"];
            isOneToOne: false;
            referencedRelation: "public_characters";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "xp_ledger_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "xp_ledger_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "public_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      public_characters: {
        Row: {
          distinguishing_features: string | null;
          sect: Database["public"]["Enums"]["character_sect"] | null;
          public_story: string | null;
          ambition: string | null;
          apparent_age: number | null;
          appearance: string | null;
          clan_id: string | null;
          concept: string | null;
          created_at: string;
          desire: string | null;
          id: string;
          lineage: Database["public"]["Enums"]["character_lineage"];
          name: string;
          nationality: string | null;
          occupation: string | null;
          owner_id: string;
          personality: string | null;
          public_share_token: string | null;
          slug: string | null;
          social_name: string | null;
          status: Database["public"]["Enums"]["character_status"];
          visibility: Database["public"]["Enums"]["character_visibility"];
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: "characters_clan_id_fkey";
            columns: ["clan_id"];
            isOneToOne: false;
            referencedRelation: "reference_clans";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "characters_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "characters_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "public_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      public_profiles: {
        Row: {
          avatar_media_id: string | null;
          bio: string | null;
          created_at: string;
          display_name: string | null;
          id: string;
          username: string;
        };
        ComputedFields: never;
        Insert: {
          avatar_media_id?: string | null;
          bio?: string | null;
          created_at?: string | null;
          display_name?: string | null;
          id?: string | null;
          username?: string | null;
        };
        Update: {
          avatar_media_id?: string | null;
          bio?: string | null;
          created_at?: string | null;
          display_name?: string | null;
          id?: string | null;
          username?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "fk_profiles_avatar_media";
            columns: ["avatar_media_id"];
            isOneToOne: false;
            referencedRelation: "media_assets";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Functions: {
      commit_character_creation: {
        Args: { p_character_id: string; p_owner: string; p_version: number; p_step: number; p_input: Json };
        Returns: number;
      };
      update_character_profile: {
        Args: { p_character_id: string; p_expected_version: number; p_occupation: string; p_public_story: string };
        Returns: number;
      };
      vm_whispers: { Args: { op: string; p: Json }; Returns: Json }
      vm_bonds: { Args: { op: string; p: Json }; Returns: Json }
      vm_portal: { Args: { op: string; p: Json }; Returns: Json }
      vm_catalog: { Args: { op: string; p: Json }; Returns: Json }
      vm_court_status: { Args: { op: string; p: Json }; Returns: Json }
      vm_codex_images: { Args: { op: string; p: Json }; Returns: Json }
      vm_intro: { Args: { op: string; p: Json }; Returns: Json }
      vm_journal_categories: { Args: { op: string; p: Json }; Returns: Json }
      vm_journal_visibility: { Args: { op: string; p: Json }; Returns: Json }
      vm_journal: { Args: { op: string; p: Json }; Returns: Json }
      vm_communications: { Args: { op: string; p: Json }; Returns: Json }
      vm_mail: { Args: { op: string; p: Json }; Returns: Json }
      approve_character: {
        Args: { p_character_id: string; p_comment?: string };
        Returns: {
          chronicle_id: string;
          clan_id: string | null;
          created_at: string;
          creation_step: number;
          id: string;
          lineage: Database["public"]["Enums"]["character_lineage"];
          name: string;
          owner_id: string;
          public_share_token: string | null;
          ruleset_version: string;
          sect: Database["public"]["Enums"]["character_sect"] | null;
          skill_preset: string | null;
          slot_number: number | null;
          slug: string | null;
          status: Database["public"]["Enums"]["character_status"];
          updated_at: string;
          version: number;
          visibility: Database["public"]["Enums"]["character_visibility"];
        };
        SetofOptions: {
          from: "*";
          to: "characters";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      archive_character: {
        Args: { p_character_id: string };
        Returns: {
          chronicle_id: string;
          clan_id: string | null;
          created_at: string;
          creation_step: number;
          id: string;
          lineage: Database["public"]["Enums"]["character_lineage"];
          name: string;
          owner_id: string;
          public_share_token: string | null;
          ruleset_version: string;
          sect: Database["public"]["Enums"]["character_sect"] | null;
          skill_preset: string | null;
          slot_number: number | null;
          slug: string | null;
          status: Database["public"]["Enums"]["character_status"];
          updated_at: string;
          version: number;
          visibility: Database["public"]["Enums"]["character_visibility"];
        };
        SetofOptions: {
          from: "*";
          to: "characters";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      build_character_snapshot: { Args: { p_character_id: string }; Returns: Json };
      can_act_as_profile: { Args: { p_profile_id: string }; Returns: boolean };
      can_create_social_profile: {
        Args: { p_character_id: string; p_chronicle_id: string; p_npc_id: string };
        Returns: boolean;
      };
      check_character_version: {
        Args: { p_character_id: string; p_expected_version: number };
        Returns: {
          chronicle_id: string;
          clan_id: string | null;
          created_at: string;
          creation_step: number;
          id: string;
          lineage: Database["public"]["Enums"]["character_lineage"];
          name: string;
          owner_id: string;
          public_share_token: string | null;
          ruleset_version: string;
          sect: Database["public"]["Enums"]["character_sect"] | null;
          skill_preset: string | null;
          slot_number: number | null;
          slug: string | null;
          status: Database["public"]["Enums"]["character_status"];
          updated_at: string;
          version: number;
          visibility: Database["public"]["Enums"]["character_visibility"];
        };
        SetofOptions: {
          from: "*";
          to: "characters";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      create_character_draft: {
        Args: { p_chronicle_id: string; p_name: string };
        Returns: {
          chronicle_id: string;
          clan_id: string | null;
          created_at: string;
          creation_step: number;
          id: string;
          lineage: Database["public"]["Enums"]["character_lineage"];
          name: string;
          owner_id: string;
          public_share_token: string | null;
          ruleset_version: string;
          sect: Database["public"]["Enums"]["character_sect"] | null;
          skill_preset: string | null;
          slot_number: number | null;
          slug: string | null;
          status: Database["public"]["Enums"]["character_status"];
          updated_at: string;
          version: number;
          visibility: Database["public"]["Enums"]["character_visibility"];
        };
        SetofOptions: {
          from: "*";
          to: "characters";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      dg_change: {Args:{op:string;target?:string;members?:string[]}; Returns:undefined};
      dg_post_count: {Args:{author:string}; Returns:number};
      create_social_post: {
        Args: {
          p_caption: string;
          p_location_id?: string;
          p_location_name?: string;
          p_media: Json;
          p_profile_id: string;
          p_tagged?: string[];
        };
        Returns: string;
      };
      create_dated_social_post: {
        Args: {
          p_post_date: string;
          p_caption: string;
          p_location_id?: string;
          p_location_name?: string;
          p_media: Json;
          p_profile_id: string;
          p_tagged?: string[];
        };
        Returns: string;
      };
      darkgram_profile_meta: {
        Args: { p_profile_ids: string[] };
        Returns: {
          clan_id: string;
          memorial: boolean;
          profile_id: string;
        }[];
      };
      darkgram_stats: { Args: { p_chronicle_id: string }; Returns: Json };
      darkgram_trending_tags: {
        Args: { p_chronicle_id: string; p_limit?: number };
        Returns: {
          posts: number;
          tag: string;
        }[];
      };
      export_character_json: { Args: { p_character_id: string }; Returns: Json };
      grant_narrator_power: {
        Args: {
          p_character_id: string;
          p_custom_level: number;
          p_custom_name: string;
          p_custom_summary: string;
          p_discipline_id: string;
          p_source_reference: string;
        };
        Returns: {
          character_id: string;
          created_at: string;
          custom_level: number | null;
          custom_name: string | null;
          custom_summary: string | null;
          discipline_id: string;
          granted_by_narrator_id: string | null;
          id: string;
          power_ref_id: string | null;
          source_reference: string | null;
        };
        SetofOptions: {
          from: "*";
          to: "character_powers";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      is_character_owner: { Args: { p_character_id: string }; Returns: boolean };
      is_character_owner_or_staff: { Args: { p_character_id: string }; Returns: boolean };
      is_chronicle_member: { Args: { p_chronicle_id: string }; Returns: boolean };
      is_chronicle_staff: { Args: { p_chronicle_id: string }; Returns: boolean };
      open_narration_ticket: {
        Args: {
          p_discord_user_id: string;
          p_discord_username: string;
          p_npc_id: string;
          p_reason: string;
          p_scene_id: string;
        };
        Returns: string;
      };
      publish_character: {
        Args: { p_character_id: string };
        Returns: {
          chronicle_id: string;
          clan_id: string | null;
          created_at: string;
          creation_step: number;
          id: string;
          lineage: Database["public"]["Enums"]["character_lineage"];
          name: string;
          owner_id: string;
          public_share_token: string | null;
          ruleset_version: string;
          sect: Database["public"]["Enums"]["character_sect"] | null;
          skill_preset: string | null;
          slot_number: number | null;
          slug: string | null;
          status: Database["public"]["Enums"]["character_status"];
          updated_at: string;
          version: number;
          visibility: Database["public"]["Enums"]["character_visibility"];
        };
        SetofOptions: {
          from: "*";
          to: "characters";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      request_character_changes: {
        Args: { p_character_id: string; p_comment: string };
        Returns: {
          chronicle_id: string;
          clan_id: string | null;
          created_at: string;
          creation_step: number;
          id: string;
          lineage: Database["public"]["Enums"]["character_lineage"];
          name: string;
          owner_id: string;
          public_share_token: string | null;
          ruleset_version: string;
          sect: Database["public"]["Enums"]["character_sect"] | null;
          skill_preset: string | null;
          slot_number: number | null;
          slug: string | null;
          status: Database["public"]["Enums"]["character_status"];
          updated_at: string;
          version: number;
          visibility: Database["public"]["Enums"]["character_visibility"];
        };
        SetofOptions: {
          from: "*";
          to: "characters";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      save_character_advantages: {
        Args: { p_character_id: string; p_expected_version: number; p_flaws: Json; p_merits: Json };
        Returns: {
          chronicle_id: string;
          clan_id: string | null;
          created_at: string;
          creation_step: number;
          id: string;
          lineage: Database["public"]["Enums"]["character_lineage"];
          name: string;
          owner_id: string;
          public_share_token: string | null;
          ruleset_version: string;
          sect: Database["public"]["Enums"]["character_sect"] | null;
          skill_preset: string | null;
          slot_number: number | null;
          slug: string | null;
          status: Database["public"]["Enums"]["character_status"];
          updated_at: string;
          version: number;
          visibility: Database["public"]["Enums"]["character_visibility"];
        };
        SetofOptions: {
          from: "*";
          to: "characters";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      save_character_attributes: {
        Args: { p_attributes: Json; p_character_id: string; p_expected_version: number };
        Returns: {
          chronicle_id: string;
          clan_id: string | null;
          created_at: string;
          creation_step: number;
          id: string;
          lineage: Database["public"]["Enums"]["character_lineage"];
          name: string;
          owner_id: string;
          public_share_token: string | null;
          ruleset_version: string;
          sect: Database["public"]["Enums"]["character_sect"] | null;
          skill_preset: string | null;
          slot_number: number | null;
          slug: string | null;
          status: Database["public"]["Enums"]["character_status"];
          updated_at: string;
          version: number;
          visibility: Database["public"]["Enums"]["character_visibility"];
        };
        SetofOptions: {
          from: "*";
          to: "characters";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      save_character_disciplines: {
        Args: { p_character_id: string; p_disciplines: Json; p_expected_version: number };
        Returns: {
          chronicle_id: string;
          clan_id: string | null;
          created_at: string;
          creation_step: number;
          id: string;
          lineage: Database["public"]["Enums"]["character_lineage"];
          name: string;
          owner_id: string;
          public_share_token: string | null;
          ruleset_version: string;
          sect: Database["public"]["Enums"]["character_sect"] | null;
          skill_preset: string | null;
          slot_number: number | null;
          slug: string | null;
          status: Database["public"]["Enums"]["character_status"];
          updated_at: string;
          version: number;
          visibility: Database["public"]["Enums"]["character_visibility"];
        };
        SetofOptions: {
          from: "*";
          to: "characters";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      save_character_humanity: {
        Args: {
          p_character_id: string;
          p_convictions: Json;
          p_expected_version: number;
          p_touchstones: Json;
        };
        Returns: {
          chronicle_id: string;
          clan_id: string | null;
          created_at: string;
          creation_step: number;
          id: string;
          lineage: Database["public"]["Enums"]["character_lineage"];
          name: string;
          owner_id: string;
          public_share_token: string | null;
          ruleset_version: string;
          sect: Database["public"]["Enums"]["character_sect"] | null;
          skill_preset: string | null;
          slot_number: number | null;
          slug: string | null;
          status: Database["public"]["Enums"]["character_status"];
          updated_at: string;
          version: number;
          visibility: Database["public"]["Enums"]["character_visibility"];
        };
        SetofOptions: {
          from: "*";
          to: "characters";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      set_sheet_editing: {
        Args: {p_id:string;p_version:number;p_open:boolean;p_reason:string};
        Returns: undefined;
      };
      sheet_history_page: {
        Args: {p_id:string;p_before?:number};
        Returns: Json;
      };
      save_sheet_story: {
        Args: Database["public"]["Functions"]["save_character_story"]["Args"] & {
          p_generation?: number; p_resonance?: string; p_features?: string;
        };
        Returns: Database["public"]["Tables"]["characters"]["Row"];
      };
      save_wizard_identity: {
        Args: Database["public"]["Functions"]["save_character_identity"]["Args"] & { p_real_name: string }
        Returns: Database["public"]["Functions"]["save_character_identity"]["Returns"]
      }
      save_character_identity: {
        Args: {
          p_ambition?: string;
          p_apparent_age?: number;
          p_character_id: string;
          p_concept?: string;
          p_desire?: string;
          p_expected_version: number;
          p_name: string;
          p_nationality?: string;
          p_occupation?: string;
          p_social_name?: string;
        };
        Returns: {
          chronicle_id: string;
          clan_id: string | null;
          created_at: string;
          creation_step: number;
          id: string;
          lineage: Database["public"]["Enums"]["character_lineage"];
          name: string;
          owner_id: string;
          public_share_token: string | null;
          ruleset_version: string;
          sect: Database["public"]["Enums"]["character_sect"] | null;
          skill_preset: string | null;
          slot_number: number | null;
          slug: string | null;
          status: Database["public"]["Enums"]["character_status"];
          updated_at: string;
          version: number;
          visibility: Database["public"]["Enums"]["character_visibility"];
        };
        SetofOptions: {
          from: "*";
          to: "characters";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      save_character_lineage: {
        Args: {
          p_birth_date?: string;
          p_embrace_age?: number;
          p_character_id: string;
          p_clan_id?: string;
          p_public_clan_id?: string;
          p_suspect_sect?: string;
          p_embrace_date?: string;
          p_expected_version: number;
          p_lineage: Database["public"]["Enums"]["character_lineage"];
          p_sect?: Database["public"]["Enums"]["character_sect"];
          p_sire_name?: string;
        };
        Returns: {
          chronicle_id: string;
          clan_id: string | null;
          created_at: string;
          creation_step: number;
          id: string;
          lineage: Database["public"]["Enums"]["character_lineage"];
          name: string;
          owner_id: string;
          public_share_token: string | null;
          ruleset_version: string;
          sect: Database["public"]["Enums"]["character_sect"] | null;
          skill_preset: string | null;
          slot_number: number | null;
          slug: string | null;
          status: Database["public"]["Enums"]["character_status"];
          updated_at: string;
          version: number;
          visibility: Database["public"]["Enums"]["character_visibility"];
        };
        SetofOptions: {
          from: "*";
          to: "characters";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      save_character_portrait: {
        Args: {
          p_character_id: string;
          p_expected_version: number;
          p_mime_type: string;
          p_storage_path: string;
        };
        Returns: {
          chronicle_id: string;
          clan_id: string | null;
          created_at: string;
          creation_step: number;
          id: string;
          lineage: Database["public"]["Enums"]["character_lineage"];
          name: string;
          owner_id: string;
          public_share_token: string | null;
          ruleset_version: string;
          sect: Database["public"]["Enums"]["character_sect"] | null;
          skill_preset: string | null;
          slot_number: number | null;
          slug: string | null;
          status: Database["public"]["Enums"]["character_status"];
          updated_at: string;
          version: number;
          visibility: Database["public"]["Enums"]["character_visibility"];
        };
        SetofOptions: {
          from: "*";
          to: "characters";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      save_character_skills: {
        Args: {
          p_character_id: string;
          p_expected_version: number;
          p_skill_preset: string;
          p_skills: Json;
          p_specializations: Json;
        };
        Returns: {
          chronicle_id: string;
          clan_id: string | null;
          created_at: string;
          creation_step: number;
          id: string;
          lineage: Database["public"]["Enums"]["character_lineage"];
          name: string;
          owner_id: string;
          public_share_token: string | null;
          ruleset_version: string;
          sect: Database["public"]["Enums"]["character_sect"] | null;
          skill_preset: string | null;
          slot_number: number | null;
          slug: string | null;
          status: Database["public"]["Enums"]["character_status"];
          updated_at: string;
          version: number;
          visibility: Database["public"]["Enums"]["character_visibility"];
        };
        SetofOptions: {
          from: "*";
          to: "characters";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      save_character_story: {
        Args: {
          p_public_story?: string;
          p_after_embrace?: string;
          p_appearance?: string;
          p_character_id: string;
          p_embrace_account?: string;
          p_expected_version: number;
          p_haven_notes?: string;
          p_human_history?: string;
          p_personality?: string;
          p_possessions?: string;
          p_private_notes?: string;
          p_relationships?: string;
        };
        Returns: {
          chronicle_id: string;
          clan_id: string | null;
          created_at: string;
          creation_step: number;
          id: string;
          lineage: Database["public"]["Enums"]["character_lineage"];
          name: string;
          owner_id: string;
          public_share_token: string | null;
          ruleset_version: string;
          sect: Database["public"]["Enums"]["character_sect"] | null;
          skill_preset: string | null;
          slot_number: number | null;
          slug: string | null;
          status: Database["public"]["Enums"]["character_status"];
          updated_at: string;
          version: number;
          visibility: Database["public"]["Enums"]["character_visibility"];
        };
        SetofOptions: {
          from: "*";
          to: "characters";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      save_npc: {
        Args: { p_chronicle_id: string; p_npc: Json; p_npc_id: string };
        Returns: string;
      };
      set_member_role: {
        Args: {
          p_chronicle_id: string;
          p_role: Database["public"]["Enums"]["chronicle_role"];
          p_user_id: string;
        };
        Returns: {
          chronicle_id: string;
          created_at: string;
          id: string;
          invited_by: string | null;
          role: Database["public"]["Enums"]["chronicle_role"];
          user_id: string;
        };
        SetofOptions: {
          from: "*";
          to: "chronicle_memberships";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      social_extract: { Args: { p_prefix: string; p_text: string }; Returns: string[] };
      staff_archive_character: {
        Args: { p_character_id: string; p_justification: string };
        Returns: {
          chronicle_id: string;
          clan_id: string | null;
          created_at: string;
          creation_step: number;
          id: string;
          lineage: Database["public"]["Enums"]["character_lineage"];
          name: string;
          owner_id: string;
          public_share_token: string | null;
          ruleset_version: string;
          sect: Database["public"]["Enums"]["character_sect"] | null;
          skill_preset: string | null;
          slot_number: number | null;
          slug: string | null;
          status: Database["public"]["Enums"]["character_status"];
          updated_at: string;
          version: number;
          visibility: Database["public"]["Enums"]["character_visibility"];
        };
        SetofOptions: {
          from: "*";
          to: "characters";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      submit_character_for_review: {
        Args: { p_character_id: string };
        Returns: {
          chronicle_id: string;
          clan_id: string | null;
          created_at: string;
          creation_step: number;
          id: string;
          lineage: Database["public"]["Enums"]["character_lineage"];
          name: string;
          owner_id: string;
          public_share_token: string | null;
          ruleset_version: string;
          sect: Database["public"]["Enums"]["character_sect"] | null;
          skill_preset: string | null;
          slot_number: number | null;
          slug: string | null;
          status: Database["public"]["Enums"]["character_status"];
          updated_at: string;
          version: number;
          visibility: Database["public"]["Enums"]["character_visibility"];
        };
        SetofOptions: {
          from: "*";
          to: "characters";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
    };
    Enums: {
      character_advantage_source: "base_budget" | "predator_type" | "xp";
      character_discipline_source: "clan" | "out_of_clan" | "caitiff" | "thin_blood";
      character_lineage: "clan" | "caitiff" | "thin_blood";
      character_note_category: "alliance" | "threat" | "investigation" | "general";
      character_revision_reason: "creation_approved" | "xp_applied" | "narrator_edit";
      character_sect: "camarilla" | "sabbat" | "independent";
      character_status:
        | "draft"
        | "submitted"
        | "changes_requested"
        | "approved"
        | "published"
        | "archived";
      character_visibility: "private" | "unlisted" | "public";
      chronicle_role: "player" | "storyteller" | "admin";
      media_kind: "portrait" | "avatar" | "other";
      narration_ticket_status: "open" | "claimed" | "closed";
      npc_note_category: "secret" | "hook" | "mechanics" | "general";
      player_note_category: "praise" | "warning" | "observation";
      reference_advantage_kind: "merit" | "flaw" | "background";
      reference_verification_status: "verified_from_source" | "requires_reference";
      review_event_action: "submitted" | "approved" | "changes_requested" | "published";
      social_notification_kind: "like" | "comment" | "follow" | "mention" | "tag" | "request" | "accepted";
      social_report_reason: "ooc" | "inappropriate" | "harassment" | "spam" | "other";
      social_report_status: "open" | "resolved" | "dismissed";
      social_report_target: "post" | "comment" | "story" | "profile";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      character_advantage_source: ["base_budget", "predator_type", "xp"],
      character_discipline_source: ["clan", "out_of_clan", "caitiff", "thin_blood"],
      character_lineage: ["clan", "caitiff", "thin_blood"],
      character_note_category: ["alliance", "threat", "investigation", "general"],
      character_revision_reason: ["creation_approved", "xp_applied", "narrator_edit"],
      character_sect: ["camarilla", "sabbat", "independent"],
      character_status: [
        "draft",
        "submitted",
        "changes_requested",
        "approved",
        "published",
        "archived",
      ],
      character_visibility: ["private", "unlisted", "public"],
      chronicle_role: ["player", "storyteller", "admin"],
      media_kind: ["portrait", "avatar", "other"],
      narration_ticket_status: ["open", "claimed", "closed"],
      npc_note_category: ["secret", "hook", "mechanics", "general"],
      player_note_category: ["praise", "warning", "observation"],
      reference_advantage_kind: ["merit", "flaw", "background"],
      reference_verification_status: ["verified_from_source", "requires_reference"],
      review_event_action: ["submitted", "approved", "changes_requested", "published"],
      social_notification_kind: ["like", "comment", "follow", "mention", "tag", "request", "accepted"],
      social_report_reason: ["ooc", "inappropriate", "harassment", "spam", "other"],
      social_report_status: ["open", "resolved", "dismissed"],
      social_report_target: ["post", "comment", "story", "profile"],
    },
  },
} as const;
