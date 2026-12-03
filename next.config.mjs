/** @type {import('next').NextConfig} */
const nextConfig = {
  webpack: (config) => {
    config.externals.push("pino-pretty", "encoding", "better-sqlite3");
    return config;
  },
};

export default nextConfig;
