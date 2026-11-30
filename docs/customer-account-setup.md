# Customer account setup

## Google-only sign-in

The customer account page uses Google OAuth only. Email and password sign-up and sign-in have been removed from `/account`. The separate super-admin sign-in route remains email and password protected.

The Supabase browser client uses its default persistent session storage and automatically refreshes active sessions. Sessions persist across reloads and, by default, remain active until the user signs out or another Supabase security rule ends the session. This covers the expected “stay signed in for at least a few days” behavior.

If you want sessions to expire after exactly three days of inactivity, Supabase provides an **Inactivity timeout** under **Authentication → Sessions** on Pro plans and above. It applies project-wide, including super-admin sessions, and is checked when a session refreshes.

## Cloudinary profile photo upload

Create an **unsigned upload preset** in Cloudinary. Configure it to accept only image formats (JPG, PNG, WebP) and use the `techware/profiles` folder. Add these values to `.env.local` and the production hosting environment:

```dotenv
NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME=your-cloud-name
NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET=your-unsigned-preset
```

The browser uploads directly to Cloudinary. No Cloudinary API secret belongs in the browser or repository. The editor limits images to 5 MB and validates the profile name with Zod and React Hook Form.

## Profile gender field

Run `supabase/migrations/20261130000001_profile_gender.sql` in the Supabase SQL Editor as the project database owner. The existing `profiles.phone` and `addresses` table already hold phone and default delivery address data; this migration adds the optional `profiles.gender` field.
