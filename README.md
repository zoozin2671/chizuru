# 치즈루 : 두근두근 연애 시뮬레이션

나만의 AI 연인과 카카오톡처럼 문자하는 웹 앱(PWA)입니다. 개인·지인용(5명 이하), 만 18세 이상 전용.

## 2단계: 캐릭터 생성 엔진

외형 설문 → 후보 4명을 AI가 실제로 만들어요.

- **설정 글**: Gemini(기본 `gemini-3.1-flash-lite`)가 이름·나이(20~39세)·직업·첫인상·외형 묘사를 만들어요 (`src/lib/server/profiles.ts`). 키 하나(Gemini)로 운영하려고 정했고, `CHIZURU_TEXT_PROVIDER=claude`로 Claude Haiku 5.5로 바꿀 수 있어요. 3단계에서 두 모델을 같은 대화로 비교해 최종 결정
- **그림**: Gemini 이미지 모델(기본 `gemini-nano-banana-2.1`)이 2D 애니풍 상반신을 그려요. 4장을 동시에 그리고 다 된 것부터 보여 줘요 (`src/lib/server/images.ts`)
- **애니 캐릭터 검색**: AniList(무료, 키 없음)를 브라우저에서 바로 검색. 고른 캐릭터는 "느낌"만 참고하고, 그림 프롬프트에는 캐릭터 이름을 넣지 않아요
- **안전 규칙** (`src/lib/engine/safety.ts`): 나이는 항상 20~39세로 맞추고, 학생·교복·미성년 표현은 요청·설정·그림 프롬프트 모든 곳에서 지워요. 그림 프롬프트에 성인 보호 문구가 항상 붙어요
- **비용 보호**: 초대 코드(`CHIZURU_ACCESS_CODE`) + 한 시간 호출 횟수 제한. 첫 후보는 무료, 다시 만들기 20크레딧 (실패하면 돌려줌)
- **키가 없을 때**: 예시 모드로 지금처럼 동작해요 (GitHub Pages, 한 장 미리보기 포함)
- **로그인 화면 캐릭터 4명** (여성·성인·오리지널): `/studio` 작업실에서 그린 뒤 `src/assets/login-cast/`에 넣고 `src/lib/loginCast.ts`에 연결. 그 전에는 같은 자리에 실루엣이 보여요

설정은 `.env.example` 참고. API 키는 Vercel 환경 변수 또는 `.env.local`에만 넣어요.

```bash
npm test            # 안전 규칙·프롬프트 검사 (AI 호출 없음)
npm run build       # 서버 모드 (Vercel과 같음)
npm run build:static  # 서버 없는 정적 빌드 (GitHub Pages)
```

## 1단계 UI 시안

- 화면만 있는 클릭 시안입니다. AI 호출, 실제 로그인, 실제 검색, 실제 알림은 아직 없습니다.
- 데이터는 모두 예시(가짜)이며, 진행 상황은 이 기기 브라우저에만 저장됩니다.
- 미리보기(claude.ai): https://claude.ai/artifact/WFfcVx4bTgy1HGhVdRJJvQ — `npm run preview:single`로 만든 HTML 한 장
- GitHub Pages 주소(설정 후): https://zoozin2671.github.io/chizuru/ — 저장소 Settings > Pages > Source를 "GitHub Actions"로 바꾸면 main에 합칠 때마다 자동으로 올라갑니다

### 화면 흐름

회사 로고 → 로그인(모양만) → 만 18세 확인 → 여자친구/남자친구 → 애니 캐릭터 검색(여러 명) → 세부 외형(항목마다 "상관없음") → 후보 4명(고르기/다시 만들기) → 성격 설정(3쪽) → 안내 → 채팅 목록 → 채팅방 → 설정

두 번째 접속부터는 로고 다음 바로 채팅 목록으로 갑니다. 로그인 화면 아래 "시안 화면 바로가기"로 원하는 화면에 바로 갈 수 있고, 설정 > "처음부터 다시 보기"로 초기화합니다.

### 채팅방에서 시험해 볼 것

- 처음 들어가면 톡방이 열리는 연출 뒤 상대가 존댓말로 먼저 인사 → 가벼운 안부를 두 번쯤 주고받은 뒤 → 호칭 이야기를 꺼내며 나이를 물어봄
- 나이를 답하면 누가 연상인지에 따라 호칭(예: OO오빠 / OO이, 나는 OO누나)을 정하고, 성격 설정의 반말·존댓말로 이어감 (연인은 항상 이성)
- 상대가 말하는 중에 내가 보내면 끊지 않고 이어서 답함
- 아무 말이나 보내기: 읽음(1 사라짐) → 입력 중… → 말풍선 여러 개로 나눠 답장
- 호칭을 정한 뒤 내가 3번 더 말하면 상대가 애칭을 물어봄 → 답하면 그 애칭으로 부름 (처음엔 "OO님")
- 상대 이름·프로필 사진을 누르면 카카오톡 같은 프로필(사진·배경 크게 보기)
- "헤어지자" 보내기: 한 번 붙잡음 → 한 번 더 보내면 이별
- 이별 후 "3일 뒤 안부 문자 받아 보기" → 두 번 답하면 재회 제안 → 수락/거절

### 크레딧 (시안)

- 처음 40크레딧. 후보 다시 만들기에 20크레딧 사용
- 설정 > 크레딧 모으기: 화면의 글자("이진성짱")를 입력하면 5크레딧
- 지금은 이 기기에만 저장돼요(서버 없음)

## 개발

```bash
npm install
npm run dev      # http://localhost:3000
npm run build:static  # out/ 폴더에 정적 파일 생성
```

- Next.js 16 (App Router, 정적 export) + TypeScript + Tailwind CSS 4
- 화면 코드: `src/components/screens/`, 예시 데이터: `src/lib/mock.ts`
- GitHub Pages 배포: `.github/workflows/pages.yml` (경로 `/chizuru`를 `NEXT_PUBLIC_BASE_PATH`로 지정, main에서만 배포)
- HTML 한 장 미리보기: `npm run preview:single` → `preview/index.html`
- Vercel에 올릴 때는 `NEXT_PUBLIC_BASE_PATH`를 비워 두면 됩니다.

## 대화 원칙

- 항상 자연스럽고 사람답게. 한 번에 몰아서 묻지 않고, 흐름을 보며 천천히.

## 2단계에서 꼭 할 일

- 로그인 화면에 치즈루 전용 성인 캐릭터 4명(여성) 그림 넣기 — 자리·작업실 완료, 실제 그림은 Gemini 키 연결 후 `/studio`에서 생성
- Gemini 그림에 로고(워터마크)가 찍히는지 실제 키로 확인

## 지켜야 할 규칙

- 모든 캐릭터는 설정·이미지 모두 성인입니다. 교복·학생 이미지는 만들지 않습니다.
- 친구 모드 없음. 한 사용자당 연인 1명.
