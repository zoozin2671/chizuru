# 치즈루 : 두근두근 연애 시뮬레이션

나만의 AI 연인과 카카오톡처럼 문자하는 웹 앱(PWA)입니다. 개인·지인용(5명 이하), 만 18세 이상 전용.

## 지금 단계: 1단계 UI 시안

- 화면만 있는 클릭 시안입니다. AI 호출, 실제 로그인, 실제 검색, 실제 알림은 아직 없습니다.
- 데이터는 모두 예시(가짜)이며, 진행 상황은 이 기기 브라우저에만 저장됩니다.
- 미리보기(claude.ai): https://claude.ai/artifact/WFfcVx4bTgy1HGhVdRJJvQ — `npm run preview:single`로 만든 HTML 한 장
- GitHub Pages 주소(설정 후): https://zoozin2671.github.io/chizuru/ — 저장소 Settings > Pages > Source를 "GitHub Actions"로 바꾸면 main에 합칠 때마다 자동으로 올라갑니다

### 화면 흐름

회사 로고 → 로그인(모양만) → 만 18세 확인 → 여자친구/남자친구 → 애니 캐릭터 검색(여러 명) → 세부 외형(항목마다 "상관없음") → 후보 4명(고르기/다시 만들기) → 성격 설정(3쪽) → 안내 → 채팅 목록 → 채팅방 → 설정

두 번째 접속부터는 로고 다음 바로 채팅 목록으로 갑니다. 로그인 화면 아래 "시안 화면 바로가기"로 원하는 화면에 바로 갈 수 있고, 설정 > "처음부터 다시 보기"로 초기화합니다.

### 채팅방에서 시험해 볼 것

- 처음 들어가면 톡방이 열리는 연출 뒤 상대가 먼저 "안녕!"으로 인사(첫 선톡)
- 아무 말이나 보내기: 읽음(1 사라짐) → 입력 중… → 말풍선 여러 개로 나눠 답장
- 내가 3번 말하면 상대가 애칭을 물어봄 → 답하면 그 애칭으로 부름 (처음엔 "OO님")
- 상대 이름·프로필 사진을 누르면 카카오톡 같은 프로필(사진·배경 크게 보기)
- "헤어지자" 보내기: 한 번 붙잡음 → 한 번 더 보내면 이별
- 이별 후 "3일 뒤 안부 문자 받아 보기" → 두 번 답하면 재회 제안 → 수락/거절

### 크레딧 (시안)

- 처음 40크레딧(임시값). 후보 다시 만들기에 20크레딧 사용
- 설정 > 크레딧 모으기: 화면의 글자("이진성짱")를 입력하면 5크레딧
- 지금은 이 기기에만 저장돼요(서버 없음)

## 개발

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # out/ 폴더에 정적 파일 생성
```

- Next.js 16 (App Router, 정적 export) + TypeScript + Tailwind CSS 4
- 화면 코드: `src/components/screens/`, 예시 데이터: `src/lib/mock.ts`
- GitHub Pages 배포: `.github/workflows/pages.yml` (경로 `/chizuru`를 `NEXT_PUBLIC_BASE_PATH`로 지정, main에서만 배포)
- HTML 한 장 미리보기: `npm run preview:single` → `preview/index.html`
- Vercel에 올릴 때는 `NEXT_PUBLIC_BASE_PATH`를 비워 두면 됩니다.

## 지켜야 할 규칙

- 모든 캐릭터는 설정·이미지 모두 성인입니다. 교복·학생 이미지는 만들지 않습니다.
- 친구 모드 없음. 한 사용자당 연인 1명.
