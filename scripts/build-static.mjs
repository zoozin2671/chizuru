// 서버 없이 정적 파일만 만드는 빌드 (GitHub Pages, claude.ai 한 장 미리보기용).
// API 폴더는 정적 내보내기와 함께 쓸 수 없어서 빌드하는 동안만 잠시 옮겨 둔다.
// 화면은 서버가 없으면 알아서 예시 모드로 동작한다.
import { spawnSync } from "node:child_process";
import { existsSync, renameSync } from "node:fs";
import { join } from "node:path";

const root = new URL("..", import.meta.url).pathname;
const api = join(root, "src/app/api");
const parked = join(root, ".api-parked");

if (existsSync(parked)) renameSync(parked, api); // 지난번에 중간에 멈췄으면 먼저 되돌린다
let code = 1;
try {
  if (existsSync(api)) renameSync(api, parked);
  const r = spawnSync("npx", ["next", "build"], {
    cwd: root,
    stdio: "inherit",
    env: { ...process.env, STATIC_EXPORT: "1" },
  });
  code = r.status ?? 1;
} finally {
  if (existsSync(parked)) renameSync(parked, api);
}
process.exit(code);
