-- KeepSpace Initial Seed Data
-- Initial Storage Categories
INSERT INTO public.storage_categories (slug, name, description, icon, display_order, is_active)
VALUES
  ('household', 'Household Belongings', 'Boxes, personal effects, appliances, and seasonal domestic goods', 'home', 1, true),
  ('luggage', 'Luggage & Bags', 'Suitcases, travel backpacks, student storage, and short-term transit bags', 'briefcase', 2, true),
  ('furniture', 'Furniture & Decor', 'Sofas, bed frames, dining sets, wardrobes, and home furnishings', 'armchair', 3, true),
  ('electronics', 'Electronics & Equipment', 'IT hardware, appliances, camera gear, and sensitive electronic equipment', 'cpu', 4, true),
  ('business_inventory', 'Business Inventory', 'E-commerce stock, retail inventory, cartons, and document archives', 'boxes', 5, true),
  ('commercial_storage', 'Commercial Space', 'Pallet storage, workshop space, and bulk commercial warehouse capacity', 'warehouse', 6, true)
ON CONFLICT (slug) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  icon = EXCLUDED.icon,
  display_order = EXCLUDED.display_order;
