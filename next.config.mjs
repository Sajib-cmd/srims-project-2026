
/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  serverExternalPackages: ['@prisma/adapter-mariadb', 'mariadb'],
  turbopack: {
    root: process.cwd(),
  },
};

export default nextConfig;
