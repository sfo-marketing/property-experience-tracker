# Experience Tracker

A map-based tool for Colliers teams to show their property transaction experience,
both as print-ready maps and as private web maps for prospective clients.

## What it does

- **Collects transactions.** Upload sales and leases from CSV or XLSX files, review matches
  against existing records, and edit them in place.
- **Maps experience at a glance.** One marker per address, colored by the number of
  transactions there (1, 2, 3 or 4+).
- **Builds print maps.** Frame an area at Letter or Tabloid size, number the properties in it,
  add a Colliers page template (title, subtitle, legend and logo), and export a PDF whose text
  and markers can be edited in Acrobat or Illustrator.
- **Shares client maps.** Give each prospect a dedicated link, with an optional PIN, showing
  the team's listings around the prospect's own property.

## Who uses it

- **Admin** users sign in to manage data, style the maps, export PDFs and create client links.
- **Clients** open their own link to a read-only map. No account is needed.

## Built with

Next.js, React and TypeScript, Mapbox GL JS, Neon Postgres and pdf-lib, hosted on Netlify.
Each team runs its own site and database, so data stays separate between teams.
