# SRIMS Postman API Testing

Import both JSON files into Postman:

- `SRIMS.postman_collection.json`
- `SRIMS.postman_environment.json`

Select **SRIMS Local Environment** and keep the Postman cookie jar enabled. The API uses an HTTP-only `srims_session` cookie, not a Bearer token. Postman stores the cookie after registration/login and sends it to later requests for the same host.

## Recommended test order

1. Start the SRIMS app at `http://localhost:3000`.
2. Run **01 - Authentication and session**. Register the demo Landlord and Tenant; login as Landlord for the next folder.
3. Create the first Admin from PowerShell using `npm run seed:admin`, then set the correct `adminEmail` and `adminPassword` in the environment.
4. Run **03 - Landlord workflow** up to property creation. Login as Admin and approve the property with the property review request, then login as Landlord again to add a Unit and create a Tenancy.
5. Run **04 - Tenant workflow** after the Tenancy is created. Switch between Tenant and Admin logins for the relevant actions.
6. Run **05 - Admin workflow** to review verification/complaint records and publish notices.
7. Use the list requests in **02 - Read resources** with the correct role session.

The collection includes demo-only values. Change emails, phone numbers, and passwords before testing if these values already exist in your local database.

## OTP note

The local development OTP endpoint writes the six-digit code to the Node.js terminal. Copy the code into the `otpCode` environment variable before running **Verify OTP**. OTP SMS delivery is not configured. In production, OTP requests intentionally return HTTP 503 until an approved SMS provider is connected.

## API base URL

Change the `baseUrl` environment variable after Vercel deployment, for example `https://your-project.vercel.app`. The collection can then be used against the deployed API.

## Authentication and test coverage

The collection exercises registration, login/logout, session inspection, profile operations, properties, units, tenancies, agreements, payments, utility bills, complaints, identity verification, notices, user controls, area-wise reporting, audit logs, and development OTP endpoints. Requests requiring another role must be preceded by a login request for that role. Postman does not automatically switch roles for you.
