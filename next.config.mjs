/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // cheerio / sanitize-html / shiki run only on the server.
  serverExternalPackages: ['cheerio', 'sanitize-html'],
}
export default nextConfig
