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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      academy_progress: {
        Row: {
          completed: NonNullable<Json>
          last_lesson: string | null
          last_module: number | null
          quiz_scores: NonNullable<Json>
          tour_done: boolean
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          completed?: NonNullable<Json>
          last_lesson?: string | null
          last_module?: number | null
          quiz_scores?: NonNullable<Json>
          tour_done?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          completed?: NonNullable<Json>
          last_lesson?: string | null
          last_module?: number | null
          quiz_scores?: NonNullable<Json>
          tour_done?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      ai_budget: {
        Row: {
          checked_at: string | null
          created_at: string
          id: boolean
          low_threshold_pct: number
          monthly_budget_usd: number
          provider_message: string | null
          provider_status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          checked_at?: string | null
          created_at?: string
          id?: boolean
          low_threshold_pct?: number
          monthly_budget_usd?: number
          provider_message?: string | null
          provider_status?: string
          updated_at?: string
        }
        Update: {
          checked_at?: string | null
          created_at?: string
          id?: boolean
          low_threshold_pct?: number
          monthly_budget_usd?: number
          provider_message?: string | null
          provider_status?: string
          updated_at?: string
        }
        Relationships: []
      }
      ai_cost_log: {
        Row: {
          cache_write_tokens: number
          cached_input_tokens: number
          cost_usd: number
          created_at: string
          id: number
          input_tokens: number
          kind: string
          model: string
          output_tokens: number
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          cache_write_tokens?: number
          cached_input_tokens?: number
          cost_usd?: number
          created_at?: string
          id?: number
          input_tokens?: number
          kind: string
          model: string
          output_tokens?: number
          user_id?: string | null
        }
        Update: {
          cache_write_tokens?: number
          cached_input_tokens?: number
          cost_usd?: number
          created_at?: string
          id?: number
          input_tokens?: number
          kind?: string
          model?: string
          output_tokens?: number
          user_id?: string | null
        }
        Relationships: []
      }
      ai_usage: {
        Row: {
          count: number
          day: string
          image_count: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          count?: number
          day?: string
          image_count?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          count?: number
          day?: string
          image_count?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      app_flags: {
        Row: {
          created_at: string
          enabled: boolean
          key: string
          note: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          enabled?: boolean
          key: string
          note?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          enabled?: boolean
          key?: string
          note?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      autopilot_events: {
        Row: {
          created_at: string
          id: string
          kind: string
          message: string
          meta: NonNullable<Json>
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          kind: string
          message: string
          meta?: NonNullable<Json>
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          kind?: string
          message?: string
          meta?: NonNullable<Json>
          user_id?: string
        }
        Relationships: []
      }
      autopilot_proposals: {
        Row: {
          account_target: string
          broker_order_id: string | null
          confidence: number | null
          created_at: string
          decided_at: string | null
          entry: number
          expires_at: string
          grade: string | null
          id: string
          order_type: string
          realized_r: number | null
          reasoning: string | null
          rejection_reason: string | null
          risk_pct: number | null
          side: string
          status: string
          stop_loss: number | null
          symbol: string
          take_profit: number | null
          timeframe: string | null
          units: number | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          account_target?: string
          broker_order_id?: string | null
          confidence?: number | null
          created_at?: string
          decided_at?: string | null
          entry: number
          expires_at?: string
          grade?: string | null
          id?: string
          order_type?: string
          realized_r?: number | null
          reasoning?: string | null
          rejection_reason?: string | null
          risk_pct?: number | null
          side: string
          status?: string
          stop_loss?: number | null
          symbol: string
          take_profit?: number | null
          timeframe?: string | null
          units?: number | null
          updated_at?: string
          user_id: string
        }
        Update: {
          account_target?: string
          broker_order_id?: string | null
          confidence?: number | null
          created_at?: string
          decided_at?: string | null
          entry?: number
          expires_at?: string
          grade?: string | null
          id?: string
          order_type?: string
          realized_r?: number | null
          reasoning?: string | null
          rejection_reason?: string | null
          risk_pct?: number | null
          side?: string
          status?: string
          stop_loss?: number | null
          symbol?: string
          take_profit?: number | null
          timeframe?: string | null
          units?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      autopilot_settings: {
        Row: {
          account_target: string
          allowed_symbols: string[]
          breakout_continuation_enabled: boolean
          created_at: string
          demo_only: boolean
          live_acknowledged_at: string | null
          live_venue: string
          manage_partials: boolean
          manage_trades: boolean
          max_daily_loss_pct: number
          max_open_positions: number
          min_grade: string
          mode: string
          paused_reason: string | null
          risk_pct: number
          session_windows: string[]
          setup_recognition_enabled: boolean
          sizing_balance: number | null
          trail_after_tp1: boolean
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          account_target?: string
          allowed_symbols?: string[]
          breakout_continuation_enabled?: boolean
          created_at?: string
          demo_only?: boolean
          live_acknowledged_at?: string | null
          live_venue?: string
          manage_partials?: boolean
          manage_trades?: boolean
          max_daily_loss_pct?: number
          max_open_positions?: number
          min_grade?: string
          mode?: string
          paused_reason?: string | null
          risk_pct?: number
          session_windows?: string[]
          setup_recognition_enabled?: boolean
          sizing_balance?: number | null
          trail_after_tp1?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          account_target?: string
          allowed_symbols?: string[]
          breakout_continuation_enabled?: boolean
          created_at?: string
          demo_only?: boolean
          live_acknowledged_at?: string | null
          live_venue?: string
          manage_partials?: boolean
          manage_trades?: boolean
          max_daily_loss_pct?: number
          max_open_positions?: number
          min_grade?: string
          mode?: string
          paused_reason?: string | null
          risk_pct?: number
          session_windows?: string[]
          setup_recognition_enabled?: boolean
          sizing_balance?: number | null
          trail_after_tp1?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      bridge_orders: {
        Row: {
          account_id: string | null
          broker_order_id: string | null
          claimed_at: string | null
          completed_at: string | null
          created_at: string
          error: string | null
          id: string
          order_type: string
          price: number | null
          quantity: number
          side: string
          status: string
          stop_loss: number | null
          symbol: string
          take_profit: number | null
          updated_at: string
          user_id: string
          venue: string
        }
        ComputedFields: never
        Insert: {
          account_id?: string | null
          broker_order_id?: string | null
          claimed_at?: string | null
          completed_at?: string | null
          created_at?: string
          error?: string | null
          id?: string
          order_type?: string
          price?: number | null
          quantity: number
          side: string
          status?: string
          stop_loss?: number | null
          symbol: string
          take_profit?: number | null
          updated_at?: string
          user_id: string
          venue: string
        }
        Update: {
          account_id?: string | null
          broker_order_id?: string | null
          claimed_at?: string | null
          completed_at?: string | null
          created_at?: string
          error?: string | null
          id?: string
          order_type?: string
          price?: number | null
          quantity?: number
          side?: string
          status?: string
          stop_loss?: number | null
          symbol?: string
          take_profit?: number | null
          updated_at?: string
          user_id?: string
          venue?: string
        }
        Relationships: []
      }
      bridge_tokens: {
        Row: {
          created_at: string
          last_seen_at: string | null
          token: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          last_seen_at?: string | null
          token: string
          user_id: string
        }
        Update: {
          created_at?: string
          last_seen_at?: string | null
          token?: string
          user_id?: string
        }
        Relationships: []
      }
      briefing_prefs: {
        Row: {
          created_at: string
          discord_webhook_url: string | null
          evening_enabled: boolean
          evening_hour: number
          last_evening_at: string | null
          last_morning_at: string | null
          morning_enabled: boolean
          morning_hour: number
          telegram_chat_id: number | null
          telegram_link_code: string | null
          timezone: string
          updated_at: string
          user_id: string
          watchlist: string[]
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          discord_webhook_url?: string | null
          evening_enabled?: boolean
          evening_hour?: number
          last_evening_at?: string | null
          last_morning_at?: string | null
          morning_enabled?: boolean
          morning_hour?: number
          telegram_chat_id?: number | null
          telegram_link_code?: string | null
          timezone?: string
          updated_at?: string
          user_id: string
          watchlist?: string[]
        }
        Update: {
          created_at?: string
          discord_webhook_url?: string | null
          evening_enabled?: boolean
          evening_hour?: number
          last_evening_at?: string | null
          last_morning_at?: string | null
          morning_enabled?: boolean
          morning_hour?: number
          telegram_chat_id?: number | null
          telegram_link_code?: string | null
          timezone?: string
          updated_at?: string
          user_id?: string
          watchlist?: string[]
        }
        Relationships: []
      }
      briefings: {
        Row: {
          body: string
          delivered_discord: boolean
          delivered_telegram: boolean
          id: string
          kind: string
          sent_at: string
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          delivered_discord?: boolean
          delivered_telegram?: boolean
          id?: string
          kind: string
          sent_at?: string
          title: string
          user_id: string
        }
        Update: {
          body?: string
          delivered_discord?: boolean
          delivered_telegram?: boolean
          id?: string
          kind?: string
          sent_at?: string
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      chat_messages: {
        Row: {
          client_id: string
          created_at: string
          id: string
          msg_id: string | null
          parts: NonNullable<Json>
          role: string
          thread_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          created_at?: string
          id?: string
          msg_id?: string | null
          parts: NonNullable<Json>
          role: string
          thread_id: string
          user_id: string
        }
        Update: {
          client_id?: string
          created_at?: string
          id?: string
          msg_id?: string | null
          parts?: NonNullable<Json>
          role?: string
          thread_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_messages_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "chat_threads"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_threads: {
        Row: {
          archived_at: string | null
          client_id: string
          created_at: string
          id: string
          title: string
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          client_id: string
          created_at?: string
          id?: string
          title?: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          archived_at?: string | null
          client_id?: string
          created_at?: string
          id?: string
          title?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      command_board_items: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          notes: string | null
          owner: string
          phase: string
          sort_order: number
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          notes?: string | null
          owner: string
          phase: string
          sort_order?: number
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          notes?: string | null
          owner?: string
          phase?: string
          sort_order?: number
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      daily_profit_emails: {
        Row: {
          created_at: string
          currency: string | null
          pnl: number | null
          trading_day: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          currency?: string | null
          pnl?: number | null
          trading_day: string
          user_id: string
        }
        Update: {
          created_at?: string
          currency?: string | null
          pnl?: number | null
          trading_day?: string
          user_id?: string
        }
        Relationships: []
      }
      email_send_log: {
        Row: {
          created_at: string
          error_message: string | null
          id: string
          message_id: string | null
          metadata: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        Update: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email?: string
          status?: string
          template_name?: string
        }
        Relationships: []
      }
      email_send_state: {
        Row: {
          auth_email_ttl_minutes: number
          batch_size: number
          id: number
          retry_after_until: string | null
          send_delay_ms: number
          transactional_email_ttl_minutes: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Update: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Relationships: []
      }
      email_unsubscribe_tokens: {
        Row: {
          created_at: string
          email: string
          id: string
          token: string
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          token: string
          used_at?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          token?: string
          used_at?: string | null
        }
        Relationships: []
      }
      engine_replay_stats: {
        Row: {
          a_expectancy_r: number
          a_trades: number
          a_win_rate: number
          bars: number
          created_at: string
          expectancy_r: number
          from_ts: string | null
          grade_mix: NonNullable<Json>
          id: string
          lookback: string
          max_dd_pct: number
          net_r: number
          notes: string | null
          profit_factor: number | null
          source: string
          symbol: string
          timeframe: string
          to_ts: string | null
          trades: number
          updated_at: string
          win_rate: number
          wins: number
        }
        ComputedFields: never
        Insert: {
          a_expectancy_r?: number
          a_trades?: number
          a_win_rate?: number
          bars?: number
          created_at?: string
          expectancy_r?: number
          from_ts?: string | null
          grade_mix?: NonNullable<Json>
          id?: string
          lookback?: string
          max_dd_pct?: number
          net_r?: number
          notes?: string | null
          profit_factor?: number | null
          source?: string
          symbol: string
          timeframe: string
          to_ts?: string | null
          trades?: number
          updated_at?: string
          win_rate?: number
          wins?: number
        }
        Update: {
          a_expectancy_r?: number
          a_trades?: number
          a_win_rate?: number
          bars?: number
          created_at?: string
          expectancy_r?: number
          from_ts?: string | null
          grade_mix?: NonNullable<Json>
          id?: string
          lookback?: string
          max_dd_pct?: number
          net_r?: number
          notes?: string | null
          profit_factor?: number | null
          source?: string
          symbol?: string
          timeframe?: string
          to_ts?: string | null
          trades?: number
          updated_at?: string
          win_rate?: number
          wins?: number
        }
        Relationships: []
      }
      free_tier_quota: {
        Row: {
          created_at: string
          grades_used: number
          lifetime_grades: number
          month: string
          timezone: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          grades_used?: number
          lifetime_grades?: number
          month: string
          timezone?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          grades_used?: number
          lifetime_grades?: number
          month?: string
          timezone?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      hermes_feedback: {
        Row: {
          coach: string | null
          context: NonNullable<Json>
          created_at: string
          id: string
          interval: string | null
          kind: string
          lens: string | null
          note: string | null
          rating: number
          ticker: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          coach?: string | null
          context?: NonNullable<Json>
          created_at?: string
          id?: string
          interval?: string | null
          kind: string
          lens?: string | null
          note?: string | null
          rating: number
          ticker?: string | null
          user_id: string
        }
        Update: {
          coach?: string | null
          context?: NonNullable<Json>
          created_at?: string
          id?: string
          interval?: string | null
          kind?: string
          lens?: string | null
          note?: string | null
          rating?: number
          ticker?: string | null
          user_id?: string
        }
        Relationships: []
      }
      hermes_lessons: {
        Row: {
          created_at: string
          id: string
          lesson: string
          scope: string
          source_feedback_id: string | null
          topic: string
          updated_at: string
          user_id: string | null
          weight: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          lesson: string
          scope: string
          source_feedback_id?: string | null
          topic: string
          updated_at?: string
          user_id?: string | null
          weight?: number
        }
        Update: {
          created_at?: string
          id?: string
          lesson?: string
          scope?: string
          source_feedback_id?: string | null
          topic?: string
          updated_at?: string
          user_id?: string | null
          weight?: number
        }
        Relationships: [
          {
            foreignKeyName: "hermes_lessons_source_feedback_id_fkey"
            columns: ["source_feedback_id"]
            isOneToOne: false
            referencedRelation: "hermes_feedback"
            referencedColumns: ["id"]
          },
        ]
      }
      instrument_profiles: {
        Row: {
          atr_4h: number
          atr_pct: number
          bars_sampled: number
          best_session: string
          created_at: string
          deep_pullback: number
          entry_buffer: number | null
          lookback: string
          max_entry_distance_atr: number | null
          measured_at: string
          median_pullback: number
          min_rr: number | null
          sessions: NonNullable<Json>
          source: string | null
          stop_buffer_atr: number | null
          symbol: string
          tune_reason: string | null
          tuned: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          atr_4h?: number
          atr_pct?: number
          bars_sampled?: number
          best_session?: string
          created_at?: string
          deep_pullback?: number
          entry_buffer?: number | null
          lookback?: string
          max_entry_distance_atr?: number | null
          measured_at?: string
          median_pullback?: number
          min_rr?: number | null
          sessions?: NonNullable<Json>
          source?: string | null
          stop_buffer_atr?: number | null
          symbol: string
          tune_reason?: string | null
          tuned?: boolean
          updated_at?: string
        }
        Update: {
          atr_4h?: number
          atr_pct?: number
          bars_sampled?: number
          best_session?: string
          created_at?: string
          deep_pullback?: number
          entry_buffer?: number | null
          lookback?: string
          max_entry_distance_atr?: number | null
          measured_at?: string
          median_pullback?: number
          min_rr?: number | null
          sessions?: NonNullable<Json>
          source?: string | null
          stop_buffer_atr?: number | null
          symbol?: string
          tune_reason?: string | null
          tuned?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      journal_reviews: {
        Row: {
          correlations: NonNullable<Json>
          created_at: string
          id: string
          mistakes: NonNullable<Json>
          strengths: NonNullable<Json>
          summary: string
          trade_count: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          correlations?: NonNullable<Json>
          created_at?: string
          id?: string
          mistakes?: NonNullable<Json>
          strengths?: NonNullable<Json>
          summary: string
          trade_count?: number
          user_id: string
        }
        Update: {
          correlations?: NonNullable<Json>
          created_at?: string
          id?: string
          mistakes?: NonNullable<Json>
          strengths?: NonNullable<Json>
          summary?: string
          trade_count?: number
          user_id?: string
        }
        Relationships: []
      }
      journal_trades: {
        Row: {
          created_at: string
          data: NonNullable<Json>
          id: string
          trade_date: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          data?: NonNullable<Json>
          id: string
          trade_date?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          data?: NonNullable<Json>
          id?: string
          trade_date?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      leaderboard_opt_in: {
        Row: {
          created_at: string
          handle: string
          opted_in: boolean
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          handle: string
          opted_in?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          handle?: string
          opted_in?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      liquidity_draw_state: {
        Row: {
          feed: string
          processed_time: number
          state: Json | null
          symbol: string
          updated_at: string
          version: number
        }
        ComputedFields: never
        Insert: {
          feed: string
          processed_time?: number
          state?: Json | null
          symbol: string
          updated_at?: string
          version?: number
        }
        Update: {
          feed?: string
          processed_time?: number
          state?: Json | null
          symbol?: string
          updated_at?: string
          version?: number
        }
        Relationships: []
      }
      manual_revenue: {
        Row: {
          active: boolean
          created_at: string
          email: string | null
          id: string
          monthly_amount_cents: number
          name: string
          note: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          email?: string | null
          id?: string
          monthly_amount_cents?: number
          name: string
          note?: string | null
          updated_at?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          email?: string | null
          id?: string
          monthly_amount_cents?: number
          name?: string
          note?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      marketing_leads: {
        Row: {
          created_at: string
          drip_stage: number
          email: string
          id: string
          last_sent_at: string | null
          next_send_at: string
          ref: string | null
          source: string
          unsubscribed_at: string | null
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          drip_stage?: number
          email: string
          id?: string
          last_sent_at?: string | null
          next_send_at?: string
          ref?: string | null
          source?: string
          unsubscribed_at?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          drip_stage?: number
          email?: string
          id?: string
          last_sent_at?: string | null
          next_send_at?: string
          ref?: string | null
          source?: string
          unsubscribed_at?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      notifications: {
        Row: {
          body: string | null
          created_at: string
          id: string
          kind: string
          meta: NonNullable<Json>
          read_at: string | null
          title: string
          url: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          created_at?: string
          id?: string
          kind?: string
          meta?: NonNullable<Json>
          read_at?: string | null
          title: string
          url?: string | null
          user_id: string
        }
        Update: {
          body?: string | null
          created_at?: string
          id?: string
          kind?: string
          meta?: NonNullable<Json>
          read_at?: string | null
          title?: string
          url?: string | null
          user_id?: string
        }
        Relationships: []
      }
      paper_accounts: {
        Row: {
          balance: number
          created_at: string
          paused_reason: string | null
          peak_equity: number
          starting_balance: number
          status: string
          testing_mode: boolean
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          balance?: number
          created_at?: string
          paused_reason?: string | null
          peak_equity?: number
          starting_balance?: number
          status?: string
          testing_mode?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          balance?: number
          created_at?: string
          paused_reason?: string | null
          peak_equity?: number
          starting_balance?: number
          status?: string
          testing_mode?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      paper_bot_events: {
        Row: {
          bot_id: string
          created_at: string
          detail: NonNullable<Json>
          id: string
          kind: string
        }
        ComputedFields: never
        Insert: {
          bot_id: string
          created_at?: string
          detail?: NonNullable<Json>
          id?: string
          kind: string
        }
        Update: {
          bot_id?: string
          created_at?: string
          detail?: NonNullable<Json>
          id?: string
          kind?: string
        }
        Relationships: [
          {
            foreignKeyName: "paper_bot_events_bot_id_fkey"
            columns: ["bot_id"]
            isOneToOne: false
            referencedRelation: "paper_bots"
            referencedColumns: ["id"]
          },
        ]
      }
      paper_bot_trades: {
        Row: {
          bot_id: string
          closed_at: string | null
          created_at: string
          entry: number
          exit_price: number | null
          grade: string
          id: string
          opened_at: string
          realized_r: number | null
          result: string | null
          side: string
          status: string
          stop: number
          symbol: string
          tp1: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          bot_id: string
          closed_at?: string | null
          created_at?: string
          entry: number
          exit_price?: number | null
          grade: string
          id?: string
          opened_at?: string
          realized_r?: number | null
          result?: string | null
          side: string
          status?: string
          stop: number
          symbol: string
          tp1?: number | null
          updated_at?: string
        }
        Update: {
          bot_id?: string
          closed_at?: string | null
          created_at?: string
          entry?: number
          exit_price?: number | null
          grade?: string
          id?: string
          opened_at?: string
          realized_r?: number | null
          result?: string | null
          side?: string
          status?: string
          stop?: number
          symbol?: string
          tp1?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "paper_bot_trades_bot_id_fkey"
            columns: ["bot_id"]
            isOneToOne: false
            referencedRelation: "paper_bots"
            referencedColumns: ["id"]
          },
        ]
      }
      paper_bots: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          last_tick_at: string | null
          methodology_version: string
          min_grade: string
          name: string
          status: string
          symbol: string
          timeframe: string
          trade_style: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          last_tick_at?: string | null
          methodology_version?: string
          min_grade?: string
          name: string
          status?: string
          symbol: string
          timeframe?: string
          trade_style?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          last_tick_at?: string | null
          methodology_version?: string
          min_grade?: string
          name?: string
          status?: string
          symbol?: string
          timeframe?: string
          trade_style?: string
          updated_at?: string
        }
        Relationships: []
      }
      paper_equity_snapshots: {
        Row: {
          equity: number
          id: number
          taken_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          equity: number
          id?: number
          taken_at?: string
          user_id: string
        }
        Update: {
          equity?: number
          id?: number
          taken_at?: string
          user_id?: string
        }
        Relationships: []
      }
      paper_positions: {
        Row: {
          entry: number
          grade: string | null
          id: string
          meta: Json | null
          opened_at: string
          side: string
          size: number
          stop: number | null
          symbol: string
          take_profit: number | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          entry: number
          grade?: string | null
          id?: string
          meta?: Json | null
          opened_at?: string
          side: string
          size: number
          stop?: number | null
          symbol: string
          take_profit?: number | null
          user_id: string
        }
        Update: {
          entry?: number
          grade?: string | null
          id?: string
          meta?: Json | null
          opened_at?: string
          side?: string
          size?: number
          stop?: number | null
          symbol?: string
          take_profit?: number | null
          user_id?: string
        }
        Relationships: []
      }
      paper_trades: {
        Row: {
          closed_at: string
          entry: number
          exit: number
          grade: string | null
          id: string
          opened_at: string
          pnl: number
          reason: string
          side: string
          size: number
          stop: number | null
          symbol: string
          take_profit: number | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          closed_at?: string
          entry: number
          exit: number
          grade?: string | null
          id?: string
          opened_at: string
          pnl: number
          reason: string
          side: string
          size: number
          stop?: number | null
          symbol: string
          take_profit?: number | null
          user_id: string
        }
        Update: {
          closed_at?: string
          entry?: number
          exit?: number
          grade?: string | null
          id?: string
          opened_at?: string
          pnl?: number
          reason?: string
          side?: string
          size?: number
          stop?: number | null
          symbol?: string
          take_profit?: number | null
          user_id?: string
        }
        Relationships: []
      }
      platform_status: {
        Row: {
          id: boolean
          level: string
          message: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          id?: boolean
          level?: string
          message?: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          id?: boolean
          level?: string
          message?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      prescan_question_attempts: {
        Row: {
          chosen_index: number
          correct: boolean
          created_at: string
          id: string
          level: string
          model_id: string | null
          question_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          chosen_index: number
          correct: boolean
          created_at?: string
          id?: string
          level: string
          model_id?: string | null
          question_id: string
          user_id: string
        }
        Update: {
          chosen_index?: number
          correct?: boolean
          created_at?: string
          id?: string
          level?: string
          model_id?: string | null
          question_id?: string
          user_id?: string
        }
        Relationships: []
      }
      price_alerts: {
        Row: {
          active: boolean
          auto_delete: boolean
          created_at: string
          id: string
          last_checked_at: string | null
          last_checked_price: number | null
          note: string | null
          price: number
          side: string
          symbol: string
          triggered_at: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          auto_delete?: boolean
          created_at?: string
          id?: string
          last_checked_at?: string | null
          last_checked_price?: number | null
          note?: string | null
          price: number
          side: string
          symbol: string
          triggered_at?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          active?: boolean
          auto_delete?: boolean
          created_at?: string
          id?: string
          last_checked_at?: string | null
          last_checked_price?: number | null
          note?: string | null
          price?: number
          side?: string
          symbol?: string
          triggered_at?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      product_events: {
        Row: {
          created_at: string
          event: string
          id: number
          props: NonNullable<Json>
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event: string
          id?: number
          props?: NonNullable<Json>
          user_id?: string | null
        }
        Update: {
          created_at?: string
          event?: string
          id?: number
          props?: NonNullable<Json>
          user_id?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          active_coach: string | null
          active_strategy: string | null
          ai_model_pref: string
          analysis_model: string
          banned: boolean
          broker_account_type: string | null
          broker_connected: boolean
          broker_name: string | null
          created_at: string
          daily_profit_email: boolean
          display_name: string | null
          email: string | null
          first_scan_done_at: string | null
          id: string
          losses: number
          morning_brief_email: boolean
          must_change_password: boolean
          onboarded: boolean
          recovery_code_hash: string | null
          referral_source: string | null
          scan_retention_days: number
          scanner_wins_email: boolean
          tour_completed_at: string | null
          trader_type_prompt_dismissed_at: string | null
          updated_at: string
          username: string | null
          voice_enabled: boolean
          voice_id_override: string | null
          wins: number
        }
        ComputedFields: never
        Insert: {
          active_coach?: string | null
          active_strategy?: string | null
          ai_model_pref?: string
          analysis_model?: string
          banned?: boolean
          broker_account_type?: string | null
          broker_connected?: boolean
          broker_name?: string | null
          created_at?: string
          daily_profit_email?: boolean
          display_name?: string | null
          email?: string | null
          first_scan_done_at?: string | null
          id: string
          losses?: number
          morning_brief_email?: boolean
          must_change_password?: boolean
          onboarded?: boolean
          recovery_code_hash?: string | null
          referral_source?: string | null
          scan_retention_days?: number
          scanner_wins_email?: boolean
          tour_completed_at?: string | null
          trader_type_prompt_dismissed_at?: string | null
          updated_at?: string
          username?: string | null
          voice_enabled?: boolean
          voice_id_override?: string | null
          wins?: number
        }
        Update: {
          active_coach?: string | null
          active_strategy?: string | null
          ai_model_pref?: string
          analysis_model?: string
          banned?: boolean
          broker_account_type?: string | null
          broker_connected?: boolean
          broker_name?: string | null
          created_at?: string
          daily_profit_email?: boolean
          display_name?: string | null
          email?: string | null
          first_scan_done_at?: string | null
          id?: string
          losses?: number
          morning_brief_email?: boolean
          must_change_password?: boolean
          onboarded?: boolean
          recovery_code_hash?: string | null
          referral_source?: string | null
          scan_retention_days?: number
          scanner_wins_email?: boolean
          tour_completed_at?: string | null
          trader_type_prompt_dismissed_at?: string | null
          updated_at?: string
          username?: string | null
          voice_enabled?: boolean
          voice_id_override?: string | null
          wins?: number
        }
        Relationships: []
      }
      quiz_drafts: {
        Row: {
          answers: NonNullable<Json>
          claimed_at: string | null
          claimed_by: string | null
          code: string
          created_at: string
          expires_at: string
          ref: string | null
          trader_type: string
          utm: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          answers: NonNullable<Json>
          claimed_at?: string | null
          claimed_by?: string | null
          code: string
          created_at?: string
          expires_at?: string
          ref?: string | null
          trader_type: string
          utm?: NonNullable<Json>
        }
        Update: {
          answers?: NonNullable<Json>
          claimed_at?: string | null
          claimed_by?: string | null
          code?: string
          created_at?: string
          expires_at?: string
          ref?: string | null
          trader_type?: string
          utm?: NonNullable<Json>
        }
        Relationships: []
      }
      quiz_leads: {
        Row: {
          answers: NonNullable<Json>
          created_at: string
          email: string
          ghl_error: string | null
          ghl_status: string
          id: string
          ref: string | null
          trader_type: string
          utm: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          answers?: NonNullable<Json>
          created_at?: string
          email: string
          ghl_error?: string | null
          ghl_status?: string
          id?: string
          ref?: string | null
          trader_type: string
          utm?: NonNullable<Json>
        }
        Update: {
          answers?: NonNullable<Json>
          created_at?: string
          email?: string
          ghl_error?: string | null
          ghl_status?: string
          id?: string
          ref?: string | null
          trader_type?: string
          utm?: NonNullable<Json>
        }
        Relationships: []
      }
      research_trials: {
        Row: {
          avg_r: number | null
          comparisons: number
          created_at: string
          hypothesis: string
          id: string
          n: number
          null_model: string
          prereg_id: string
          primary_outcome: string
          result: NonNullable<Json>
          split: string | null
          total_r: number | null
          variant: string | null
          verdict: string | null
        }
        ComputedFields: never
        Insert: {
          avg_r?: number | null
          comparisons?: number
          created_at?: string
          hypothesis: string
          id?: string
          n?: number
          null_model: string
          prereg_id: string
          primary_outcome: string
          result?: NonNullable<Json>
          split?: string | null
          total_r?: number | null
          variant?: string | null
          verdict?: string | null
        }
        Update: {
          avg_r?: number | null
          comparisons?: number
          created_at?: string
          hypothesis?: string
          id?: string
          n?: number
          null_model?: string
          prereg_id?: string
          primary_outcome?: string
          result?: NonNullable<Json>
          split?: string | null
          total_r?: number | null
          variant?: string | null
          verdict?: string | null
        }
        Relationships: []
      }
      retention_emails: {
        Row: {
          created_at: string
          kind: string
          trading_day: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          kind: string
          trading_day: string
          user_id: string
        }
        Update: {
          created_at?: string
          kind?: string
          trading_day?: string
          user_id?: string
        }
        Relationships: []
      }
      rule_evidence: {
        Row: {
          avg_r: number | null
          created_at: string
          created_by: string | null
          hypothesis: string | null
          id: string
          n: number
          null_model: string | null
          result: NonNullable<Json>
          rule_id: string
          test: string
          tier: string
          total_r: number | null
        }
        ComputedFields: never
        Insert: {
          avg_r?: number | null
          created_at?: string
          created_by?: string | null
          hypothesis?: string | null
          id?: string
          n?: number
          null_model?: string | null
          result?: NonNullable<Json>
          rule_id: string
          test: string
          tier: string
          total_r?: number | null
        }
        Update: {
          avg_r?: number | null
          created_at?: string
          created_by?: string | null
          hypothesis?: string | null
          id?: string
          n?: number
          null_model?: string | null
          result?: NonNullable<Json>
          rule_id?: string
          test?: string
          tier?: string
          total_r?: number | null
        }
        Relationships: []
      }
      scan_cache: {
        Row: {
          cache_key: string
          created_at: string
          result: NonNullable<Json>
          user_id: string
        }
        ComputedFields: never
        Insert: {
          cache_key: string
          created_at?: string
          result: NonNullable<Json>
          user_id: string
        }
        Update: {
          cache_key?: string
          created_at?: string
          result?: NonNullable<Json>
          user_id?: string
        }
        Relationships: []
      }
      scan_log: {
        Row: {
          autopilot_proposal_id: string | null
          bias: string
          confidence: number | null
          counter_trend: boolean | null
          created_at: string
          data_feed: string | null
          entry: number | null
          entry_model: string | null
          grade: string
          grade_caps: Json | null
          htf_bias: string | null
          hypothetical_risk_amount: number | null
          id: string
          liquidity_draw: Json | null
          mae_r: number | null
          methodology_version: string | null
          mfe_r: number | null
          realized_r: number | null
          reason: string | null
          recognized_setups: Json | null
          ref_price: number | null
          refused_reason: string | null
          resolved_at: string | null
          rr: string | null
          signal_score_id: string | null
          source: string
          status: string
          stop: number | null
          strategy_id: string | null
          symbol: string
          taken: boolean
          taken_at: string | null
          timeframe: string
          tp1: number | null
          tp2: number | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          autopilot_proposal_id?: string | null
          bias: string
          confidence?: number | null
          counter_trend?: boolean | null
          created_at?: string
          data_feed?: string | null
          entry?: number | null
          entry_model?: string | null
          grade: string
          grade_caps?: Json | null
          htf_bias?: string | null
          hypothetical_risk_amount?: number | null
          id?: string
          liquidity_draw?: Json | null
          mae_r?: number | null
          methodology_version?: string | null
          mfe_r?: number | null
          realized_r?: number | null
          reason?: string | null
          recognized_setups?: Json | null
          ref_price?: number | null
          refused_reason?: string | null
          resolved_at?: string | null
          rr?: string | null
          signal_score_id?: string | null
          source?: string
          status?: string
          stop?: number | null
          strategy_id?: string | null
          symbol: string
          taken?: boolean
          taken_at?: string | null
          timeframe: string
          tp1?: number | null
          tp2?: number | null
          user_id: string
        }
        Update: {
          autopilot_proposal_id?: string | null
          bias?: string
          confidence?: number | null
          counter_trend?: boolean | null
          created_at?: string
          data_feed?: string | null
          entry?: number | null
          entry_model?: string | null
          grade?: string
          grade_caps?: Json | null
          htf_bias?: string | null
          hypothetical_risk_amount?: number | null
          id?: string
          liquidity_draw?: Json | null
          mae_r?: number | null
          methodology_version?: string | null
          mfe_r?: number | null
          realized_r?: number | null
          reason?: string | null
          recognized_setups?: Json | null
          ref_price?: number | null
          refused_reason?: string | null
          resolved_at?: string | null
          rr?: string | null
          signal_score_id?: string | null
          source?: string
          status?: string
          stop?: number | null
          strategy_id?: string | null
          symbol?: string
          taken?: boolean
          taken_at?: string | null
          timeframe?: string
          tp1?: number | null
          tp2?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "scan_log_autopilot_proposal_id_fkey"
            columns: ["autopilot_proposal_id"]
            isOneToOne: false
            referencedRelation: "autopilot_proposals"
            referencedColumns: ["id"]
          },
        ]
      }
      scanner_expert_reviews: {
        Row: {
          corrected_levels: NonNullable<Json>
          created_at: string
          decision: string
          id: string
          methodology_version: string
          note: string | null
          original_decision: NonNullable<Json>
          promoted_to_fixture: boolean
          replay_case: NonNullable<Json>
          reviewer_id: string
          symbol: string
          timeframe: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          corrected_levels?: NonNullable<Json>
          created_at?: string
          decision: string
          id?: string
          methodology_version: string
          note?: string | null
          original_decision?: NonNullable<Json>
          promoted_to_fixture?: boolean
          replay_case?: NonNullable<Json>
          reviewer_id: string
          symbol: string
          timeframe: string
          updated_at?: string
        }
        Update: {
          corrected_levels?: NonNullable<Json>
          created_at?: string
          decision?: string
          id?: string
          methodology_version?: string
          note?: string | null
          original_decision?: NonNullable<Json>
          promoted_to_fixture?: boolean
          replay_case?: NonNullable<Json>
          reviewer_id?: string
          symbol?: string
          timeframe?: string
          updated_at?: string
        }
        Relationships: []
      }
      scanner_methodology_versions: {
        Row: {
          activated_at: string | null
          created_at: string
          created_by: string | null
          id: string
          rules: NonNullable<Json>
          status: string
          summary: string
          updated_at: string
          version: string
        }
        ComputedFields: never
        Insert: {
          activated_at?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          rules?: NonNullable<Json>
          status?: string
          summary: string
          updated_at?: string
          version: string
        }
        Update: {
          activated_at?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          rules?: NonNullable<Json>
          status?: string
          summary?: string
          updated_at?: string
          version?: string
        }
        Relationships: []
      }
      scanner_program_scores: {
        Row: {
          band: string
          bias: string
          composite: number
          cost_r: number | null
          created_at: string
          families: NonNullable<Json>
          id: string
          instrument_class: string
          legacy_grade: string
          lower_bound_r: number | null
          net_r: number | null
          percentile: number | null
          published_grade: string | null
          raw_band: string
          reasons: NonNullable<Json>
          sample_size: number
          shadow: boolean
          six_dimension: Json | null
          symbol: string
          tier: string
          timeframe: string
          vetoes: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          band: string
          bias: string
          composite: number
          cost_r?: number | null
          created_at?: string
          families?: NonNullable<Json>
          id?: string
          instrument_class: string
          legacy_grade: string
          lower_bound_r?: number | null
          net_r?: number | null
          percentile?: number | null
          published_grade?: string | null
          raw_band: string
          reasons?: NonNullable<Json>
          sample_size?: number
          shadow?: boolean
          six_dimension?: Json | null
          symbol: string
          tier: string
          timeframe: string
          vetoes?: NonNullable<Json>
        }
        Update: {
          band?: string
          bias?: string
          composite?: number
          cost_r?: number | null
          created_at?: string
          families?: NonNullable<Json>
          id?: string
          instrument_class?: string
          legacy_grade?: string
          lower_bound_r?: number | null
          net_r?: number | null
          percentile?: number | null
          published_grade?: string | null
          raw_band?: string
          reasons?: NonNullable<Json>
          sample_size?: number
          shadow?: boolean
          six_dimension?: Json | null
          symbol?: string
          tier?: string
          timeframe?: string
          vetoes?: NonNullable<Json>
        }
        Relationships: []
      }
      signal_alert_prefs: {
        Row: {
          created_at: string
          enabled: boolean
          last_alert_at: string | null
          min_grade: string
          models: string[]
          quiet_from: number
          quiet_to: number
          symbols: string[]
          timezone: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          enabled?: boolean
          last_alert_at?: string | null
          min_grade?: string
          models?: string[]
          quiet_from?: number
          quiet_to?: number
          symbols?: string[]
          timezone?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          enabled?: boolean
          last_alert_at?: string | null
          min_grade?: string
          models?: string[]
          quiet_from?: number
          quiet_to?: number
          symbols?: string[]
          timezone?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      signal_corrections: {
        Row: {
          corrected_at: string
          field: string
          id: string
          new_value: string | null
          old_value: string | null
          reason: string
          signal_id: string
        }
        ComputedFields: never
        Insert: {
          corrected_at?: string
          field: string
          id?: string
          new_value?: string | null
          old_value?: string | null
          reason: string
          signal_id: string
        }
        Update: {
          corrected_at?: string
          field?: string
          id?: string
          new_value?: string | null
          old_value?: string | null
          reason?: string
          signal_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "signal_corrections_signal_id_fkey"
            columns: ["signal_id"]
            isOneToOne: false
            referencedRelation: "signal_scores"
            referencedColumns: ["id"]
          },
        ]
      }
      signal_feed: {
        Row: {
          action: string
          bias: string
          confidence: number | null
          created_at: string
          entry: number | null
          grade: string
          id: string
          notes: string | null
          rr: number | null
          stop: number | null
          symbol: string
          tp1: number | null
        }
        ComputedFields: never
        Insert: {
          action: string
          bias: string
          confidence?: number | null
          created_at?: string
          entry?: number | null
          grade: string
          id?: string
          notes?: string | null
          rr?: number | null
          stop?: number | null
          symbol: string
          tp1?: number | null
        }
        Update: {
          action?: string
          bias?: string
          confidence?: number | null
          created_at?: string
          entry?: number | null
          grade?: string
          id?: string
          notes?: string | null
          rr?: number | null
          stop?: number | null
          symbol?: string
          tp1?: number | null
        }
        Relationships: []
      }
      signal_inbound_keys: {
        Row: {
          created_at: string
          id: string
          label: string
          last_used_at: string | null
          revoked_at: string | null
          source: string
          token: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          label?: string
          last_used_at?: string | null
          revoked_at?: string | null
          source?: string
          token: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          label?: string
          last_used_at?: string | null
          revoked_at?: string | null
          source?: string
          token?: string
          user_id?: string
        }
        Relationships: []
      }
      signal_scores: {
        Row: {
          bars_to_resolve: number | null
          bias: string
          confidence: number | null
          correlated: boolean
          correlation_cluster: string | null
          cost_r: number | null
          counter_trend: boolean
          created_at: string
          entry: number
          entry_candidate_r: Json | null
          entry_candidates: Json | null
          entry_diff_r: number | null
          entry_distance_r: number | null
          entry_model: string
          filed_hash: string | null
          grade: string
          htf_bias: string | null
          id: string
          mae_r: number | null
          methodology_version: string
          mfe_r: number | null
          model_id: string
          model_version: string
          net_r: number | null
          ob_shadow_entry: number | null
          ob_shadow_label: string | null
          ob_shadow_r: number | null
          ob_shadow_stop: number | null
          planned_r: number | null
          realized_r: number | null
          recognized_setups: Json | null
          rescued: boolean
          resolved_at: string | null
          seq_h1_phase: string | null
          seq_session_phase: string | null
          seq_shadow_entry: number | null
          seq_shadow_label: string | null
          seq_shadow_r: number | null
          seq_shadow_status: string | null
          seq_shadow_stop: number | null
          seq_shadow_target: number | null
          shadow_tp1r_r: number | null
          source: string
          status: string
          stop: number
          strategy_id: string | null
          symbol: string
          taken: boolean
          timeframe: string
          tp1: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          bars_to_resolve?: number | null
          bias: string
          confidence?: number | null
          correlated?: boolean
          correlation_cluster?: string | null
          cost_r?: number | null
          counter_trend?: boolean
          created_at?: string
          entry: number
          entry_candidate_r?: Json | null
          entry_candidates?: Json | null
          entry_diff_r?: number | null
          entry_distance_r?: number | null
          entry_model?: string
          filed_hash?: string | null
          grade: string
          htf_bias?: string | null
          id?: string
          mae_r?: number | null
          methodology_version?: string
          mfe_r?: number | null
          model_id?: string
          model_version?: string
          net_r?: number | null
          ob_shadow_entry?: number | null
          ob_shadow_label?: string | null
          ob_shadow_r?: number | null
          ob_shadow_stop?: number | null
          planned_r?: number | null
          realized_r?: number | null
          recognized_setups?: Json | null
          rescued?: boolean
          resolved_at?: string | null
          seq_h1_phase?: string | null
          seq_session_phase?: string | null
          seq_shadow_entry?: number | null
          seq_shadow_label?: string | null
          seq_shadow_r?: number | null
          seq_shadow_status?: string | null
          seq_shadow_stop?: number | null
          seq_shadow_target?: number | null
          shadow_tp1r_r?: number | null
          source?: string
          status?: string
          stop: number
          strategy_id?: string | null
          symbol: string
          taken?: boolean
          timeframe?: string
          tp1: number
          updated_at?: string
          user_id: string
        }
        Update: {
          bars_to_resolve?: number | null
          bias?: string
          confidence?: number | null
          correlated?: boolean
          correlation_cluster?: string | null
          cost_r?: number | null
          counter_trend?: boolean
          created_at?: string
          entry?: number
          entry_candidate_r?: Json | null
          entry_candidates?: Json | null
          entry_diff_r?: number | null
          entry_distance_r?: number | null
          entry_model?: string
          filed_hash?: string | null
          grade?: string
          htf_bias?: string | null
          id?: string
          mae_r?: number | null
          methodology_version?: string
          mfe_r?: number | null
          model_id?: string
          model_version?: string
          net_r?: number | null
          ob_shadow_entry?: number | null
          ob_shadow_label?: string | null
          ob_shadow_r?: number | null
          ob_shadow_stop?: number | null
          planned_r?: number | null
          realized_r?: number | null
          recognized_setups?: Json | null
          rescued?: boolean
          resolved_at?: string | null
          seq_h1_phase?: string | null
          seq_session_phase?: string | null
          seq_shadow_entry?: number | null
          seq_shadow_label?: string | null
          seq_shadow_r?: number | null
          seq_shadow_status?: string | null
          seq_shadow_stop?: number | null
          seq_shadow_target?: number | null
          shadow_tp1r_r?: number | null
          source?: string
          status?: string
          stop?: number
          strategy_id?: string | null
          symbol?: string
          taken?: boolean
          timeframe?: string
          tp1?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      strategy_performance: {
        Row: {
          created_at: string
          expectancy_r: number
          id: string
          max_drawdown_pct: number
          net_r: number
          source: string
          strategy_id: string
          symbol: string
          timeframe: string
          trades: number
          updated_at: string
          user_id: string
          win_rate: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expectancy_r?: number
          id?: string
          max_drawdown_pct?: number
          net_r?: number
          source?: string
          strategy_id: string
          symbol: string
          timeframe: string
          trades?: number
          updated_at?: string
          user_id: string
          win_rate?: number
        }
        Update: {
          created_at?: string
          expectancy_r?: number
          id?: string
          max_drawdown_pct?: number
          net_r?: number
          source?: string
          strategy_id?: string
          symbol?: string
          timeframe?: string
          trades?: number
          updated_at?: string
          user_id?: string
          win_rate?: number
        }
        Relationships: []
      }
      stripe_webhook_events: {
        Row: {
          created_at: string
          event_created_at: string | null
          event_id: string
          event_type: string
          processed_at: string
          stripe_subscription_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_created_at?: string | null
          event_id: string
          event_type: string
          processed_at?: string
          stripe_subscription_id?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          event_created_at?: string | null
          event_id?: string
          event_type?: string
          processed_at?: string
          stripe_subscription_id?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      subscriptions: {
        Row: {
          cancel_at_period_end: boolean
          created_at: string
          current_period_end: string | null
          last_event_at: string | null
          status: string
          stripe_customer_id: string | null
          stripe_subscription_id: string | null
          tier: string | null
          trial_end: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          cancel_at_period_end?: boolean
          created_at?: string
          current_period_end?: string | null
          last_event_at?: string | null
          status?: string
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          tier?: string | null
          trial_end?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          cancel_at_period_end?: boolean
          created_at?: string
          current_period_end?: string | null
          last_event_at?: string | null
          status?: string
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          tier?: string | null
          trial_end?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      support_tickets: {
        Row: {
          created_at: string
          id: string
          kind: string
          message: string
          reply_email: string
          sentiment: string | null
          status: string
          subject: string
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          kind?: string
          message: string
          reply_email: string
          sentiment?: string | null
          status?: string
          subject: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          kind?: string
          message?: string
          reply_email?: string
          sentiment?: string | null
          status?: string
          subject?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      suppressed_emails: {
        Row: {
          created_at: string
          email: string
          id: string
          metadata: Json | null
          reason: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          metadata?: Json | null
          reason: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          metadata?: Json | null
          reason?: string
        }
        Relationships: []
      }
      trader_connections: {
        Row: {
          created_at: string
          id: string
          user_a: string
          user_b: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          user_a: string
          user_b: string
        }
        Update: {
          created_at?: string
          id?: string
          user_a?: string
          user_b?: string
        }
        Relationships: []
      }
      trader_invites: {
        Row: {
          accepted_at: string | null
          accepted_by: string | null
          code: string
          created_at: string
          id: string
          inviter_id: string
          note: string | null
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          accepted_by?: string | null
          code: string
          created_at?: string
          id?: string
          inviter_id: string
          note?: string | null
        }
        Update: {
          accepted_at?: string | null
          accepted_by?: string | null
          code?: string
          created_at?: string
          id?: string
          inviter_id?: string
          note?: string | null
        }
        Relationships: []
      }
      trader_profiles: {
        Row: {
          accepted: boolean | null
          answers: NonNullable<Json>
          chosen_coach: string | null
          chosen_risk: Json | null
          chosen_strategies: string[] | null
          coach_tone: string
          created_at: string
          id: string
          recommended_coach: string
          recommended_strategies: string[]
          ref: string | null
          risk_defaults: NonNullable<Json>
          source: string
          trader_type: string
          user_id: string
          utm: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          accepted?: boolean | null
          answers?: NonNullable<Json>
          chosen_coach?: string | null
          chosen_risk?: Json | null
          chosen_strategies?: string[] | null
          coach_tone: string
          created_at?: string
          id?: string
          recommended_coach: string
          recommended_strategies?: string[]
          ref?: string | null
          risk_defaults?: NonNullable<Json>
          source: string
          trader_type: string
          user_id: string
          utm?: NonNullable<Json>
        }
        Update: {
          accepted?: boolean | null
          answers?: NonNullable<Json>
          chosen_coach?: string | null
          chosen_risk?: Json | null
          chosen_strategies?: string[] | null
          coach_tone?: string
          created_at?: string
          id?: string
          recommended_coach?: string
          recommended_strategies?: string[]
          ref?: string | null
          risk_defaults?: NonNullable<Json>
          source?: string
          trader_type?: string
          user_id?: string
          utm?: NonNullable<Json>
        }
        Relationships: []
      }
      user_broker_credentials: {
        Row: {
          account_id: string | null
          api_key_ciphertext: string
          broker: string
          created_at: string
          env: string
          id: string
          is_active: boolean
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          account_id?: string | null
          api_key_ciphertext: string
          broker?: string
          created_at?: string
          env?: string
          id?: string
          is_active?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          account_id?: string | null
          api_key_ciphertext?: string
          broker?: string
          created_at?: string
          env?: string
          id?: string
          is_active?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      weekly_reports: {
        Row: {
          created_at: string
          id: string
          lesson: string
          metrics_json: NonNullable<Json>
          user_id: string
          week_ending: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          lesson?: string
          metrics_json?: NonNullable<Json>
          user_id: string
          week_ending: string
        }
        Update: {
          created_at?: string
          id?: string
          lesson?: string
          metrics_json?: NonNullable<Json>
          user_id?: string
          week_ending?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_ai_cost_per_user: {
        Args: { _days?: number; _limit?: number }
        Returns: {
          calls: number
          cost_per_setup: number
          cost_usd: number
          email: string
          graded_setups: number
          user_id: string
        }[]
      }
      admin_ai_cost_summary: {
        Args: { _days?: number }
        Returns: {
          cached_input_tokens: number
          calls: number
          cost_usd: number
          input_tokens: number
          kind: string
          model: string
          output_tokens: number
        }[]
      }
      admin_force_password_change: {
        Args: { _required?: boolean; _user_id: string }
        Returns: undefined
      }
      admin_referral_stats: {
        Args: Record<PropertyKey, never>
        Returns: {
          count: number
          source: string
        }[]
      }
      admin_reset_free_quota: {
        Args: { _month: string; _user_id: string }
        Returns: undefined
      }
      admin_set_ai_model_pref: {
        Args: { _pref: string; _user_id: string }
        Returns: undefined
      }
      admin_set_banned: {
        Args: { _banned: boolean; _reason?: string; _user_id: string }
        Returns: undefined
      }
      admin_set_flag: {
        Args: { _enabled: boolean; _key: string }
        Returns: {
          created_at: string
          enabled: boolean
          key: string
          note: string | null
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "app_flags"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      admin_set_platform_status: {
        Args: { _level: string; _message: string }
        Returns: {
          id: boolean
          level: string
          message: string
          updated_at: string
          updated_by: string | null
        }
        SetofOptions: {
          from: "*"
          to: "platform_status"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      admin_set_user_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: undefined
      }
      admin_usage_today: {
        Args: Record<PropertyKey, never>
        Returns: {
          requests: number
          screenshots: number
          user_id: string
        }[]
      }
      admin_users_overview: {
        Args: Record<PropertyKey, never>
        Returns: {
          ai_model_pref: string
          banned: boolean
          broker_account_type: string
          broker_connected: boolean
          broker_name: string
          created_at: string
          display_name: string
          email: string
          id: string
          onboarded: boolean
          referral_source: string
          role: string
        }[]
      }
      archive_expired_chat_threads: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      bump_ai_usage: {
        Args: { _cap: number; _user_id: string }
        Returns: number
      }
      bump_image_usage: {
        Args: { _cap: number; _user_id: string }
        Returns: number
      }
      consume_free_grade: {
        Args: {
          _limit: number
          _month: string
          _timezone?: string
          _user_id: string
        }
        Returns: number
      }
      free_grades_used: {
        Args: { _month: string; _user_id: string }
        Returns: number
      }
      get_public_leaderboard: {
        Args: { _limit?: number }
        Returns: {
          equity: number
          handle: string
          pnl_pct: number
          starting_balance: number
          trades: number
          updated_at: string
          win_rate: number
          wins: number
        }[]
      }
      get_social_roster: {
        Args: { _user_id: string }
        Returns: {
          connected_at: string
          display_name: string
          id: string
          losses: number
          wins: number
        }[]
      }
      has_active_subscription: { Args: { _user_id: string }; Returns: boolean }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      platform_accuracy_summary: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      redeem_invite: {
        Args: { _code: string; _user_id: string }
        Returns: string
      }
      save_liquidity_draw: {
        Args: {
          p_feed: string
          p_state: Json
          p_symbol: string
          p_time: number
          p_version: number
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "user"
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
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
      app_role: ["admin", "user"],
    },
  },
} as const
