/** Static export: frontend-only, deploys on Vercel as-is. */
const nextConfig = {
  output: "export",
  images: { unoptimized: true },
  trailingSlash: true,
};
export default nextConfig;
