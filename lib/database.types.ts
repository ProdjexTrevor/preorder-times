/**
 * Supabase DB types. Generate with: supabase gen types typescript --local > lib/database.types.ts
 * Placeholder types matching initial_schema for development.
 */

export type CampaignStatus =
  | "draft"
  | "scheduled"
  | "active"
  | "closed"
  | "charging"
  | "completed"
  | "cancelled";

export type PreorderPaymentStatus =
  | "payment_method_saved"
  | "awaiting_preorder_close"
  | "payment_pending_attempt"
  | "payment_succeeded"
  | "payment_failed"
  | "retry_scheduled"
  | "cancelled";

export type OrderStatus =
  | "pending"
  | "paid"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled"
  | "refunded";

export type PaymentAttemptStatus =
  | "pending"
  | "succeeded"
  | "failed"
  | "requires_action"
  | "cancelled";

export type ShipmentStatus =
  | "pending"
  | "label_created"
  | "shipped"
  | "in_transit"
  | "delivered"
  | "exception";

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          email: string;
          full_name: string | null;
          avatar_url: string | null;
          stripe_customer_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database["public"]["Tables"]["profiles"]["Row"], "created_at" | "updated_at"> & {
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["profiles"]["Insert"]>;
      };
      addresses: {
        Row: {
          id: string;
          user_id: string;
          label: string | null;
          full_name: string;
          line1: string;
          line2: string | null;
          city: string;
          state: string;
          postal_code: string;
          country: string;
          phone: string | null;
          is_default_shipping: boolean;
          is_default_billing: boolean;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: Omit<Database["public"]["Tables"]["addresses"]["Row"], "id" | "created_at" | "updated_at"> & {
          id?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["addresses"]["Insert"]>;
      };
      collections: {
        Row: {
          id: string;
          name: string;
          slug: string;
          description: string | null;
          image_url: string | null;
          sort_order: number;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: Omit<Database["public"]["Tables"]["collections"]["Row"], "id" | "created_at" | "updated_at"> & {
          id?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["collections"]["Insert"]>;
      };
      products: {
        Row: {
          id: string;
          collection_id: string | null;
          name: string;
          slug: string;
          description: string | null;
          status: string;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: Omit<Database["public"]["Tables"]["products"]["Row"], "id" | "created_at" | "updated_at"> & {
          id?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["products"]["Insert"]>;
      };
      product_variants: {
        Row: {
          id: string;
          product_id: string;
          sku: string | null;
          name: string | null;
          price_cents: number;
          compare_at_cents: number | null;
          stock_quantity: number;
          weight_grams: number | null;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: Omit<Database["public"]["Tables"]["product_variants"]["Row"], "id" | "created_at" | "updated_at"> & {
          id?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["product_variants"]["Insert"]>;
      };
      product_images: {
        Row: {
          id: string;
          product_id: string;
          variant_id: string | null;
          url: string;
          alt: string | null;
          sort_order: number;
          created_at: string;
        };
        Insert: Omit<Database["public"]["Tables"]["product_images"]["Row"], "id" | "created_at"> & {
          id?: string;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["product_images"]["Insert"]>;
      };
      preorder_campaigns: {
        Row: {
          id: string;
          name: string;
          slug: string;
          status: CampaignStatus;
          starts_at: string;
          ends_at: string;
          estimated_ship_start: string | null;
          estimated_ship_end: string | null;
          ship_window_text: string | null;
          terms: string | null;
          max_units: number | null;
          per_customer_limit: number | null;
          active: boolean;
          created_by: string | null;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: Omit<Database["public"]["Tables"]["preorder_campaigns"]["Row"], "id" | "created_at" | "updated_at"> & {
          id?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["preorder_campaigns"]["Insert"]>;
      };
      preorder_campaign_products: {
        Row: {
          id: string;
          campaign_id: string;
          product_id: string;
          variant_id: string;
          price_cents: number;
          max_quantity_per_order: number | null;
          sort_order: number;
          created_at: string;
        };
        Insert: Omit<Database["public"]["Tables"]["preorder_campaign_products"]["Row"], "id" | "created_at"> & {
          id?: string;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["preorder_campaign_products"]["Insert"]>;
      };
      carts: {
        Row: {
          id: string;
          user_id: string | null;
          session_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database["public"]["Tables"]["carts"]["Row"], "id" | "created_at" | "updated_at"> & {
          id?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["carts"]["Insert"]>;
      };
      cart_items: {
        Row: {
          id: string;
          cart_id: string;
          variant_id: string;
          campaign_id: string | null;
          quantity: number;
          price_cents: number;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database["public"]["Tables"]["cart_items"]["Row"], "id" | "created_at" | "updated_at"> & {
          id?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["cart_items"]["Insert"]>;
      };
      payment_methods: {
        Row: {
          id: string;
          user_id: string;
          stripe_payment_method_id: string;
          stripe_customer_id: string;
          brand: string | null;
          last4: string | null;
          exp_month: number | null;
          exp_year: number | null;
          created_at: string;
          deleted_at: string | null;
        };
        Insert: Omit<Database["public"]["Tables"]["payment_methods"]["Row"], "id" | "created_at"> & {
          id?: string;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["payment_methods"]["Insert"]>;
      };
      preorders: {
        Row: {
          id: string;
          user_id: string;
          campaign_id: string;
          payment_method_id: string | null;
          payment_status: PreorderPaymentStatus;
          shipping_address_id: string | null;
          billing_address_id: string | null;
          shipping_method_id: string | null;
          shipping_amount_cents: number;
          subtotal_cents: number;
          tax_cents: number;
          total_cents: number;
          currency: string;
          retry_count: number;
          next_retry_at: string | null;
          stripe_payment_intent_id: string | null;
          created_at: string;
          updated_at: string;
          charged_at: string | null;
          order_id: string | null;
        };
        Insert: Omit<Database["public"]["Tables"]["preorders"]["Row"], "id" | "created_at" | "updated_at"> & {
          id?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["preorders"]["Insert"]>;
      };
      preorder_items: {
        Row: {
          id: string;
          preorder_id: string;
          variant_id: string;
          campaign_product_id: string | null;
          quantity: number;
          price_cents: number;
          created_at: string;
        };
        Insert: Omit<Database["public"]["Tables"]["preorder_items"]["Row"], "id" | "created_at"> & {
          id?: string;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["preorder_items"]["Insert"]>;
      };
      orders: {
        Row: {
          id: string;
          user_id: string;
          preorder_id: string | null;
          order_number: string;
          status: OrderStatus;
          shipping_address_id: string | null;
          billing_address_id: string | null;
          shipping_method_id: string | null;
          shipping_amount_cents: number;
          subtotal_cents: number;
          tax_cents: number;
          total_cents: number;
          currency: string;
          stripe_payment_intent_id: string | null;
          paid_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database["public"]["Tables"]["orders"]["Row"], "id" | "created_at" | "updated_at"> & {
          id?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["orders"]["Insert"]>;
      };
      order_items: {
        Row: {
          id: string;
          order_id: string;
          variant_id: string;
          quantity: number;
          price_cents: number;
          created_at: string;
        };
        Insert: Omit<Database["public"]["Tables"]["order_items"]["Row"], "id" | "created_at"> & {
          id?: string;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["order_items"]["Insert"]>;
      };
      payment_attempts: {
        Row: {
          id: string;
          preorder_id: string;
          stripe_payment_intent_id: string | null;
          status: PaymentAttemptStatus;
          amount_cents: number;
          failure_code: string | null;
          failure_message: string | null;
          created_at: string;
        };
        Insert: Omit<Database["public"]["Tables"]["payment_attempts"]["Row"], "id" | "created_at"> & {
          id?: string;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["payment_attempts"]["Insert"]>;
      };
      shipping_zones: {
        Row: {
          id: string;
          name: string;
          country_codes: string[];
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: Omit<Database["public"]["Tables"]["shipping_zones"]["Row"], "id" | "created_at" | "updated_at"> & {
          id?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["shipping_zones"]["Insert"]>;
      };
      shipping_rates: {
        Row: {
          id: string;
          zone_id: string;
          name: string;
          price_cents: number;
          min_order_cents: number | null;
          max_order_cents: number | null;
          min_weight_grams: number | null;
          max_weight_grams: number | null;
          estimated_days_min: number | null;
          estimated_days_max: number | null;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: Omit<Database["public"]["Tables"]["shipping_rates"]["Row"], "id" | "created_at" | "updated_at"> & {
          id?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["shipping_rates"]["Insert"]>;
      };
      shipments: {
        Row: {
          id: string;
          order_id: string;
          carrier: string | null;
          tracking_number: string | null;
          tracking_url: string | null;
          status: ShipmentStatus;
          shipped_at: string | null;
          delivered_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database["public"]["Tables"]["shipments"]["Row"], "id" | "created_at" | "updated_at"> & {
          id?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["shipments"]["Insert"]>;
      };
      shipment_items: {
        Row: {
          id: string;
          shipment_id: string;
          order_item_id: string;
          quantity: number;
          created_at: string;
        };
        Insert: Omit<Database["public"]["Tables"]["shipment_items"]["Row"], "id" | "created_at"> & {
          id?: string;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["shipment_items"]["Insert"]>;
      };
      admin_roles: {
        Row: {
          id: string;
          user_id: string;
          role: string;
          created_at: string;
        };
        Insert: Omit<Database["public"]["Tables"]["admin_roles"]["Row"], "id" | "created_at"> & {
          id?: string;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["admin_roles"]["Insert"]>;
      };
      audit_logs: {
        Row: {
          id: string;
          user_id: string | null;
          action: string;
          resource_type: string | null;
          resource_id: string | null;
          payload: unknown;
          created_at: string;
        };
        Insert: Omit<Database["public"]["Tables"]["audit_logs"]["Row"], "id" | "created_at"> & {
          id?: string;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["audit_logs"]["Insert"]>;
      };
    };
  };
}

export type Tables<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Row"];
