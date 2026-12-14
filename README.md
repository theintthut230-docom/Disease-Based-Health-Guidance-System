# HealthGuide Myanmar — Frontend Demo

Responsive bilingual frontend for the Disease-Based Health Guidance and Healthcare Facility Mapping System.

## Open the app

Open `index.html` for the public user website, or `admin.html` for the separate administrator portal. You can also serve the project folder with a local static server such as VS Code Live Server. The frontend is separated into `index.html` (structure), `style.css` (styles), `app.js` (behavior and content), and `features.js` (account, admin, and facility extensions). Leaflet and OpenStreetMap tiles require an internet connection. The selected language and some editorial demo settings remain in browser `localStorage`; Supabase Auth stores account sessions.

## Included

- Myanmar (default) and English interface with language preference remembered across page navigation
- Home page, searchable and filterable list of exactly 20 distinct disease topics, and individual detail views
- User-provided finger-prick glucose check image shown on the diabetes detail page with a bilingual caption
- Age group selection, general guidance, condition-specific food suggestions and lifestyle information
- Leaflet / OpenStreetMap facility map with name, type, city and township filters
- Meiktila-only OpenStreetMap view with mapped Meiktila General, Thukha Htila, Thila Oo Eye, and Ale Ywa Station hospitals and Google Maps directions; locations and services are not officially verified. DPS Map's public Mandalay page lists Meiktila as a regional township but does not publish a separate Meiktila map.
- Supabase Auth sign-up/login; database-backed disease-view history, favorites, and feedback; Admin user activity history with row-level access policies; local demo disease/content editing and comments
- Responsive mobile and desktop layouts, Myanmar font stack, and visible medical disclaimers

## Design update

The refreshed interface uses a clearer search-first health library, topic filters, stronger reading hierarchy, and separate mobile-friendly user and administrator layouts. The visual direction takes usability cues from the NHS Conditions A to Z and healthdirect topic search and care-finder patterns.

## Backend notes

Supabase now stores accounts, disease-view history, favorites, and feedback. The database policies limit user data to its owner and allow the assigned administrator to review activity. The existing content editors and comments are still browser-local in this first integration. Previous local demo accounts are not imported; create new accounts through Supabase Auth. Health browsing history may reveal sensitive interests, so explain its collection and admin use to users.

## Supabase backend setup

The project URL and publishable key are configured in `supabase-config.js`. The database schema and setup guide are in `supabase/`; see `supabase/SETUP.md` to run the site, register the admin account, and assign its database role.
