# FareGrid

[Open the dispatch board](https://faregrid-atharv.vercel.app) · React / TypeScript / Node.js

Plan a day for three vehicles across six cities in Maharashtra. Add the suggested trip, then submit it again to see a conflict. Remove it from the manifest or download the current plan as CSV.

## Design

The browser stores one plan locally. POST /api/dispatch accepts a JSON object with a trips array and recalculates the entire schedule. The server sorts by pickup, keeps the next available minute for each vehicle and rejects overlaps before returning a new plan. The UI commits successful responses only. Sorting costs O(n log n), bounded to 100 trips.

    {"trips":[{"from":"Mumbai","to":"Thane","vehicle":0,"pax":2,"start":"08:00"}]}

Expected fare ₹636, distance 24 km, available at 08:50. Fares use a ₹300 base plus a vehicle rate. Travel estimates use 48 km/h and a 20-minute buffer. All times use the same local day. No real bookings, traffic, deadhead travel or tolls. Independent browser plans cannot coordinate a shared fleet. For multi-user dispatch, enforce time-range exclusion in a transactional database.

## Run

Use Node 24. Run npm ci, npm run check, npm test and npm run build in this folder. Run npx vercel dev to serve the frontend and function together. For Vercel deployment select this directory as root, Other as framework, npm run build and public as output. No API keys required.
