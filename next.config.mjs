/** @type {import('next').NextConfig} */
const nextConfig = {
  // Spreadsheet imports are parsed in the browser; keep server bundles lean.
  serverExternalPackages: ['@neondatabase/serverless'],
};
export default nextConfig;
