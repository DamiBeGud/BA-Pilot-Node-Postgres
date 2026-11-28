# Intake slips

Source-only DeployFlow pilot for Node, native PostgreSQL migration and an authenticated business route. This program is outside the 20 main-study cases.

Use Node 22–25. Run `npm ci` and `npm test`. Assign an empty PostgreSQL database through `DATABASE_URL` and a runtime bearer token through `API_TOKEN`. Run `npm run migrate` and then `npm start`. The migration records its applied version and checksum in the assigned database and supports a no-op replay.

The app binds to all interfaces at port 3216, with an optional `PORT` override. `GET /health/live` checks the process and `GET /health/ready` checks the migrated table. Send bearer authentication for `POST /slips` with a reference and count, and for `GET /slips/{reference}`. References are unique and counts must be between 1 and 99.
