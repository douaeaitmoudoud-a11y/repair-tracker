# Campus repair tracker

A student prototype for reporting broken things on campus and following their status. Not an official AUI service.

**Live demo:** https://repair-tracker-eight.vercel.app

## Features
- Report a problem with its location
- See all reports, newest first
- Staff can mark a report new, in progress or fixed (passcode checked on the server)
- "Me too" count showing how many people are affected
- Filter reports by status
- Room links and QR codes that open the app with the location filled in
## Built with
Next.js, React, TypeScript, Tailwind CSS, Neon (Postgres), Vercel

## Run it locally
1. `npm install`
2. Create a `reports` table with columns `id`, `location`, `problem` and `status` (default `new`)
3. Add `DATABASE_URL` and `ADMIN_PASSCODE` to `.env.local`
4. `npm run dev`

## A problem I solved
The correct passcode was rejected. Two stray characters in `.env.local` had changed the variable's name. I found them by searching the file for that line.

## Known limits and next steps
- Anyone can post, so it needs AUI login and spam protection
- Staff share one passcode, so it needs individual accounts
- A "me too" button to show how many people are affected