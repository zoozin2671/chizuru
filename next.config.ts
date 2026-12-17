import type { NextConfig } from "next";

// GitHub Pages 미리보기는 https://<user>.github.io/chizuru/ 아래에서 열리므로
// 빌드할 때 NEXT_PUBLIC_BASE_PATH=/chizuru 를 넣어 경로를 맞춘다.
// Vercel 등 루트 도메인에 올릴 때는 비워 두면 된다.
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

const nextConfig: NextConfig = {
  // 2단계부터 서버 기능(API)이 생겨 기본은 서버 모드(Vercel).
  // GitHub Pages·한 장 미리보기용 정적 빌드는 `npm run build:static` (API 없이, 예시 모드로 동작).
  output: process.env.STATIC_EXPORT === "1" ? "export" : undefined,
  basePath,
  trailingSlash: true,
  images: { unoptimized: true },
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
