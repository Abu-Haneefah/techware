# Super Admin Access

The private dashboard is at `/super-admin`; the sign-in page is `/super-admin/login`.
It uses Supabase Auth email/password and verifies the account's `profiles.role`
and `is_active` values. Supabase RLS remains the database authorization
boundary for dashboard reads and admin actions.

## Set up the first admin

1. Create the admin's Auth user through your normal Supabase Auth process. The
   existing new-user trigger creates a customer profile for that account.
2. Open `supabase/bootstrap_super_admin.sql`, replace the placeholder email, and
   run it in the Supabase SQL editor as the project database owner. It changes
   only the matching profile's role and active flag.
3. Sign in at `/super-admin/login` with that account's email and password.

The bootstrap SQL temporarily disables only the role-change trigger inside the
owner-run transaction. Normal users cannot change their own role through the app.

## Dashboard data

The dashboard reads profiles, vendors, products, orders and order items directly
from Supabase under the signed-in admin session. Apply
`supabase/migrations/20261129000001_admin_dashboard_whatsapp.sql` to add the
admin write policies and public vendor WhatsApp contact used by checkout.

Vendor quality is shown as a review-weighted mean of the vendor's product
average ratings. Return rate is returned units divided by sold plus returned
units; other order states are excluded.

WhatsApp orders start with `payment_status = pending`. After the vendor confirms
payment, an admin can mark the order as paid in the Orders section.

## Product creation and media

The super admin can add Techware-owned catalog items at `/super-admin/products/new`.
New products use `vendor_id = NULL`; drafts stay hidden and publishing sets the
existing product status to `approved`. Prices are entered in naira and stored as
integer kobo. Product images are stored in the public `product-images` bucket,
and optional MP4/WebM videos are stored in `product-videos`.

Before using product media uploads on an existing Supabase project, run
`supabase/migrations/20261130000002_admin_product_media.sql` as the project
database owner. It adds the product video columns, creates the video bucket,
and grants super-admin-only upload/delete access for product media. Images are
limited in the form to 5 MB each; videos are limited to 50 MB.

To allow a free-text condition such as "Like new", also run
`supabase/migrations/20261130000003_product_custom_condition.sql`. It adds the
`custom` condition and saves the label separately so the marketplace displays
the wording entered by the admin.
