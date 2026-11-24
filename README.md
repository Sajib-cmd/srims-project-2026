# SRIMS — Smart Rental Information & Management System

A full-stack academic DBMS project for centralized rental information management in urban areas of Bangladesh.

## Technology stack

- **MySQL 8** — relational database containing the 16 core SRIMS tables.
- **Prisma ORM 7** — schema definition, generated Prisma Client, model-based CRUD, and database migrations.
- **Prisma MySQL/MariaDB driver adapter** — MySQL connectivity through `@prisma/adapter-mariadb`.
- **Node.js 22** — server-side JavaScript runtime.
- **Next.js 16 App Router + JavaScript/React** — web application and server-side Route Handler APIs.
- **Vercel** — hosting and deployment for the Next.js application.
- **Postman** — API request testing; the collection and local environment are provided under `postman/`.
- **bcryptjs + jose** — password hashing and signed HTTP-only session cookies.

Prisma 7 configures the database URL in `prisma.config.js` and uses a driver adapter for MySQL/MariaDB. The Prisma schema maps to the existing 16 table names. Common authentication and audit operations use Prisma model delegates. Existing complex join/report queries use Prisma Client's parameterized raw-query APIs to preserve the role-scoped SQL logic.

## Implemented modules

### Public and account features
- Project landing page.
- Landlord and tenant self-registration.
- Login and logout with a signed, HTTP-only, SameSite session cookie.
- Admin account creation through a separate seed script; public registration cannot create an admin.
- Role-based workspace and access checks.
- Tenant and landlord profile management.

### Central administration
- User account listing and activation/deactivation.
- Identity verification review.
- Property verification review.
- Complaint status management.
- Notice publication for all users, landlords, or tenants.
- Area-wise property, unit, and active tenancy summary.
- Audit-log monitoring.

### Landlord
- Property registration and ownership record creation.
- Property unit management.
- Tenant tenancy creation by the tenant's registered email.
- Automatic rental-agreement database record on tenancy creation.
- Monthly rent payment recording and status updates.
- Utility bill recording and status updates.
- Viewing complaints associated with managed properties.

### Tenant
- Profile management.
- Viewing verified property and available units.
- Viewing current and previous tenancy records.
- Viewing rental agreement, rent payment, utility bill, and notice records.
- Identity verification request submission.
- Complaint submission for an active tenancy.

## Database structure

The Prisma schema and SQL migration define exactly the 16 core tables from the SRIMS proposal:

1. `Users`
2. `Admins`
3. `Landlords`
4. `Tenants`
5. `Identity_Verifications`
6. `OTP_Challenges`
7. `Properties`
8. `Property_Ownership`
9. `Units`
10. `Tenancies`
11. `Rental_Agreements`
12. `Rent_Payments`
13. `Utility_Bills`
14. `Complaints`
15. `Notices`
16. `Audit_Logs`

The system preserves prior tenancy records when a tenancy is completed. The tenancy creation API locks the selected unit in a transaction and checks for an overlapping pending/active tenancy before creating a new occupancy record.

Prisma files:
- `prisma/schema.prisma` — model/field mapping for all 16 tables.
- `prisma/migrations/20261123190000_init/migration.sql` — initial MySQL migration.
- `prisma.config.js` — Prisma CLI configuration.
- `database/schema.sql` — standalone SQL schema reference for manual inspection/import.

## Run locally (Windows)

### 1. Install prerequisites

- Node.js 22 LTS
- MySQL Server 8.x (or a compatible MySQL service)
- MySQL Workbench (optional, for database administration)
- Postman (for API testing)

### 2. Create an empty MySQL database

Start MySQL and run this once in MySQL Workbench or the MySQL command line:

```sql
CREATE DATABASE srims CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

Do not import `database/schema.sql` when you plan to run the Prisma migration below. The migration creates the 16 application tables.

### 3. Configure the local environment

Copy `.env.example` to `.env` in the project root. On Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Edit `.env` and set the database URL and session secret:

```env
DATABASE_URL="mysql://root:YOUR_PASSWORD@127.0.0.1:3306/srims"
DB_CONNECTION_LIMIT=3
DB_SSL=false
SESSION_SECRET="replace-with-a-random-secret-at-least-32-characters"
```

For a MySQL account with no password, use `mysql://root:@127.0.0.1:3306/srims`. URL-encode special characters in the username or password (for example, `@` becomes `%40`). Never commit `.env` or `.env.local`. The `.env.example` file is safe to commit because it contains placeholders only.

Generate a local session secret with:

```powershell
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

### 4. Install packages, validate, and apply the Prisma migration

Run from the `srims` project folder:

```powershell
npm install
npm run db:validate
npm run db:setup
```

`npm install` runs Prisma Client generation through the `postinstall` script. `npm run db:setup` applies the committed initial Prisma migration and checks the database tables.

For future schema changes during development, update `prisma/schema.prisma` and run:

```powershell
npm run db:migrate:dev -- --name describe_your_change
```

Commit the generated migration folder together with the updated Prisma schema. Deployment uses `npm run db:migrate:deploy`.

### 5. Start the website

```powershell
npm run dev
```

Open `http://localhost:3000`.

### 6. Create the first administrator

In PowerShell, set admin details for the current terminal session and run the seed script:

```powershell
$env:ADMIN_NAME="SRIMS Administrator"
$env:ADMIN_EMAIL="admin@example.com"
$env:ADMIN_PASSWORD="Use-A-Strong-Unique-Password"
npm run seed:admin
```

Do not use example credentials for a public deployment. The admin password must be at least 12 characters. Sign in through `/login`.

## Deploy to Vercel

Vercel hosts the Next.js app. The MySQL database must be hosted separately and be reachable from Vercel over the network; do not use `localhost` in the production `DATABASE_URL`. Choose a MySQL host that supports external connections, TLS if required, and an appropriate connection limit.

1. Push the complete project folder to a GitHub repository. Do not include `.env`, `.env.local`, `node_modules`, or generated secrets.
2. Sign in to Vercel and choose **Add New → Project**; import the GitHub repository.
3. Set the project root directory to `srims` if the repository contains the parent directory, or leave it as `.` if the SRIMS files are at repository root.
4. Select Node.js 22 in Project Settings if Vercel asks for the Node.js version.
5. In **Project → Settings → Environment Variables**, add:
   - `DATABASE_URL` — connection string for the hosted MySQL database.
   - `SESSION_SECRET` — a new random string of at least 32 characters.
   - `DB_CONNECTION_LIMIT` — start with `2` or `3`, subject to the database provider's connection limits.
   - `DB_SSL` — set to `true` only when the database provider requires TLS and its certificate setup is compatible with the adapter; otherwise set `false`.
6. Deploy. The `postinstall` and build scripts generate Prisma Client; the app is built with `npm run build`.
7. Apply the production database migration from a trusted terminal with the production `DATABASE_URL` configured:

```powershell
npm run db:migrate:deploy
```

Do not run development migration commands against production. After the migration succeeds, create the first admin using the production environment and `npm run seed:admin`, then test the deployed domain.

8. Re-deploy after changing environment variables. Add the Vercel deployment URL to Postman's `baseUrl` environment variable.

The Vercel deployment is not complete until the external MySQL host, environment variables, migration, admin account, and live API tests have all been verified. If the database host requires IP allowlisting, confirm that its network-access policy is compatible with your Vercel plan and outbound networking configuration before choosing it.

## API testing with Postman

Import these files from `postman/` into Postman:

- `SRIMS.postman_collection.json`
- `SRIMS.postman_environment.json`

Select **SRIMS Local Environment** and keep Postman's cookie jar enabled. SRIMS authentication uses an HTTP-only `srims_session` cookie; it does not use a Bearer token. The collection includes authentication, profile, property, unit, tenancy, agreement, payment, utility-bill, complaint, notice, verification, area-report, audit-log, user-management, and OTP requests.

Recommended test order, role by role, is documented in `postman/README.md`. Update the environment's `adminEmail` and `adminPassword` after creating an administrator. The collection stores returned record IDs in environment variables for later requests.

## Suggested demonstration sequence

1. Create a Landlord account and a Tenant account from `/register`.
2. Sign in as Landlord and register a property.
3. Sign in as Admin and approve the property in **Properties**.
4. Sign in as Landlord, add one or more units, then create a tenancy using the Tenant's registered email and the unit ID.
5. Open **Agreements** to inspect the agreement record created for the tenancy.
6. Record monthly rent and utility bills as Landlord.
7. Sign in as Tenant to view tenancy, agreement, rent, and utility records; submit a complaint.
8. Sign in as Admin to review the complaint and identity requests, publish notices, view area-wise reports, and inspect audit logs.

## Important deployment and integration notes

- Phone OTP challenge recording and verification are implemented for local development: the generated code is printed only in the Node.js server terminal and expires after five minutes. **No SMS is sent.** Production OTP requests are disabled until an approved SMS provider and credentials are integrated.
- NID verification is represented as a request/reference and an administrator review status. This project does not connect to a government NID verification API. Do not store raw NID scans or full NID numbers in a public field; use a controlled document-storage integration and appropriate consent/security controls if needed.
- Rental agreement metadata is stored in MySQL. File upload / digital signature integration is not configured.
- The system does not process online money transfers. Landlords record payment method, reference, date, and status.
- A deployed Vercel app requires a reachable external MySQL service. Keep the database region reasonably close to the Vercel function region and keep the connection pool small for serverless execution.
- A Vercel deployment does not itself prove that the database/API workflow works. Run the Postman collection against local and production URLs and record actual results before the academic demonstration.

## Current validation status

The Prisma schema, migration, package configuration, Prisma Client integration, and Postman collection are prepared. This workspace has no reachable MySQL database and cannot access the npm registry, so Prisma Client generation, migration execution, application build, and live Postman requests have **not** been run here. Run the commands above on your Windows computer with network access and MySQL configured. Treat the app as unverified until those checks pass.
