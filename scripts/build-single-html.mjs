// UI 시안을 HTML 파일 하나로 묶는다 (claude.ai 미리보기 링크용).
// 먼저 `npm run build`로 out/ 의 CSS를 만든 뒤 실행한다.
import { build } from "esbuild";
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const root = new URL("..", import.meta.url).pathname;
const cssDir = join(root, "out/_next/static/chunks");
const cssFile = readdirSync(cssDir).find((f) => f.endsWith(".css"));
if (!cssFile) throw new Error("out/ 에 CSS가 없어요. 먼저 npm run build 를 실행하세요.");
const css = readFileSync(join(cssDir, cssFile), "utf8");

const result = await build({
  entryPoints: [join(root, "scripts/preview-entry.tsx")],
  bundle: true,
  minify: true,
  write: false,
  jsx: "automatic",
  alias: { "@": join(root, "src") },
  define: {
    "process.env.NODE_ENV": '"production"',
    "process.env.NEXT_PUBLIC_BASE_PATH": '""',
  },
  loader: { ".jpg": "dataurl", ".webp": "dataurl", ".png": "dataurl" },
  logLevel: "warning",
});
const js = result.outputFiles[0].text.replaceAll("</script", "<\\/script");

const html = `<!DOCTYPE html>
<html lang="ko" class="h-full antialiased"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#c6ecfd">
<title>치즈루 UI 시안</title>
<meta name="claude:search" content="연애 시뮬레이션 앱 치즈루의 클릭해 보는 모바일 UI 시안입니다. 로고, 로그인, 성인 확인, 연인 고르기, 외형 설문, 후보 4명, 성격 설정, 안내, 카카오톡 같은 채팅과 설정 화면을 예시 데이터로 눌러 볼 수 있습니다. 밝은 바다와 모래사장 테마의 2D 애니메이션풍 휴대폰 앱 화면입니다.">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Jua&display=swap" rel="stylesheet">
<style>${css}</style></head>
<body class="h-full"><div id="root"></div><script>${js}</script></body></html>`;

mkdirSync(join(root, "preview"), { recursive: true });
writeFileSync(join(root, "preview/index.html"), html);
console.log(`preview/index.html (${(html.length / 1024).toFixed(0)} KB)`);
