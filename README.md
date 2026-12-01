# Summit Air — HVAC Field Service CRM (demo)

**Live demo: https://hvac-crm-red.vercel.app** · technician app: https://hvac-crm-red.vercel.app/tech

A portfolio demo of a CRM for heating & cooling contractors. Summit Air is a fictional company; all customers and numbers are generated sample data.

**Stack:** React 19 · TypeScript · Vite · Tailwind CSS v4 · Zustand · Recharts. Data lives in the browser (localStorage), so the demo needs no backend and every visitor gets their own sandbox. Use **Reset demo data** in the sidebar to start over.

## Run locally

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production build in dist/
```

## Deploy

It's a static site. Push to GitHub and import it on Vercel or Netlify (build command `npm run build`, output `dist`). `vercel.json` and `public/_redirects` handle client-side routes.

## Features

| Area | What it does |
| --- | --- |
| Dashboard | 30-day revenue, quote win rate, average job value, open pipeline, outstanding invoices, revenue by month, lead sources, "needs attention" list, today's jobs, activity feed |
| Pipeline | Kanban: New inquiry → Quote sent → Booked → Job done → Paid, with drag-and-drop and a "mark lost" drop zone |
| Customers | Search, residential/commercial filter, lifetime value, CSV export; detail page with timeline, equipment, access notes, photos, quotes, jobs and invoices |
| Quotes | Builder with price book, tax and a live branded preview; print/PDF; a customer link where the homeowner signs and accepts online |
| Schedule | Day view per technician, drag jobs from "Needs scheduling" onto the calendar, a week strip showing how full each day is |
| Technician app (`/tech`) | Mobile view: today's route, call/directions, approved work, before/after photos, notes, "Start job" texts the customer, "Complete" creates and emails the invoice |
| Invoices | Outstanding/overdue/collected totals, mark paid, CSV export |
| Automations | Quote expiry, appointment reminder, on-the-way text, review request, overdue invoice, seasonal tune-up recall (messages are simulated and logged to the timeline) |

## 2-minute demo script

1. **Dashboard:** "This is what the owner sees at 7 AM."
2. **Pipeline:** open a *New inquiry* card and click **Build quote**, adjust a line, then **Send to customer**.
3. Click **Customer view**, sign and accept as the homeowner. The deal moves to *Booked* on its own.
4. **Schedule:** drag the job from *Needs scheduling* onto a technician.
5. **Technician app:** open the job, **Start job**, add a photo, then **Complete & send invoice**.
6. **Invoices:** mark it paid. Open the customer to show the whole story on one timeline.

## Making it production-ready

Swap the Zustand/localStorage store (`src/lib/store.ts`) for a real backend (e.g. Supabase/Postgres with auth and row-level security), add real email/SMS providers (Resend/Twilio) for the automations, and Stripe for online invoice payment.
