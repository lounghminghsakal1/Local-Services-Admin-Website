import type { NextConfig } from "next";

// Every admin page reads the session cookie and must show live booking data,
// so Cache Components is left off: pages render dynamically per request.
const nextConfig: NextConfig = {
  reactCompiler: true,
  // The floating "N" dev badge sat on top of the sidebar's Sign out button.
  devIndicators: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
