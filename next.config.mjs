/** @type {import('next').NextConfig} */
export default {
  basePath: "/demo/b2b",
  output: "standalone",
  poweredByHeader: false,
  turbopack: { root: import.meta.dirname },
  serverExternalPackages: ["mysql2"],
  // демо закрыто от поиска: в robots.txt адрес НЕ запрещать, иначе робот не увидит этот заголовок
  headers: async () => [
    { source: "/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
    { source: "/p/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
  ],
};
