-- Preorder Ecommerce Platform — Initial Schema
-- Run in Supabase SQL Editor or via supabase db push

-- Enums
CREATE TYPE campaign_status AS ENUM (
  'draft', 'scheduled', 'active', 'closed', 'charging', 'completed', 'cancelled'
);

CREATE TYPE preorder_payment_status AS ENUM (
  'payment_method_saved',
  'awaiting_preorder_close',
  'payment_pending_attempt',
  'payment_succeeded',
  'payment_failed',
  'retry_scheduled',
  'cancelled'
);

CREATE TYPE order_status AS ENUM (
  'pending', 'paid', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded'
);

CREATE TYPE payment_attempt_status AS ENUM (
  'pending', 'succeeded', 'failed', 'requires_action', 'cancelled'
);

CREATE TYPE shipment_status AS ENUM (
  'pending', 'label_created', 'shipped', 'in_transit', 'delivered', 'exception'
);

-- Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Profiles (extends auth.users)
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  full_name TEXT,
  avatar_url TEXT,
  stripe_customer_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_profiles_stripe_customer ON profiles(stripe_customer_id);

-- Admin roles
CREATE TABLE admin_roles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'admin',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id)
);

CREATE INDEX idx_admin_roles_user ON admin_roles(user_id);

-- Addresses
CREATE TABLE addresses (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  label TEXT,
  full_name TEXT NOT NULL,
  line1 TEXT NOT NULL,
  line2 TEXT,
  city TEXT NOT NULL,
  state TEXT NOT NULL,
  postal_code TEXT NOT NULL,
  country TEXT NOT NULL DEFAULT 'US',
  phone TEXT,
  is_default_shipping BOOLEAN DEFAULT false,
  is_default_billing BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ
);

CREATE INDEX idx_addresses_user ON addresses(user_id) WHERE deleted_at IS NULL;

-- Collections
CREATE TABLE collections (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT,
  image_url TEXT,
  sort_order INT DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ
);

CREATE INDEX idx_collections_slug ON collections(slug) WHERE deleted_at IS NULL;

-- Products
CREATE TABLE products (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  collection_id UUID REFERENCES collections(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  slug TEXT NOT NULL,
  description TEXT,
  status TEXT NOT NULL DEFAULT 'active', -- active, draft, archived
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ
);

CREATE UNIQUE INDEX idx_products_slug ON products(slug) WHERE deleted_at IS NULL;
CREATE INDEX idx_products_collection ON products(collection_id) WHERE deleted_at IS NULL;

-- Product variants (SKU, price, stock)
CREATE TABLE product_variants (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  sku TEXT,
  name TEXT,
  price_cents INT NOT NULL,
  compare_at_cents INT,
  stock_quantity INT NOT NULL DEFAULT 0,
  weight_grams INT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ
);

CREATE INDEX idx_product_variants_product ON product_variants(product_id) WHERE deleted_at IS NULL;

-- Product images
CREATE TABLE product_images (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  variant_id UUID REFERENCES product_variants(id) ON DELETE SET NULL,
  url TEXT NOT NULL,
  alt TEXT,
  sort_order INT DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_product_images_product ON product_images(product_id);

-- Preorder campaigns
CREATE TABLE preorder_campaigns (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  status campaign_status NOT NULL DEFAULT 'draft',
  starts_at TIMESTAMPTZ NOT NULL,
  ends_at TIMESTAMPTZ NOT NULL,
  estimated_ship_start DATE,
  estimated_ship_end DATE,
  ship_window_text TEXT,
  terms TEXT,
  max_units INT,
  per_customer_limit INT,
  active BOOLEAN DEFAULT true,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ
);

CREATE INDEX idx_preorder_campaigns_slug ON preorder_campaigns(slug);
CREATE INDEX idx_preorder_campaigns_status_dates ON preorder_campaigns(status, starts_at, ends_at) WHERE deleted_at IS NULL;

-- Preorder campaign products (which products/variants, price override, limit)
CREATE TABLE preorder_campaign_products (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  campaign_id UUID NOT NULL REFERENCES preorder_campaigns(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  variant_id UUID NOT NULL REFERENCES product_variants(id) ON DELETE CASCADE,
  price_cents INT NOT NULL,
  max_quantity_per_order INT,
  sort_order INT DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(campaign_id, variant_id)
);

CREATE INDEX idx_preorder_campaign_products_campaign ON preorder_campaign_products(campaign_id);

-- Carts
CREATE TABLE carts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  session_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_carts_user ON carts(user_id);
CREATE INDEX idx_carts_session ON carts(session_id) WHERE session_id IS NOT NULL;

-- Cart items (can reference campaign for preorder context)
CREATE TABLE cart_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  cart_id UUID NOT NULL REFERENCES carts(id) ON DELETE CASCADE,
  variant_id UUID NOT NULL REFERENCES product_variants(id) ON DELETE CASCADE,
  campaign_id UUID REFERENCES preorder_campaigns(id) ON DELETE SET NULL,
  quantity INT NOT NULL CHECK (quantity > 0),
  price_cents INT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(cart_id, variant_id, campaign_id)
);

CREATE INDEX idx_cart_items_cart ON cart_items(cart_id);

-- Payment methods (Stripe PM ids)
CREATE TABLE payment_methods (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  stripe_payment_method_id TEXT NOT NULL,
  stripe_customer_id TEXT NOT NULL,
  brand TEXT,
  last4 TEXT,
  exp_month INT,
  exp_year INT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ
);

CREATE UNIQUE INDEX idx_payment_methods_stripe_pm ON payment_methods(stripe_payment_method_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_payment_methods_user ON payment_methods(user_id) WHERE deleted_at IS NULL;

-- Preorders
CREATE TABLE preorders (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  campaign_id UUID NOT NULL REFERENCES preorder_campaigns(id) ON DELETE RESTRICT,
  payment_method_id UUID REFERENCES payment_methods(id) ON DELETE SET NULL,
  payment_status preorder_payment_status NOT NULL DEFAULT 'payment_method_saved',
  shipping_address_id UUID REFERENCES addresses(id) ON DELETE SET NULL,
  billing_address_id UUID REFERENCES addresses(id) ON DELETE SET NULL,
  shipping_method_id UUID, -- references shipping_rates.id (added in shipping migration if needed)
  shipping_amount_cents INT NOT NULL DEFAULT 0,
  subtotal_cents INT NOT NULL,
  tax_cents INT NOT NULL DEFAULT 0,
  total_cents INT NOT NULL,
  currency TEXT NOT NULL DEFAULT 'usd',
  retry_count INT NOT NULL DEFAULT 0,
  next_retry_at TIMESTAMPTZ,
  stripe_payment_intent_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  charged_at TIMESTAMPTZ,
  order_id UUID -- set when converted to order (FK added after orders table)
);

CREATE INDEX idx_preorders_user ON preorders(user_id);
CREATE INDEX idx_preorders_campaign ON preorders(campaign_id);
CREATE INDEX idx_preorders_payment_status ON preorders(payment_status);
CREATE INDEX idx_preorders_charge_eligible ON preorders(payment_status, next_retry_at)
  WHERE payment_status IN ('awaiting_preorder_close', 'payment_pending_attempt', 'retry_scheduled');

-- Preorder items (snapshot at preorder time)
CREATE TABLE preorder_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  preorder_id UUID NOT NULL REFERENCES preorders(id) ON DELETE CASCADE,
  variant_id UUID NOT NULL REFERENCES product_variants(id) ON DELETE RESTRICT,
  campaign_product_id UUID REFERENCES preorder_campaign_products(id) ON DELETE SET NULL,
  quantity INT NOT NULL,
  price_cents INT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_preorder_items_preorder ON preorder_items(preorder_id);

-- Orders (created after successful charge)
CREATE TABLE orders (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  preorder_id UUID REFERENCES preorders(id) ON DELETE SET NULL,
  order_number TEXT NOT NULL UNIQUE,
  status order_status NOT NULL DEFAULT 'pending',
  shipping_address_id UUID REFERENCES addresses(id) ON DELETE SET NULL,
  billing_address_id UUID REFERENCES addresses(id) ON DELETE SET NULL,
  shipping_method_id UUID,
  shipping_amount_cents INT NOT NULL DEFAULT 0,
  subtotal_cents INT NOT NULL,
  tax_cents INT NOT NULL DEFAULT 0,
  total_cents INT NOT NULL,
  currency TEXT NOT NULL DEFAULT 'usd',
  stripe_payment_intent_id TEXT,
  paid_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE preorders ADD CONSTRAINT fk_preorders_order
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE SET NULL;

CREATE INDEX idx_orders_user ON orders(user_id);
CREATE INDEX idx_orders_number ON orders(order_number);
CREATE INDEX idx_orders_status ON orders(status);

-- Order items
CREATE TABLE order_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  variant_id UUID NOT NULL REFERENCES product_variants(id) ON DELETE RESTRICT,
  quantity INT NOT NULL,
  price_cents INT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_order_items_order ON order_items(order_id);

-- Payment attempts (audit log for each charge attempt)
CREATE TABLE payment_attempts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  preorder_id UUID NOT NULL REFERENCES preorders(id) ON DELETE CASCADE,
  stripe_payment_intent_id TEXT,
  status payment_attempt_status NOT NULL,
  amount_cents INT NOT NULL,
  failure_code TEXT,
  failure_message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_payment_attempts_preorder ON payment_attempts(preorder_id);

-- Shipping zones
CREATE TABLE shipping_zones (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  country_codes TEXT[] NOT NULL DEFAULT ARRAY['US'],
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ
);

-- Shipping rates
CREATE TABLE shipping_rates (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  zone_id UUID NOT NULL REFERENCES shipping_zones(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  price_cents INT NOT NULL,
  min_order_cents INT,
  max_order_cents INT,
  min_weight_grams INT,
  max_weight_grams INT,
  estimated_days_min INT,
  estimated_days_max INT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ
);

CREATE INDEX idx_shipping_rates_zone ON shipping_rates(zone_id) WHERE deleted_at IS NULL;

-- Add shipping_rates FK to preorders/orders if we use UUID
-- (preorders.shipping_method_id, orders.shipping_method_id can reference shipping_rates.id)
ALTER TABLE preorders ADD CONSTRAINT fk_preorders_shipping_rate
  FOREIGN KEY (shipping_method_id) REFERENCES shipping_rates(id) ON DELETE SET NULL;
ALTER TABLE orders ADD CONSTRAINT fk_orders_shipping_rate
  FOREIGN KEY (shipping_method_id) REFERENCES shipping_rates(id) ON DELETE SET NULL;

-- Shipments
CREATE TABLE shipments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  carrier TEXT,
  tracking_number TEXT,
  tracking_url TEXT,
  status shipment_status NOT NULL DEFAULT 'pending',
  shipped_at TIMESTAMPTZ,
  delivered_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_shipments_order ON shipments(order_id);

-- Shipment items
CREATE TABLE shipment_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  shipment_id UUID NOT NULL REFERENCES shipments(id) ON DELETE CASCADE,
  order_item_id UUID NOT NULL REFERENCES order_items(id) ON DELETE CASCADE,
  quantity INT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_shipment_items_shipment ON shipment_items(shipment_id);

-- Audit logs (admin actions)
CREATE TABLE audit_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  resource_type TEXT,
  resource_id TEXT,
  payload JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_audit_logs_user ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_created ON audit_logs(created_at DESC);

-- RLS
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE addresses ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE carts ENABLE ROW LEVEL SECURITY;
ALTER TABLE cart_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_methods ENABLE ROW LEVEL SECURITY;
ALTER TABLE preorders ENABLE ROW LEVEL SECURITY;
ALTER TABLE preorder_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE shipments ENABLE ROW LEVEL SECURITY;
ALTER TABLE shipment_items ENABLE ROW LEVEL SECURITY;

-- Profiles: own row
CREATE POLICY profiles_select_own ON profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY profiles_update_own ON profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY profiles_insert_own ON profiles FOR INSERT WITH CHECK (auth.uid() = id);

-- Addresses: own rows
CREATE POLICY addresses_all_own ON addresses FOR ALL USING (auth.uid() = user_id);

-- Admin: only admins read admin_roles; service role can manage
CREATE POLICY admin_roles_select_admin ON admin_roles FOR SELECT
  USING (EXISTS (SELECT 1 FROM admin_roles ar WHERE ar.user_id = auth.uid()));

-- Carts: own or session (session handled in app)
CREATE POLICY carts_own ON carts FOR ALL USING (auth.uid() = user_id OR user_id IS NULL);

-- Cart items: via cart ownership (simplified: allow all for cart_id; app ensures cart belongs to user/session)
CREATE POLICY cart_items_via_cart ON cart_items FOR ALL
  USING (EXISTS (SELECT 1 FROM carts c WHERE c.id = cart_items.cart_id AND (c.user_id = auth.uid() OR c.user_id IS NULL)));

-- Payment methods: own
CREATE POLICY payment_methods_own ON payment_methods FOR ALL USING (auth.uid() = user_id);

-- Preorders: own
CREATE POLICY preorders_own ON preorders FOR ALL USING (auth.uid() = user_id);

-- Preorder items: via preorder
CREATE POLICY preorder_items_via_preorder ON preorder_items FOR SELECT
  USING (EXISTS (SELECT 1 FROM preorders p WHERE p.id = preorder_items.preorder_id AND p.user_id = auth.uid()));

-- Orders: own
CREATE POLICY orders_own ON orders FOR ALL USING (auth.uid() = user_id);

-- Order items: via order
CREATE POLICY order_items_via_order ON order_items FOR SELECT
  USING (EXISTS (SELECT 1 FROM orders o WHERE o.id = order_items.order_id AND o.user_id = auth.uid()));

-- Payment attempts: via preorder (read only for customer)
CREATE POLICY payment_attempts_via_preorder ON payment_attempts FOR SELECT
  USING (EXISTS (SELECT 1 FROM preorders p WHERE p.id = payment_attempts.preorder_id AND p.user_id = auth.uid()));

-- Shipments: via order
CREATE POLICY shipments_via_order ON shipments FOR SELECT
  USING (EXISTS (SELECT 1 FROM orders o WHERE o.id = shipments.order_id AND o.user_id = auth.uid()));

-- Shipment items: via shipment -> order
CREATE POLICY shipment_items_via_shipment ON shipment_items FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM shipments s
    JOIN orders o ON o.id = s.order_id
    WHERE s.id = shipment_items.shipment_id AND o.user_id = auth.uid()
  ));

-- Public read for storefront (no RLS or allow anon read for products/collections/campaigns)
-- Products, collections, campaigns: public read for active/draft visibility controlled in app
ALTER TABLE collections ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE preorder_campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE preorder_campaign_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE shipping_zones ENABLE ROW LEVEL SECURITY;
ALTER TABLE shipping_rates ENABLE ROW LEVEL SECURITY;

CREATE POLICY collections_select_public ON collections FOR SELECT USING (deleted_at IS NULL);
CREATE POLICY products_select_public ON products FOR SELECT USING (deleted_at IS NULL);
CREATE POLICY product_variants_select_public ON product_variants FOR SELECT USING (deleted_at IS NULL);
CREATE POLICY product_images_select_public ON product_images FOR SELECT USING (true);
CREATE POLICY preorder_campaigns_select_public ON preorder_campaigns FOR SELECT USING (deleted_at IS NULL);
CREATE POLICY preorder_campaign_products_select_public ON preorder_campaign_products FOR SELECT USING (true);
CREATE POLICY shipping_zones_select_public ON shipping_zones FOR SELECT USING (deleted_at IS NULL);
CREATE POLICY shipping_rates_select_public ON shipping_rates FOR SELECT USING (deleted_at IS NULL);

-- Admin full access: use service role key in server for admin mutations, or add policies that check admin_roles
-- For admin tables (products, collections, campaigns, orders, etc. write), we do mutations from Next.js with service role or with a policy that checks admin_roles. Here we add admin write policies that require admin role.
CREATE POLICY products_admin ON products FOR ALL USING (
  EXISTS (SELECT 1 FROM admin_roles ar WHERE ar.user_id = auth.uid())
);
CREATE POLICY collections_admin ON collections FOR ALL USING (
  EXISTS (SELECT 1 FROM admin_roles ar WHERE ar.user_id = auth.uid())
);
CREATE POLICY preorder_campaigns_admin ON preorder_campaigns FOR ALL USING (
  EXISTS (SELECT 1 FROM admin_roles ar WHERE ar.user_id = auth.uid())
);
-- Allow anon/authenticated to read products/collections/campaigns; above admin policy allows all for admins. We need separate read for public. So: public read already via _select_public; for products/collections we need to allow both. In Postgres RLS, multiple policies are OR'd. So SELECT is already allowed by _select_public; FOR ALL with admin check gives admins INSERT/UPDATE/DELETE. Good.

-- Trigger: update updated_at
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER profiles_updated_at BEFORE UPDATE ON profiles FOR EACH ROW EXECUTE PROCEDURE set_updated_at();
CREATE TRIGGER addresses_updated_at BEFORE UPDATE ON addresses FOR EACH ROW EXECUTE PROCEDURE set_updated_at();
CREATE TRIGGER collections_updated_at BEFORE UPDATE ON collections FOR EACH ROW EXECUTE PROCEDURE set_updated_at();
CREATE TRIGGER products_updated_at BEFORE UPDATE ON products FOR EACH ROW EXECUTE PROCEDURE set_updated_at();
CREATE TRIGGER product_variants_updated_at BEFORE UPDATE ON product_variants FOR EACH ROW EXECUTE PROCEDURE set_updated_at();
CREATE TRIGGER carts_updated_at BEFORE UPDATE ON carts FOR EACH ROW EXECUTE PROCEDURE set_updated_at();
CREATE TRIGGER cart_items_updated_at BEFORE UPDATE ON cart_items FOR EACH ROW EXECUTE PROCEDURE set_updated_at();
CREATE TRIGGER preorders_updated_at BEFORE UPDATE ON preorders FOR EACH ROW EXECUTE PROCEDURE set_updated_at();
CREATE TRIGGER preorder_campaigns_updated_at BEFORE UPDATE ON preorder_campaigns FOR EACH ROW EXECUTE PROCEDURE set_updated_at();
CREATE TRIGGER orders_updated_at BEFORE UPDATE ON orders FOR EACH ROW EXECUTE PROCEDURE set_updated_at();
CREATE TRIGGER shipping_zones_updated_at BEFORE UPDATE ON shipping_zones FOR EACH ROW EXECUTE PROCEDURE set_updated_at();
CREATE TRIGGER shipping_rates_updated_at BEFORE UPDATE ON shipping_rates FOR EACH ROW EXECUTE PROCEDURE set_updated_at();
CREATE TRIGGER shipments_updated_at BEFORE UPDATE ON shipments FOR EACH ROW EXECUTE PROCEDURE set_updated_at();
CREATE TRIGGER payment_methods_updated_at BEFORE UPDATE ON payment_methods FOR EACH ROW EXECUTE PROCEDURE set_updated_at();

-- Function: create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', '')
  )
  ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    full_name = COALESCE(EXCLUDED.full_name, profiles.full_name),
    updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();
