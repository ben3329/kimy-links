// 원스토어 웹게임으로 놓일 때의 껍데기(docs/release/onestore.md). Unity 빌드는 그대로 쓰고, 앱과의 약속만 여기서 맞춘다.
//   초기화 → 로딩 진행률 → 시작 → 멈춤·다시 시작·종료·뒤로 버튼
// 원스토어 앱이 아닌 브라우저에서 열면 SDK가 err를 돌려주고, 그때는 보통 웹 게임으로 돈다.
const GAME_OBJECT = "GameController"; // 씬에 놓인 오브젝트 이름(SceneBuilder)
const INIT_TRIES = 3;

// ── 소리: Unity가 만드는 AudioContext를 잡아 두고, 멈춘 동안과 휴대폰 무음 모드에서 끈다 ──
const contexts = [];
let paused = false;
let silent = false;
const Native = window.AudioContext || window.webkitAudioContext;
if (Native) {
  class KimyAudioContext extends Native {
    constructor(...args) {
      super(...args);
      contexts.push(this);
      if (paused || silent) this.suspend();
    }
    // Unity는 화면을 누를 때마다 다시 켜려고 한다: 꺼 두어야 할 때는 흘려보낸다
    resume() {
      return paused || silent ? Promise.resolve() : super.resume();
    }
  }
  window.AudioContext = KimyAudioContext;
  if (window.webkitAudioContext) window.webkitAudioContext = KimyAudioContext;
}
function applySound() {
  for (const c of contexts) {
    if (c.state === "closed") continue;
    (paused || silent ? c.suspend() : c.resume()).catch(() => {});
  }
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export async function run(sdk, unity) {
  const el = (id) => document.getElementById(id);
  let game = null;
  // 판을 멈추고 저장한다(GameController.GoneToBack). 판이 없으면 저장만 한다.
  const stop = () => {
    if (!game) return;
    try { game.SendMessage(GAME_OBJECT, "GoneToBack"); } catch (e) { console.warn("GoneToBack", e); }
  };

  // 리스너는 initializeAsync보다 먼저 단다(초기화 직후 이벤트가 올 수 있다)
  sdk.on("pause", () => { paused = true; stop(); applySound(); });
  // 게임은 일시정지 창에서 기다린다: 떨어지는 게임이라 돌아오자마자 움직이면 안 된다
  sdk.on("resume", (ev) => {
    paused = false;
    if (ev && typeof ev.ringerSilent === "boolean") silent = ev.ringerSilent;
    applySound();
  });
  sdk.on("exit", stop);
  // 뒤로 버튼: 판을 멈추고 앱의 종료 확인 창에 맡긴다
  sdk.onBackPressed(() => { stop(); return false; });

  let inStore = false;
  for (let i = 1; i <= INIT_TRIES; i++) {
    try {
      const info = await sdk.initializeAsync();
      if (!info.err) {
        inStore = true;
        silent = info.ringerSilent === true;
        inset(info.safeArea);
        speak(info.userLanguage || info.locale);
      }
      break;
    } catch (e) {
      console.error("initializeAsync", i, e.reason, e.message);
      if (i < INIT_TRIES) await wait(500);
    }
  }

  try {
    await load(unity.loader);
    game = await createUnityInstance(el("unity-canvas"), {
      ...unity.config,
      devicePixelRatio: Math.min(window.devicePixelRatio || 1, 2),
    }, (p) => {
      el("fill").style.width = Math.round(p * 100) + "%";
      if (inStore) sdk.setLoadingProgress(Math.round(p * 100));
    });
  } catch (message) {
    el("error").textContent = String((message && message.message) || message);
    if (inStore) sdk.startGameAsync().catch(() => {}); // 앱 로딩 화면을 걷어 오류 글이 보이게
    return;
  }
  if (inStore) {
    try { await sdk.startGameAsync(); } catch (e) { console.error("startGameAsync", e.reason, e.message); }
  }
  el("loading").style.display = "none";
  el("unity-canvas").focus();
  if (paused) stop(); // 불러오는 동안 앱이 뒤로 갔다
  applySound();
}

// 시스템 막대(px)를 피해 그린다
function inset(a) {
  if (!a) return;
  const s = document.getElementById("stage").style;
  s.top = (a.top || 0) + "px";
  s.bottom = (a.bottom || 0) + "px";
}

// 게임은 켤 때 브라우저 언어로 글자를 고른다. 앱에 표시된 언어가 휴대폰 언어와 다를 수 있어 앱이 알려 준 쪽으로 맞춘다.
function speak(lang) {
  if (!lang) return;
  try {
    Object.defineProperty(navigator, "language", { get: () => lang, configurable: true });
    Object.defineProperty(navigator, "languages", { get: () => [lang], configurable: true });
  } catch (e) { console.warn("language", e); }
}

function load(src) {
  return new Promise((ok, fail) => {
    const s = document.createElement("script");
    s.src = src;
    s.onload = ok;
    s.onerror = () => fail(new Error("게임 파일을 받지 못했어요. 인터넷 연결을 확인해 주세요."));
    document.body.appendChild(s);
  });
}
