/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  serverExternalPackages: ['@prisma/adapter-mariadb', 'mariadb'],
};

export default nextConfig;
