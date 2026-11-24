# SRIMS Test Plan

The following test cases are prepared for execution after importing the schema and configuring `.env.local`. Results must be recorded during an actual test run; do not mark them as passed solely because the source code exists.

| ID | Module | Test scenario | Expected result |
|---|---|---|---|
| TC-01 | Registration | Register a Landlord with valid details | User and Landlords rows are created; session starts |
| TC-02 | Registration | Register a Tenant with valid details | User and Tenants rows are created; session starts |
| TC-03 | Registration | Attempt a duplicate email | Registration is rejected with a conflict message |
| TC-04 | Authentication | Sign in with correct credentials | Session cookie is issued and dashboard opens |
| TC-05 | Authentication | Sign in with wrong password | Request is rejected; no session is issued |
| TC-06 | Authorization | Tenant requests Admin-only user list | API returns HTTP 403 |
| TC-07 | Property | Landlord registers property | Properties and Property_Ownership rows are created |
| TC-08 | Property | Non-owner attempts to add a unit to another landlord's property | Request is rejected |
| TC-09 | Unit | Landlord adds a unit to owned property | Units row is created |
| TC-10 | Tenancy | Landlord creates tenancy for a registered tenant | Tenancies and Rental_Agreements rows are created; unit becomes occupied |
| TC-11 | Tenancy | Create overlapping pending/active tenancy for same unit | Request is rejected; no duplicate tenancy is created |
| TC-12 | Tenancy history | Complete a tenancy | Tenancy remains in history; unit becomes available if no other active tenancy exists |
| TC-13 | Payment | Landlord records rent for a tenancy they manage | Rent_Payments row is created |
| TC-14 | Payment | Record the same tenancy/month twice | Duplicate monthly payment is rejected by unique key |
| TC-15 | Utility | Landlord records an electricity/gas/water bill | Utility_Bills row is created |
| TC-16 | Complaint | Tenant submits complaint against own active tenancy | Complaint is created and visible to Tenant/Admin/related Landlord |
| TC-17 | Complaint | Admin updates complaint to Resolved | Status and resolution timestamp are updated |
| TC-18 | Verification | Tenant submits masked NID reference | Identity_Verifications row is created in Pending status |
| TC-19 | Verification | Admin approves identity request | Status, reviewer, and reviewed timestamp are saved |
| TC-20 | Notice | Admin publishes a Tenant-only notice | Notice is visible to Tenants but not Landlords |
| TC-21 | Profile | Tenant updates present address | Tenants profile row is updated |
| TC-22 | Audit | User registers, logs in, and performs a management action | Corresponding activity records exist in Audit_Logs |
| TC-23 | Reporting | Admin opens area-wise report | Property, unit, and active tenancy totals are grouped by city and area |
| TC-24 | Phone OTP | In development, request OTP for a saved phone number | Challenge hash is stored and the code appears in the server terminal only |
| TC-25 | Phone OTP | Submit the correct unexpired development OTP | Challenge becomes Verified and profile status reflects the latest verified challenge |
| TC-26 | Phone OTP | Submit an incorrect or expired OTP | Verification is rejected and the challenge becomes Failed or Expired |

## Evidence to collect during testing

- Screenshots of successful registration and login for each role.
- MySQL Workbench screenshots of all 16 tables and selected sample rows.
- Screenshots of property approval, unit creation, tenancy creation, payment, utility bill, complaint review, notice publication, and audit logs.
- SQL outputs showing the before/after state for the overlapping-tenancy test.

## Result recording template

| Test ID | Actual result | Pass / Fail | Evidence file |
|---|---|---|---|
| TC-01 | To be filled during execution | Pending | — |
