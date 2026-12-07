import 'dotenv/config';
import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import { PrismaClient } from '@/generated/prisma/client';

const globalForPrisma = globalThis;

function getAdapterConfig() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('DATABASE_URL is missing. Add the MySQL connection URL to .env or your deployment environment variables.');
  }

  let parsed;
  try {
    parsed = new URL(connectionString);
  } catch {
    throw new Error('DATABASE_URL must be a valid mysql:// connection URL.');
  }

  if (parsed.protocol !== 'mysql:') {
    throw new Error('DATABASE_URL must use the mysql:// protocol.');
  }

  const database = decodeURIComponent(parsed.pathname.replace(/^\//, ''));
  if (!parsed.hostname || !database) {
    throw new Error('DATABASE_URL must include a MySQL host and database name.');
  }

  return {
    host: parsed.hostname,
    port: Number(parsed.port || 3306),
    user: decodeURIComponent(parsed.username),
    password: decodeURIComponent(parsed.password),
    database,
    connectionLimit: Number(process.env.DB_CONNECTION_LIMIT || 3),
    connectTimeout: 10_000,
    acquireTimeout: 10_000,
    idleTimeout: 60,
    ...(process.env.DB_SSL === 'true' ? { ssl: {} } : {}),
  };
}

function createPrismaClient() {
  const adapter = new PrismaMariaDb(getAdapterConfig());
  return new PrismaClient({
    adapter,
    log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
  });
}

export const prisma = globalForPrisma.__srimsPrisma || createPrismaClient();

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.__srimsPrisma = prisma;
}

function normalize(value) {
  if (typeof value === 'bigint') return Number(value);
  if (Array.isArray(value)) return value.map(normalize);
  if (value && typeof value === 'object' && !(value instanceof Date)) {
    if (value.constructor?.name === 'Decimal' && typeof value.toNumber === 'function') {
      return value.toNumber();
    }
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, normalize(item)]));
  }
  return value;
}

function createQueryFacade(client, insideTransaction = false) {
  return {
    async execute(sql, params = []) {
      const statement = String(sql).trim();
      const values = Array.isArray(params) ? params : [params];
      if (/^(SELECT|WITH|SHOW|DESCRIBE|EXPLAIN)\b/i.test(statement)) {
        const rows = await client.$queryRawUnsafe(statement, ...values);
        return [normalize(rows), []];
      }

      if (/^INSERT\b/i.test(statement)) {
        const insertAndReadId = async (transactionClient) => {
          const affectedRows = await transactionClient.$executeRawUnsafe(statement, ...values);
          const ids = await transactionClient.$queryRawUnsafe('SELECT LAST_INSERT_ID() AS insertId');
          return [{ insertId: Number(ids[0]?.insertId || 0), affectedRows }, []];
        };
        if (insideTransaction) return insertAndReadId(client);
        return prisma.$transaction((transactionClient) => insertAndReadId(transactionClient));
      }

      const affectedRows = await client.$executeRawUnsafe(statement, ...values);
      return [{ affectedRows }, []];
    },

    async transaction(callback, options = {}) {
      return prisma.$transaction(
        (transactionClient) => callback(createQueryFacade(transactionClient, true)),
        { maxWait: 10_000, timeout: 20_000, ...options }
      );
    },
  };
}

const queryFacade = createQueryFacade(prisma);

// Complex reporting queries continue to use parameterized Prisma raw-query APIs.
// New CRUD code should prefer Prisma model delegates (for example, prisma.user.findMany()).
export function getDb() {
  return queryFacade;
}
