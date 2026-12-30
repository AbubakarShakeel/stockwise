-- ============================================================================
-- STOCKWISE Seed Data (Run AFTER schema.sql in pgAdmin 4 Query Tool)
-- Saves categories, products, initial stock levels, settings, and default admin.
-- ============================================================================

INSERT INTO app_settings (id, store_name, default_low_stock_threshold, concurrency_strategy)
VALUES (1, 'STOCKWISE', 5, 'pessimistic')
ON CONFLICT (id) DO NOTHING;

INSERT INTO categories (id, name, slug, description, icon) VALUES
  ('cat-computing', 'Laptops & Computing', 'laptops-computing', 'High-performance laptops, workstations, and ultrabooks for work and study.', 'Laptop'),
  ('cat-audio', 'Audio & Headphones', 'audio-headphones', 'Studio headphones, wireless earbuds, and desktop speakers.', 'Headphones'),
  ('cat-displays', 'Monitors & Displays', 'monitors-displays', '4K IPS monitors, ultrawide displays, and ergonomic arms.', 'Monitor'),
  ('cat-peripherals', 'Peripherals', 'peripherals', 'Mechanical keyboards, precision mice, and USB-C hubs.', 'Keyboard'),
  ('cat-accessories', 'Smart Accessories', 'smart-accessories', 'GaN chargers, SSD storage, webcams, and desk gear.', 'Cpu')
ON CONFLICT (id) DO NOTHING;

INSERT INTO products (
  id, sku, name, category, price, original_price, stock, min_stock_threshold,
  status, featured, best_seller, rating, sold_count, image, description, specs
) VALUES
  (
    'PROD-101', 'SW-LPT-001', 'ProBook Ultra 15 Laptop', 'Laptops & Computing',
    1299.00, 1449.00, 1, 4, 'Active', TRUE, TRUE, 4.9, 84,
    'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=800&q=80',
    '15.6-inch Retina IPS workstation laptop with 16GB unified memory, 512GB NVMe SSD, and all-day battery life.',
    '["16GB RAM / 512GB NVMe SSD", "15.6\" 2.5K Anti-Glare IPS", "Thunderbolt 4 + Wi-Fi 6E", "1.48 kg Anodized Aluminum"]'::jsonb
  ),
  (
    'PROD-102', 'SW-AUD-002', 'StudioPulse ANC Wireless Headphones', 'Audio & Headphones',
    249.00, 299.00, 18, 5, 'Active', TRUE, TRUE, 4.8, 142,
    'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80',
    'Hybrid active noise cancellation headphones with 40mm custom acoustic drivers, multipoint Bluetooth 5.3, and 45-hour battery endurance.',
    '["Adaptive Active Noise Cancellation", "45-Hour Battery + USB-C Fast Charge", "Lossless USB-C Audio Mode", "Memory Foam Ear Cushions"]'::jsonb
  ),
  (
    'PROD-103', 'SW-MON-003', 'VisionView 27" 4K IPS Monitor', 'Monitors & Displays',
    479.00, 529.00, 3, 5, 'Active', TRUE, FALSE, 4.7, 61,
    'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&w=800&q=80',
    'Factory-calibrated 27-inch UHD 4K monitor with 99% sRGB coverage, 65W USB-C single-cable power delivery, and height-adjustable stand.',
    '["3840 × 2160 UHD IPS Panel", "65W USB-C Power Delivery", "99% sRGB Color Accuracy", "Height, Tilt & Pivot Stand"]'::jsonb
  ),
  (
    'PROD-104', 'SW-PER-004', 'TactilePro 75% Mechanical Keyboard', 'Peripherals',
    139.00, 159.00, 24, 6, 'Active', TRUE, TRUE, 4.9, 196,
    'https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=800&q=80',
    'Hot-swappable gasket-mount 75% mechanical keyboard with CNC aluminum frame, PBT keycaps, and tri-mode wireless connectivity.',
    '["Hot-Swappable Tactile Switches", "CNC Aluminum Top Case", "2.4GHz / Bluetooth / USB-C", "Double-Shot PBT Keycaps"]'::jsonb
  ),
  (
    'PROD-105', 'SW-PER-005', 'AeroGlide Ergonomic Wireless Mouse', 'Peripherals',
    79.00, 89.00, 32, 8, 'Active', FALSE, TRUE, 4.6, 215,
    'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?auto=format&fit=crop&w=800&q=80',
    'Lightweight precision wireless mouse with MagSpeed electromagnetic scroll wheel, 8000 DPI optical sensor, and silent clicks.',
    '["8000 DPI Precision Sensor", "Multi-Device Pairing (3 Hosts)", "70-Day USB-C Rechargeable", "Quiet Tactile Micro-Switches"]'::jsonb
  ),
  (
    'PROD-106', 'SW-ACC-006', 'VoltCore 140W GaN USB-C Dock', 'Smart Accessories',
    119.00, 139.00, 2, 6, 'Active', FALSE, FALSE, 4.7, 74,
    'https://images.unsplash.com/photo-1583863788434-e58a36330cf0?auto=format&fit=crop&w=800&q=80',
    '11-in-1 desktop USB-C docking station powered by GaN technology with dual 4K HDMI outputs, 2.5GbE Ethernet, and 100W host charging.',
    '["Dual 4K@60Hz HDMI Display", "100W PD Upstream + 40W Ports", "2.5Gbps RJ45 Ethernet", "SD / microSD UHS-II Reader"]'::jsonb
  ),
  (
    'PROD-107', 'SW-LPT-007', 'ThinkStation Mini Cube PC', 'Laptops & Computing',
    899.00, 979.00, 1, 3, 'Active', FALSE, FALSE, 4.8, 39,
    'https://images.unsplash.com/photo-1593640408182-31c70c8268f5?auto=format&fit=crop&w=800&q=80',
    'Compact desktop compute node engineered for database labs, Docker clusters, and quiet office workflows with 32GB DDR5 memory.',
    '["32GB DDR5 / 1TB PCIe 4.0 SSD", "8-Core Low-TDP Processor", "Dual 2.5G LAN + Wi-Fi 6", "Whisper-Quiet Vapor Chamber"]'::jsonb
  ),
  (
    'PROD-108', 'SW-ACC-008', 'FlashVault 2TB Portable NVMe SSD', 'Smart Accessories',
    179.00, 209.00, 0, 5, 'Active', FALSE, TRUE, 4.9, 163,
    'https://images.unsplash.com/photo-1597872200969-2b65d56bd16b?auto=format&fit=crop&w=800&q=80',
    'Rugged IP65 aluminum external NVMe solid-state drive delivering up to 2,000 MB/s read/write speeds with hardware AES-256 encryption.',
    '["2TB Capacity / 2000 MB/s USB 3.2", "IP65 Water & Dust Resistant", "256-bit Hardware Encryption", "USB-C & USB-A Cables Included"]'::jsonb
  ),
  (
    'PROD-109', 'SW-AUD-009', 'ClearCast USB Condenser Mic', 'Audio & Headphones',
    109.00, 129.00, 11, 4, 'Active', FALSE, FALSE, 4.5, 52,
    'https://images.unsplash.com/photo-1590602847861-f357a9332bbc?auto=format&fit=crop&w=800&q=80',
    'Broadcast-grade cardioid USB-C condenser microphone with zero-latency headphone monitoring, tap-to-mute sensor, and built-in pop filter.',
    '["24-bit / 96kHz Studio Capture", "Cardioid Polar Pattern", "Onboard Gain & Mute LED", "Shock Mount Included"]'::jsonb
  ),
  (
    'PROD-110', 'SW-MON-010', 'UltraWide 34" Curved Productivity Monitor', 'Monitors & Displays',
    649.00, 719.00, 7, 3, 'Active', TRUE, FALSE, 4.8, 47,
    'https://images.unsplash.com/photo-1547119957-637f8679db1e?auto=format&fit=crop&w=800&q=80',
    '34-inch WQHD 1500R curved display built for multitasking across code editors, database consoles, and analytics dashboards.',
    '["3440 × 1440 WQHD 100Hz", "Picture-by-Picture Dual Input", "90W USB-C Hub Built-In", "Low Blue Light Certified"]'::jsonb
  ),
  (
    'PROD-111', 'SW-ACC-011', 'Lumina 4K AI Desk Webcam', 'Smart Accessories',
    129.00, 149.00, 14, 5, 'Active', FALSE, FALSE, 4.6, 68,
    'https://images.unsplash.com/photo-1587826080692-f439cd0b70da?auto=format&fit=crop&w=800&q=80',
    'Sony STARVIS 4K webcam with auto-framing, dual beamforming microphones, and magnetic privacy shutter for crisp remote meetings.',
    '["4K UHD 30fps / 1080p 60fps", "Low-Light HDR Sensor", "Dual Noise-Canceling Mics", "Magnetic Privacy Cover"]'::jsonb
  ),
  (
    'PROD-112', 'SW-PER-012', 'DeskMat Merino Wool Felt Pad', 'Peripherals',
    45.00, 55.00, 4, 6, 'Active', FALSE, FALSE, 4.7, 91,
    'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=800&q=80',
    'Extra-large acoustic desk pad crafted from dense merino wool felt with natural rubber anti-slip backing.',
    '["900 × 400 mm Full Desk Size", "3.5 mm Acoustic Cushioning", "Anti-Fray Stitched Edges", "Natural Rubber Base"]'::jsonb
  )
ON CONFLICT (id) DO NOTHING;
