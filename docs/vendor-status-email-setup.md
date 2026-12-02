# Vendor status email setup

Vendor and product approval, rejection, and suspension updates are sent through the Brevo transactional email API from the super-admin session. The API key stays on the server and is never sent to the browser.

Add these server environment variables to the local environment and Vercel:

- `BREVO_API_KEY`: create a Brevo API key with permission to send transactional email.
- `BREVO_SENDER_EMAIL`: an email address verified as a sender in Brevo.
- `BREVO_SENDER_NAME`: optional; defaults to `Techware`.
- `NEXT_PUBLIC_SITE_URL`: the production marketplace URL used in the dashboard link.

After setting the variables, restart the local app or redeploy Vercel. Approval, rejection, and suspension continue to update if Brevo is unavailable; the super admin receives a toast explaining that the email could not be sent.

The in-app notification bell and inbox use the `20261202000003_notifications.sql` migration. Apply that migration after the vendor workflow migrations to enable notifications for vendor application updates, product reviews, and review replies.
