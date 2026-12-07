AUPP Liger Sports Uniform Store

FILES
- index.html
- css/style.css
- js/config.js
- js/store.js
- supabase-orders.sql

SETUP
1. Keep this folder structure when uploading the files.
2. In js/config.js, replace:
   - SUPABASE_URL with your Supabase Project URL
   - SUPABASE_ANON_KEY with your Supabase anon/publishable key
   - PAYMENT_LINK with your actual payment URL
   Never put a service_role key in frontend code.
3. In Supabase SQL Editor, run supabase-orders.sql.
4. Confirm your existing public.products table has:
   id, name, description, price, sizes, stock, image_url, active, created_at
   - sizes should be an array, e.g. ["S", "M", "L", "XL"]
   - image_url should be a publicly accessible image URL
   - active should be true for products you want displayed
5. Make sure Row Level Security on products allows public SELECT for active products.
6. Test with a small order before publishing.

IMPORTANT
- This version stores cart items in the student's browser until checkout.
- It saves the order to Supabase as pending, then redirects to the payment URL.
- A generic payment link does not automatically verify payment or update payment_status.
- The basic public insert policy is suitable only for an initial prototype. Before real sales,
  use a Supabase Edge Function to calculate totals from the database and validate stock.
- This app uses a single payment URL for all customers. The selected payment method is not
  separately routed in this starter version.
