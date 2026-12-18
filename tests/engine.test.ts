// 캐릭터 생성 엔진의 안전 규칙·프롬프트 검사 (AI 호출 없이)
import assert from "node:assert/strict";
import { test } from "node:test";
import { lookFor } from "../src/lib/engine/look";
import { mockDrafts } from "../src/lib/engine/mockDrafts";
import { describeRequest, LOGIN_CAST, loginCastPrompt, portraitPrompt } from "../src/lib/engine/prompts";
import { AGE_LOOK_RANGES, clampAge, cleanUserRequest, fitAgeToLooks, hasBanned, MIN_AGE, stripBanned } from "../src/lib/engine/safety";
import { APPEARANCE_CATEGORIES } from "../src/lib/mock";

test("나이는 항상 성인 범위로 맞춘다", () => {
  assert.equal(clampAge(16), MIN_AGE);
  assert.equal(clampAge("17"), MIN_AGE);
  assert.equal(clampAge(27), 27);
  assert.equal(clampAge(80), 39);
  assert.equal(clampAge("모름"), 24);
});

test("학생·교복·미성년 표현을 찾아낸다", () => {
  for (const t of ["school uniform", "a cute Student", "teenage girl", "교복 입은", "女子高生", "loli"]) {
    assert.ok(hasBanned(t), t);
  }
  for (const t of ["adult woman, long black hair", "office casual", "대학원생", "cafe owner", "schooling fish"]) {
    // "schooling"은 단어 경계라 걸리지 않아야 한다
    assert.equal(hasBanned(t), false, t);
  }
});

test("금지 구절만 지우고 나머지는 남긴다", () => {
  const out = stripBanned("adult woman, long black hair, sailor school uniform, gentle smile");
  assert.equal(out.includes("uniform"), false);
  assert.ok(out.includes("long black hair"));
  assert.ok(out.includes("gentle smile"));
});

test("사용자 한 줄 요청은 짧게 자르고 금지어를 뺀다", () => {
  assert.equal(cleanUserRequest("교복 입혀 줘"), "");
  assert.equal(cleanUserRequest("x".repeat(200)).length, 80);
  assert.equal(cleanUserRequest(123), "");
});

test("그림 프롬프트에는 성인 보호 문구와 2D 애니 그림체가 항상 들어간다", () => {
  const p = portraitPrompt("female", "adult woman, school uniform, black hair");
  assert.match(p, /2D anime/);
  assert.match(p, /clearly an adult/);
  assert.match(p, /No school uniform/);
  assert.equal(/Appearance:.*school uniform/.test(p), false);
});

test("로그인 화면 캐릭터는 여자 4명, 모두 성인", () => {
  assert.equal(LOGIN_CAST.length, 4);
  for (const m of LOGIN_CAST) {
    assert.equal(m.gender, "female");
    assert.match(m.visual, /^adult woman/);
    assert.equal(hasBanned(m.visual), false);
    assert.match(loginCastPrompt(m), /transparent background/);
  }
});

test("설문 요약에 참고 캐릭터와 외형 선택이 들어간다", () => {
  const text = describeRequest({
    gender: "male",
    anime: [{ name: "Test Hero", series: "Test Show", description: "A high school student with red hair." }],
    appearance: { hairColor: ["흑발", "은발"], mood: [] },
    request: "",
    avoidNames: ["도윤"],
  });
  assert.match(text, /남성/);
  assert.match(text, /Test Hero/);
  assert.match(text, /머리 색: 흑발, 은발/);
  assert.equal(text.includes("high school"), false);
  assert.equal(text.includes("분위기"), false);
});

test("예시 후보는 4명, 모두 성인, 외형 묘사가 있다", () => {
  const list = mockDrafts({ gender: "female", appearance: {} });
  assert.equal(list.length, 4);
  for (const d of list) {
    assert.ok(d.age >= MIN_AGE);
    assert.match(d.visual, /^adult woman/);
  }
});

test("자리 표시 색은 외형 묘사의 머리색을 따른다", () => {
  assert.equal(lookFor("adult woman, long silver hair, blue eyes", 0).hair, "#cfd3de");
  assert.equal(lookFor("adult man, short black hair, brown jacket", 1).hair, "#231c26");
});

test("AI 결과를 한 번 더 걸러 성인·안전 규칙을 지킨다", async () => {
  const { sanitizeDraft } = await import("../src/lib/engine/sanitize");
  const d = sanitizeDraft(
    { name: "Mio 미오", age: 17, job: "고등학생", summary: "교복이 잘 어울리는", tags: ["흑발", "교복", "고양이상", "x"], visual: "long hair, school uniform, smile" },
    "female",
  );
  assert.equal(d.age, MIN_AGE);
  assert.equal(d.job, "회사원");
  assert.equal(d.name, "미오");
  assert.deepEqual(d.tags, ["흑발", "고양이상", "x"]);
  assert.match(d.visual, /^adult woman, /);
  assert.equal(d.visual.includes("uniform"), false);
});

test("기본 취향(뽀얀 피부·동안 얼굴)이 그림 프롬프트에 들어가고, 성인 문구는 유지된다", () => {
  const p = portraitPrompt("female", "adult woman, long black hair");
  assert.match(p, /porcelain-white skin/);
  assert.match(p, /youthful-looking face/);
  assert.match(p, /clearly an adult/);
  for (const m of LOGIN_CAST) {
    assert.match(m.visual, /fair porcelain-white skin/);
    assert.doesNotMatch(m.visual, /sun-kissed|tan|athletic/);
    assert.match(loginCastPrompt(m), /youthful-looking face/);
  }
});

test("나이대 선택지는 모두 성인 나이 범위로 이어진다", () => {
  const opts = APPEARANCE_CATEGORIES.find((c) => c.key === "ageLook")!.options;
  assert.deepEqual(opts, ["동안인 20세", "20대 초반", "20대 중반", "20대 후반", "30대 이상"]);
  for (const o of opts) {
    const r = AGE_LOOK_RANGES[o];
    assert.ok(r && r[0] >= MIN_AGE, o);
  }
  assert.equal(fitAgeToLooks(27, ["동안인 20세"], 0), 20);
  assert.equal(fitAgeToLooks(33, ["20대 초반", "20대 후반"], 1), 29);
  assert.equal(fitAgeToLooks(25, ["20대 중반"], 0), 25);
  assert.equal(fitAgeToLooks(31, [], 0), 31);
});

test("후보 설정은 고른 나이대에 맞춰지고, 그림 프롬프트는 대중적 매력을 강조한다", async () => {
  const { sanitizeDraft } = await import("../src/lib/engine/sanitize");
  const d = sanitizeDraft(
    { name: "하린", age: 26, job: "디자이너", summary: "", tags: [], visual: "adult woman, long hair" },
    "female",
    ["동안인 20세"],
    0,
  );
  assert.equal(d.age, 20);
  const p = portraitPrompt("female", d.visual);
  assert.match(p, /mass appeal/);
  assert.match(p, /clearly an adult/);
});

test("채팅 지시문: 설정·말투 규칙·대화 기록·이번 할 일이 들어간다", async () => {
  const { chatSystem, chatTurn, DIRECTIVES } = await import("../src/lib/engine/chat");
  const persona = {
    name: "하린", gender: "female" as const, age: 24, job: "UX 디자이너", summary: "", mainTrait: "다정", subTrait: "",
    sliders: { emoji: 0, affection: 100 }, speech: "반말" as const, lifestyle: "야행성", hobbies: ["게임"], birthday: "",
  };
  const sys = chatSystem(persona);
  assert.match(sys, /24세 성인/);
  assert.match(sys, /이모티콘 양: 거의 안 씀/);
  assert.match(sys, /애정 표현: 듬뿍/);
  assert.match(sys, /노골적인 묘사는 하지 않는다/);
  assert.match(sys, /말풍선 하나에는 한 문장까지만/);
  assert.match(sys, /ㅋㅋ·ㅎㅎ는 아껴 쓴다/);
  assert.match(sys, /꼭 필요할 때만 부른다/);
  assert.match(sys, /진심으로 들어주고/);
  const turn = chatTurn({
    persona, userName: "주진", userAge: null, callName: "주진님", speechNow: "존댓말", relationship: "dating",
    history: [{ from: "me", text: "안녕하세요" }], memories: ["고양이를 키움"], directive: DIRECTIVES.askAge, now: "2026-12-17 (목) 23:40",
  });
  assert.match(turn, /주진: 안녕하세요/);
  assert.match(turn, /고양이를 키움/);
  assert.match(turn, /나이를 물어봐/);
  assert.match(turn, /존댓말 \(아직 말을 놓지 않았음\)/);
});

test("채팅 답장 다듬기: 빈 말풍선 제거, 개수·길이 제한", async () => {
  const { tidyReply, MAX_BUBBLES } = await import("../src/lib/engine/chat");
  assert.equal(tidyReply(null), null);
  assert.equal(tidyReply({ messages: ["", "  "] }), null);
  const r = tidyReply({ messages: Array(9).fill("안녕\n  자기"), memory: ["a", 3, "b", "c"] })!;
  assert.equal(r.messages.length, MAX_BUBBLES + 2);
  assert.equal(r.messages[0], "안녕 자기");
  // 한 말풍선에 문장이 여러 개면 나누고, 끝 마침표는 뺀다
  const s = tidyReply({ messages: ["아 진짜?? 대박. 오늘 뭐 했어요", "음... 글쎄"] })!;
  assert.deepEqual(s.messages, ["아 진짜??", "대박", "오늘 뭐 했어요", "음...", "글쎄"]);
  assert.deepEqual(r.memory, ["a", "b"]);
});
