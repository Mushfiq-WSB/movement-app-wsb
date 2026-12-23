/** Static export: the whole app is frontend-only, deploys on Vercel or Netlify as-is. */
const nextConfig = {
  output: "export",
  images: { unoptimized: true },
  trailingSlash: true,
};
export default nextConfig;
