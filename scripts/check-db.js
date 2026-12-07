import 'dotenv/config';
import { prisma } from '../src/app/core/utils/db';

const requiredTables = [
  'Users', 'Admins', 'Landlords', 'Tenants', 'Identity_Verifications',
  'OTP_Challenges', 'Properties', 'Property_Ownership', 'Units', 'Tenancies',
  'Rental_Agreements', 'Rent_Payments', 'Utility_Bills', 'Complaints',
  'Notices', 'Audit_Logs',
];

async function main() {
  const rows = await prisma.$queryRawUnsafe(
    "SELECT TABLE_NAME FROM information_schema.tables WHERE table_schema = DATABASE() AND table_type = 'BASE TABLE'"
  );
  const actual = new Set(rows.map((row) => row.TABLE_NAME));
  const missing = requiredTables.filter((name) => !actual.has(name));

  console.log(`Connected to MySQL. Found ${rows.length} base table(s) in the configured database.`);
  if (missing.length) {
    console.error(`Missing SRIMS table(s): ${missing.join(', ')}`);
    process.exitCode = 1;
  } else {
    console.log('All 16 core SRIMS tables are present.');
    if (actual.has('_prisma_migrations')) {
      console.log('Prisma migration metadata table is present.');
    } else {
      console.warn('The Prisma migration metadata table was not found. Check migration status.');
    }
  }
}

main()
  .catch((error) => {
    console.error('Database check failed:', error.message);
    process.exitCode = 1;
  })
  .finally(async () => prisma.$disconnect());
