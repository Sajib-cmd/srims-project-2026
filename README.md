# SRIMS — Smart Rental Information & Management System

SRIMS is a rental-management application for landlords, tenants, and administrators. It combines a Next.js web interface, API routes, and a MySQL-backed data model for rental properties and tenancies.

## Technology Stack

| Area | Technology |
| --- | --- |
| Runtime | Node.js 22 |
| Web application | Next.js 16 App Router, React 19, JavaScript |
| Backend services | Express 5, TypeScript |
| Database | MySQL 8 |
| ORM | Prisma 7 with the MariaDB driver adapter |
| Validation | Zod |
| Authentication | bcryptjs and jose; signed HTTP-only session cookies |
| API testing | Postman |
| Web deployment | Vercel |

The Prisma schema maps the application's models to the SRIMS table names. Database access uses Prisma Client, including parameterized raw queries for reporting and other multi-table queries.

## Quick Start

**Prerequisites:** Node.js 22, npm, and a reachable MySQL 8 database (or compatible MySQL service). Postman is optional and used for API testing.

Run these commands from the repository root in PowerShell.

### 1. Create the database

Create an empty database using MySQL Workbench or the MySQL command line:

```sql
CREATE DATABASE srims CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

The Prisma migration creates the application tables. Do not import `database/schema.sql` as well when using migrations.

### 2. Configure environment variables

Copy the example file and edit `.env`:

```powershell
Copy-Item .env.example .env
```

Set the connection string and a unique session secret:

```env
DATABASE_URL="mysql://root:YOUR_PASSWORD@127.0.0.1:3306/srims"
DB_CONNECTION_LIMIT=3
DB_SSL=false
SESSION_SECRET="replace-with-a-random-secret-at-least-32-characters"
```

For a local MySQL account without a password, use `mysql://root:@127.0.0.1:3306/srims`. URL-encode special characters in credentials. Keep `.env` and `.env.local` private; `.env.example` contains placeholders.

Generate a session secret with:

```powershell
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

### 3. Install dependencies and apply migrations

```powershell
npm install
npm run db:validate
npm run db:setup
```

Installing dependencies runs Prisma Client generation through `postinstall`. `db:setup` applies committed migrations to the configured database. For development schema changes, edit `prisma/schema.prisma`, then create and apply a migration:

```powershell
npm run db:migrate:dev -- --name describe_your_change
```

### 4. Create an administrator

Set the initial administrator details for the current PowerShell session, then run the seed script:

```powershell
$env:ADMIN_NAME="SRIMS Administrator"
$env:ADMIN_EMAIL="admin@example.com"
$env:ADMIN_PASSWORD="Use-A-Strong-Unique-Password"
npm run seed:admin
```

The password must contain at least 12 characters. Use your own credentials and do not commit them.

### 5. Start the application

```powershell
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Environment Variables

| Variable | Purpose | Example |
| --- | --- | --- |
| `DATABASE_URL` | MySQL connection URL used by Prisma | `mysql://root:password@127.0.0.1:3306/srims` |
| `DB_CONNECTION_LIMIT` | Maximum connections in the database pool | `3` |
| `DB_SSL` | Enable the adapter's SSL connection option when required by the database host | `false` |
| `SESSION_SECRET` | Secret used to sign session cookies; use a random value of at least 32 characters | generated secret |

The admin seed script also requires `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` in its process environment. Set these only when creating the first administrator.

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the Next.js development server |
| `npm run dev:backend` | Run the Express server in watch mode |
| `npm run build` | Generate Prisma Client, bundle the Express server, and build Next.js |
| `npm run build:frontend` | Build the Next.js application |
| `npm run build:backend` | Bundle the Express server into `dist/` |
| `npm run start` | Start the built Next.js application |
| `npm run server:start` | Start the bundled Express server from `dist/index.js` |
| `npm run lint` | Run ESLint |
| `npm run db:generate` | Generate Prisma Client |
| `npm run db:validate` | Validate the Prisma schema |
| `npm run db:check` | Check the configured database connection |
| `npm run db:migrate:dev -- --name <name>` | Create and apply a development migration |
| `npm run db:migrate:deploy` | Apply committed migrations to the target database |
| `npm run seed:admin` | Create the initial administrator account |

## Project Structure

```text
database/
└── schema.sql                 # Standalone SQL schema reference
docs/
├── TEST-PLAN.md               # Project test plan
└── diagrams/                  # ERD and workflow diagrams
frontend/
├── app/                       # Pages and Next.js API route handlers
├── components/                # Shared interface components
└── lib/                       # Frontend server helpers
generated/prisma/              # Generated Prisma Client; do not edit
postman/                       # API collection and local environment
prisma/
├── schema.prisma              # Prisma models and mappings
└── migrations/                # Database migrations
scripts/                       # Database checks and admin utilities
src/
├── app/core/                  # Shared Express middleware and utilities
├── modules/                   # Express feature routes and services
├── server/index.ts            # Express server entry point
└── types/                     # Shared TypeScript declarations
next.config.mjs                # Next.js configuration
prisma.config.js               # Prisma CLI configuration
tsup.config.ts                 # Express bundle configuration
```

Prisma generates the client under `generated/prisma/` from `prisma/schema.prisma`. That directory is build output: regenerate it with `npm run db:generate` instead of editing its files.

## Database

The Prisma schema and initial migration describe these 16 application tables:

`Users`, `Admins`, `Landlords`, `Tenants`, `Identity_Verifications`, `OTP_Challenges`, `Properties`, `Property_Ownership`, `Units`, `Tenancies`, `Rental_Agreements`, `Rent_Payments`, `Utility_Bills`, `Complaints`, `Notices`, and `Audit_Logs`.

Key database files:

- `prisma/schema.prisma` — model and field mappings.
- `prisma/migrations/20261123190000_init/migration.sql` — initial MySQL migration.
- `prisma.config.js` — schema, migration, and datasource configuration.
- `database/schema.sql` — standalone schema reference for manual inspection or import.

The tenancy workflow preserves completed tenancy records. When creating a tenancy, the application checks for overlapping pending or active occupancy before assigning a unit.

## Application Features

| Role | Main capabilities |
| --- | --- |
| Tenant | Browse verified properties and available units; manage profile; view tenancy, agreement, payment, utility, and notice records; submit identity verification requests and tenancy complaints |
| Landlord | Register properties and units; create tenant tenancies; record rent and utility bills; view complaints for managed properties |
| Administrator | Manage accounts; review identity and property verification; manage complaints and notices; view area summaries and audit logs |

Public registration is limited to landlord and tenant accounts. Administrator creation is handled separately by the seed script.

## Authentication and API Testing

Sessions use a signed, HTTP-only `srims_session` cookie. The API does not use a Bearer token. Keep Postman's cookie jar enabled so the session cookie is retained between requests.

Import `postman/SRIMS.postman_collection.json` and `postman/SRIMS.postman_environment.json`, then select **SRIMS Local Environment**. The recommended, role-aware request order is in [postman/README.md](postman/README.md). Update the environment's admin credentials after creating an administrator.

OTP is available for local development: the code is printed in the Node.js server terminal and expires after five minutes. SMS delivery is not configured; production OTP requests remain disabled until an SMS provider is integrated.

## Deployment

Vercel hosts the Next.js application; the MySQL database must be hosted separately and reachable from the deployment. Do not use `localhost` in the production `DATABASE_URL`.

1. Import the repository into Vercel and use the repository root as the project root.
2. Select Node.js 22 if the runtime version is requested.
3. Configure `DATABASE_URL`, `SESSION_SECRET`, `DB_CONNECTION_LIMIT`, and `DB_SSL` in the Vercel environment settings. Use a newly generated session secret and database-host-specific connection settings.
4. Build with `npm run build`. The build script generates Prisma Client and builds both the Express bundle and Next.js application.
5. From a trusted terminal configured with the production database URL, apply migrations:

   ```powershell
   npm run db:migrate:deploy
   ```

6. Create the initial administrator using the production environment, then test the deployed application and API with Postman.

Do not run development migrations against production. Confirm that the database provider's network access, TLS configuration, and connection limits are compatible with the deployment.

## Integration Notes

- Identity verification records support an administrator review workflow; there is no connection to a government identity-verification service.
- Rental agreements are stored as database records. File upload and digital signature integrations are not configured.
- The application records rent payments but does not transfer money online.
- Run the database migration and the Postman workflows against the configured environment before relying on a deployment or using it for a demonstration.
