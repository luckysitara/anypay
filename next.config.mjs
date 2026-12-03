/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    instrumentationHook: true,
  },
  webpack: (config) => {
    config.externals.push("pino-pretty", "encoding", "better-sqlite3");
    return config;
  },
};

export default nextConfig;
