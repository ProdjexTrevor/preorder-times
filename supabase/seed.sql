-- Demo seed: one collection, one product with variant, one shipping zone/rate, one preorder campaign.
-- Run after initial_schema. Replace UUIDs if your auth already has users.

-- Collection
INSERT INTO collections (id, name, slug, description, sort_order)
VALUES (
  'a0000000-0000-0000-0000-000000000001',
  'Demo Collection',
  'demo',
  'A sample collection for testing.',
  0
)
ON CONFLICT DO NOTHING;

-- Product
INSERT INTO products (id, collection_id, name, slug, description, status)
VALUES (
  'b0000000-0000-0000-0000-000000000001',
  'a0000000-0000-0000-0000-000000000001',
  'Demo Product',
  'demo-product',
  'A sample product for preorder.',
  'active'
)
ON CONFLICT DO NOTHING;

-- Variant
INSERT INTO product_variants (id, product_id, sku, name, price_cents, stock_quantity)
VALUES (
  'c0000000-0000-0000-0000-000000000001',
  'b0000000-0000-0000-0000-000000000001',
  'DEMO-SKU',
  'Default',
  2999,
  100
)
ON CONFLICT DO NOTHING;

-- Shipping zone and rate
INSERT INTO shipping_zones (id, name, country_codes)
VALUES (
  'd0000000-0000-0000-0000-000000000001',
  'United States',
  ARRAY['US']
)
ON CONFLICT DO NOTHING;

INSERT INTO shipping_rates (id, zone_id, name, price_cents, estimated_days_min, estimated_days_max)
VALUES (
  'e0000000-0000-0000-0000-000000000001',
  'd0000000-0000-0000-0000-000000000001',
  'Standard',
  599,
  5,
  10
)
ON CONFLICT DO NOTHING;

-- Preorder campaign (active window: adjust starts_at/ends_at for your timezone)
INSERT INTO preorder_campaigns (
  id,
  name,
  slug,
  status,
  starts_at,
  ends_at,
  estimated_ship_start,
  estimated_ship_end,
  ship_window_text,
  active
)
VALUES (
  'f0000000-0000-0000-0000-000000000001',
  'Demo Preorder Drop',
  'demo-drop',
  'active',
  NOW() - INTERVAL '1 day',
  NOW() + INTERVAL '7 days',
  CURRENT_DATE + INTERVAL '14 days',
  CURRENT_DATE + INTERVAL '21 days',
  'Ships within 2-3 weeks after the drop closes.',
  true
)
ON CONFLICT DO NOTHING;

-- Link product variant to campaign
INSERT INTO preorder_campaign_products (campaign_id, product_id, variant_id, price_cents, sort_order)
VALUES (
  'f0000000-0000-0000-0000-000000000001',
  'b0000000-0000-0000-0000-000000000001',
  'c0000000-0000-0000-0000-000000000001',
  2999,
  0
)
ON CONFLICT (campaign_id, variant_id) DO NOTHING;
