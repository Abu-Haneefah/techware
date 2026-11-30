# Google sign-in setup for Techware

Techware uses Supabase Auth with the Google provider. The app code and callback route are in place; Google credentials and redirect allowlists must be configured in Google Cloud and the Supabase dashboard.

## 1. Create the Google OAuth client

1. In Google Cloud Console, create or select a project for Techware.
2. Open Google Auth Platform and configure the consent screen. Set the app name to **Techware**, add a support email and developer contact email, choose **External** for the audience, and add the `openid`, `email`, and `profile` scopes.
3. While the app is in Testing mode, add each Google account that needs to test sign-in. Publish the OAuth app before public launch.
4. Create an OAuth client ID with application type **Web application**.
5. Add authorized JavaScript origins:
   - `http://localhost:3000`
   - Your production site origin, such as `https://techware.ng`
6. Add the authorized redirect URI shown in the Supabase Google provider settings. It normally looks like `https://<project-ref>.supabase.co/auth/v1/callback`.
7. Save the client ID and client secret. Keep the secret in Supabase; do not put it in the Next.js app or repository.

## 2. Configure Google in Supabase

1. In the Supabase project, open **Authentication → Sign In / Providers → Google**.
2. Enable Google and paste the Google OAuth client ID and client secret.
3. Save the provider settings.
4. Open **Authentication → URL Configuration**. Set the Site URL to your production site. For local-only development, use `http://localhost:3000` until production is available.
5. Add these application redirect URLs:
   - `http://localhost:3000/auth/callback`
   - `https://<your-production-domain>/auth/callback`
6. If you use preview deployments, add only the preview callback patterns you need.

The Google Cloud redirect URI points to Supabase's `/auth/v1/callback`. Supabase's application redirect allowlist points back to Techware's `/auth/callback`. These are two different hops in the sign-in flow.

## 3. Configure local and production environment variables

Copy `.env.example` to `.env.local` and set the values from **Project Settings → API** in Supabase:

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<your-anon-key>
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

Set `NEXT_PUBLIC_SITE_URL` to the production origin in your hosting provider. Never commit `.env.local`, service-role keys, or the Google client secret.

## 4. Sign-in flow in the app

The account page starts Google OAuth and sends users through `/auth/callback`. The callback exchanges the short-lived code for a Supabase session, stores it in the SSR cookies, and returns users to `/account`. The database trigger creates a `public.profiles` row with the `customer` role the first time a user signs up. The user menu reads the saved profile and shows the account avatar.

## 5. Test checklist

- Start the app with `npm run dev` and visit `/account`.
- Choose **Continue with Google** and sign in with an authorized Google test account.
- Confirm you return to `/account`, remain signed in after a page refresh, and see your profile in the navbar.
- Log out and sign in again.
- Confirm a matching row exists in `public.profiles` with role `customer`.
- Repeat with the production domain after the Google and Supabase URL allowlists are updated.

## Troubleshooting

- **`redirect_uri_mismatch`:** the Google OAuth client's authorized redirect URI must exactly match the callback URL shown by Supabase.
- **App blocked or user not allowed:** add the account under Google Auth Platform test users or publish the OAuth app.
- **Redirect URL not allowed:** add the Techware `/auth/callback` URL under Supabase Authentication URL Configuration.
- **Returns to the account page signed out:** confirm the callback route is deployed and the Supabase redirect allowlist includes the exact site origin and callback path.
