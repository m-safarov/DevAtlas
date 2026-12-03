# DevAtlas Helpdesk Starter

This Next.js project displays two sample support tickets. The page and API read the same fixtures. You can run both locally as soon as you install the dependencies.

## Run locally

Use Node.js 22 or newer, with npm. Unzip the download, open a terminal in the folder containing `package.json`, and run these commands.

```sh
npm install
npm run dev
```

Open [the dashboard](http://localhost:3000) and [the ticket API](http://localhost:3000/api/tickets). `GET /api/tickets` returns `{ "tickets": [...] }` with the two sample tickets.

Run `npm run typecheck` to check TypeScript. To try a production build, stop the development server first and run `npm run build` followed by `npm start`.

## Prepare PostgreSQL for the course

Start PostgreSQL 15 or newer with `psql` on your PATH. Open `psql` as a local database administrator. Replace `postgres` with your administrator's role name if needed.

```sh
psql -h localhost -U postgres -d postgres
```

In the `psql` prompt, run the following lines. The `\password` command prompts for a new password twice.

```text
CREATE ROLE helpdesk_app LOGIN;
\password helpdesk_app
CREATE DATABASE devatlas_helpdesk OWNER helpdesk_app;
\q
```

Back in the starter folder, apply the schema and query the sample tickets using the new role. Enter its password when prompted.

```sh
psql -h localhost -U helpdesk_app -d devatlas_helpdesk -v ON_ERROR_STOP=1 -f sql/001-tickets.sql
psql -h localhost -U helpdesk_app -d devatlas_helpdesk -c "SELECT title, status FROM tickets ORDER BY created_at;"
```

The query should return the same two ticket titles shown on the dashboard. The ticket status is `open`, `in_progress`, or `closed`. Each sample has a different `owner_id` for the course's ownership exercises.

Set the connection string in `.env.local`. Replace `URL_ENCODED_PASSWORD` with the percent-encoded password for `helpdesk_app`, and keep this file out of Git.

```dotenv
DATABASE_URL=postgresql://helpdesk_app:URL_ENCODED_PASSWORD@localhost:5432/devatlas_helpdesk
```

## Follow the course

1. Inspect `lib/tickets.ts` and compare a fixture with the API response.
2. Use the server-only `DATABASE_URL` to connect the app to PostgreSQL and switch the dashboard and API to a shared database query.
3. Add ticket creation, status changes, authentication, and server-side ownership checks. When you reach authentication, use the same `DATABASE_URL` for `npx auth@latest migrate --config ./lib/auth.ts`.

The downloaded application starts in demo mode and reads fixtures even after you run the SQL script. Keep real support requests and customer data out of the demo.