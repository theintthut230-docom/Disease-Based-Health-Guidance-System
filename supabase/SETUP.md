# Supabase setup

The website is configured for the Supabase project URL and publishable key in `supabase-config.js`. If you already ran the entire `schema.sql` file in SQL Editor, skip that step. If only a few lines were run, run the complete file now; `Success. No rows returned.` is expected for table and policy creation.

## Start the site

The website is configured with the Project URL and publishable key you supplied in `supabase-config.js`. The publishable key is for browser use with RLS enabled.


1. Open the extracted project folder in VS Code and run it with Live Server (avoid opening the HTML directly as `file://`).
2. In Supabase, open **Authentication → URL Configuration**. Set **Site URL** to the local site origin shown in the browser, and add that origin plus `/**` under allowed redirect URLs. Change these to your hosted website URL when you deploy.
3. Register a first account through the user site and confirm the email if Supabase asks.
4. In Supabase **SQL Editor**, run the role assignment below with the email used for the administrator account:

```sql
update public.profiles p set role = 'admin'
from auth.users u
where p.id = u.id and lower(u.email) = lower('YOUR-ADMIN-EMAIL');
```

5. Open `admin.html` and sign in with that Supabase Auth account.

## Data and access

- Supabase Auth handles sign-up and sign-in.
- Disease views, favorites, and feedback are stored in Postgres. The user site loads those records for the signed-in user.
- Admin Dashboard → **User activity history** displays recent activity for all users. Feedback is also loaded from the database in the feedback section.
- Row Level Security limits users to their own personal records. Admin visibility is granted by the `profiles.role = 'admin'` database role. Do not assign that role from browser code.
- The publishable key in `supabase-config.js` is intended for browser use with RLS. Never add a Supabase Secret key or `service_role` key to the website.

## Still local to this browser

The existing disease/category/guidance editing tools and comments remain in browser storage in this first integration. Accounts created in the earlier local demo do not automatically transfer; users need to register in Supabase Auth.
