# Connect the website to Supabase

1. In Supabase, open **Project Settings > API** and copy the project URL and the public anon/publishable key. Put them in `supabase-config.js`. Do not use a `service_role` or secret key in this browser app.
2. Open **SQL Editor**, paste in `supabase-schema.sql`, and run it. This creates the contact message table and its insert-only RLS policy. Contact submissions can be added by visitors; the browser client has no permission to read messages.
3. Serve the site over HTTP (for example, GitHub Pages or a local development server). In **Authentication > URL Configuration**, set the site URL and allow the deployed `signup.html` URL as a redirect URL so confirmation emails return to the account page.
4. Open `signup.html` to create an account or log in. New account details are saved as Supabase Auth user metadata. Email/password accounts are managed in Supabase Authentication.

The account flow and contact form both use the Supabase project configured in `supabase-config.js`. If a form says to connect Supabase, the URL or public key is missing or still a placeholder.
