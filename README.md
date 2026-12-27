# Work2Gather website

Public website, online booking, admin panel, visitor analytics and an auto-written blog for Work2Gather coworking, Bengaluru.

| Folder | What it is | Hosted on |
| --- | --- | --- |
| `frontend/` | Next.js website and admin panel (`/admin`) | Vercel |
| `backend/` | Express API: bookings, content, analytics, blog | Render |
| (database + photos) | Postgres and Storage | Supabase |

## Run it on your computer

No Supabase account is needed locally; the API uses a built-in database in `backend/.data/`.

```bash
cd backend && npm install && npm start      # http://localhost:4000
cd frontend && npm install && npm run dev   # http://localhost:3000
```

Admin: http://localhost:3000/admin. The local-only sign-in is printed by the API when it first starts.

Tests: `cd backend && npm test`

## Go live

### 1. Supabase
1. Create a project (region: Mumbai).
2. **Connect** > copy the **Session pooler** connection string (Render cannot use the direct one). Put your database password into it. This is `DATABASE_URL`.
3. **Project Settings > API**: copy the project URL (`SUPABASE_URL`) and the `service_role` key (`SUPABASE_SERVICE_ROLE_KEY`). Keep that key on the server only.

Tables, starting content and the photo bucket are created automatically on first start.

### 2. Render (backend)
**New > Blueprint**, choose this repository. Fill in:

| Variable | Value |
| --- | --- |
| `DATABASE_URL`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | from Supabase |
| `FRONTEND_URL` | your Vercel address, e.g. `https://work2gather.in` |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | your first admin sign-in (8+ characters) |
| `OPENAI_API_KEY` | for the auto blog |
| `CRON_SECRET`, `REVALIDATE_SECRET` | Render generates these; copy them where steps 3 and 4 need them |

### 3. Vercel (website)
Import the repository and set **Root Directory** to `frontend`. Add:

| Variable | Value |
| --- | --- |
| `NEXT_PUBLIC_API_URL` | your Render address, e.g. `https://w2g-api.onrender.com` |
| `NEXT_PUBLIC_SITE_URL` | the website address |
| `REVALIDATE_SECRET` | same as on Render |

Then set `FRONTEND_URL` on Render to the final website address (comma separate if there are several).

### 4. Daily blog
GitHub repository > **Settings > Secrets and variables > Actions**: add `API_URL` (Render address) and `CRON_SECRET`.
Frequency, tone and draft/publish are controlled in **Admin > Site settings > Auto blog**.

## Before launch checklist

- [ ] **Check every price** (Admin > Plans & rates). Only the ₹99 day pass is confirmed. The others are starting estimates; the ₹5,500 Gold dedicated desk and ₹499 day pass came from third-party listings.
- [ ] Confirm which centres are **W2G Gold** and which are **W2G Platinum** (Admin > Centres). MS Plaza is set to Platinum and Ambika Corner to Gold. Only these two centres are listed for now; ask the owner for the exact names and addresses.
- [ ] Set real **seat numbers** per centre (Admin > Seat capacity). Booking limits depend on them.
- [ ] Check **opening hours** and closed days (Admin > Site settings > Booking rules).
- [ ] Press **Admin > Uploads > Copy photos from old website** before the old site is switched off.
- [ ] Review the privacy policy, terms, testimonials and client logos.
- [ ] Point the domain at Vercel and submit `/sitemap.xml` in Google Search Console. Add the site to the Google Business Profile.

## Good to know

- Bookings are **pay at centre**. There is no online payment gateway and no automatic email/SMS; customers get a reference and a WhatsApp button, and new bookings appear on the admin dashboard.
- The free Render plan sleeps when idle, so the first booking check after a quiet spell can take up to a minute. A paid instance avoids this.
- Analytics are first-party and cookie-free. Visitors are anonymous until they book or enquire; no IP addresses are stored. City appears only when hosted on Vercel.
- `backend/seed/content.json` fills an empty database only. After that, edit everything in the admin panel.

## Photos and legal pages

- The centre photos in `frontend/public/photos/w2g` are W2G's own. The other files in `frontend/public/photos` are free-to-use Unsplash stock images (no attribution required) that the starting content no longer uses. Change any photo from Admin → Media and the content editors. The client logos still load from the old site until you run the photo import in Admin.
- Seven legal pages are seeded (Privacy, Terms, Cancellation & Refund, Cookie Policy, House Rules, Disclaimer, Grievance Redressal). They are sensible starting drafts, **not legal advice**. Have a lawyer review them and confirm the registered business name, address and Grievance Officer before launch. Edit them in Admin → Pages.
