import type { NextConfig } from "next";

// GitHub Pages 미리보기는 https://<user>.github.io/chizuru/ 아래에서 열리므로
// 빌드할 때 NEXT_PUBLIC_BASE_PATH=/chizuru 를 넣어 경로를 맞춘다.
// Vercel 등 루트 도메인에 올릴 때는 비워 두면 된다.
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

const nextConfig: NextConfig = {
  // 1단계(UI 시안)는 서버 없이 정적 파일로만 동작한다.
  // 2단계 이후 서버 기능(API 호출 등)이 필요해지면 이 줄을 지운다.
  output: "export",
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
