console.log("main.js 연결됨");

/* =====================================================
 * 1. 상태(state): 화면에 영향을 주는 값을 한 곳에 모은다
 * 2. setState: 상태를 바꾸고 render를 호출한다
 * 3. render: 상태를 보고 DOM을 갱신한다
 * 흐름: 이벤트 -> 상태 변경 -> DOM 업데이트
 * ===================================================== */
const GITHUB_USER = "kwangsclub";
const THEME_KEY = "theme";
// Formspree 폼 주소 (https://formspree.io 에서 폼을 만들고 "https://formspree.io/f/xxxx" 형태로 입력)
// 비워 두면 서버로 보내지 않고 검증 결과만 보여주는 데모 모드로 동작한다.
const FORM_ENDPOINT = "https://formspree.io/f/mwlbayzd";

const state = {
  theme: "light",
  menuOpen: false,
  showTop: false,
  filter: "all",
  repos: { status: "idle", items: [], message: "" }, // idle | loading | success | empty | error
  form: { errors: {}, result: "" },
};

// DOM 요소 선택
const root = document.documentElement;
const menuToggle = document.querySelector(".menu-toggle");
const menu = document.querySelector("#menu");
const themeToggle = document.querySelector(".theme-toggle");
const toTop = document.querySelector(".to-top");
const repoStatus = document.querySelector("#repo-status");
const repoList = document.querySelector("#repo-list");
const repoFilters = document.querySelector("#repo-filters");
const form = document.querySelector("#contact-form");
const submitButton = form.querySelector('button[type="submit"]');
const formResult = document.querySelector("#form-result");
const fields = ["name", "email", "message"];

function setState(patch) {
  Object.assign(state, patch);
  render();
}

/* ---------- render: 상태 -> 화면 ---------- */
function render() {
  // 테마
  root.setAttribute("data-theme", state.theme);
  themeToggle.textContent = state.theme === "dark" ? "☀️" : "🌙";
  themeToggle.setAttribute("aria-label", state.theme === "dark" ? "라이트 모드 전환" : "다크 모드 전환");

  // 햄버거 메뉴
  menu.classList.toggle("open", state.menuOpen);
  menuToggle.setAttribute("aria-expanded", String(state.menuOpen));

  // 맨 위로 버튼
  toTop.classList.toggle("visible", state.showTop);

  // 프로젝트 영역
  renderRepos();

  // 폼 오류 메시지
  fields.forEach((name) => {
    const input = document.querySelector("#" + name);
    const errorEl = document.querySelector("#" + name + "-error");
    const message = state.form.errors[name] || "";
    errorEl.textContent = message;
    input.setAttribute("aria-invalid", message ? "true" : "false");
  });
  formResult.textContent = state.form.result;
  formResult.classList.toggle("failed", Boolean(state.form.failed));
}

/* ---------- 다크 모드: localStorage에 저장 / 복원 ---------- */
function loadTheme() {
  const saved = localStorage.getItem(THEME_KEY);
  if (saved === "dark" || saved === "light") return saved;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

themeToggle.addEventListener("click", () => {
  const next = state.theme === "dark" ? "light" : "dark";
  localStorage.setItem(THEME_KEY, next);
  setState({ theme: next });
});

/* ---------- 햄버거 메뉴 / 맨 위로 ---------- */
menuToggle.addEventListener("click", () => {
  setState({ menuOpen: !state.menuOpen });
});

window.addEventListener("scroll", () => {
  const show = window.scrollY > 300;
  if (show !== state.showTop) setState({ showTop: show });
});

toTop.addEventListener("click", () => {
  window.scrollTo({ top: 0, behavior: "smooth" });
});

// 메뉴 링크 클릭 시 해당 섹션으로 부드럽게 이동하고 모바일 메뉴 닫기
document.querySelectorAll('nav a[href^="#"], #hero a[href^="#"]').forEach((link) => {
  link.addEventListener("click", (event) => {
    event.preventDefault();
    const target = document.querySelector(link.getAttribute("href"));
    if (target) target.scrollIntoView({ behavior: "smooth" });
    if (state.menuOpen) setState({ menuOpen: false });
  });
});

/* ---------- 스크롤 애니메이션 ---------- */
const observer = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        observer.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.15 }
);
document.querySelectorAll(".reveal").forEach((el) => observer.observe(el));

/* ---------- GitHub API: 로딩 / 에러 / 빈 상태 ---------- */
async function fetchRepos() {
  setState({ repos: { status: "loading", items: [], message: "저장소를 불러오는 중입니다..." } });
  try {
    const response = await fetch(
      "https://api.github.com/users/" + GITHUB_USER + "/repos?sort=updated&per_page=30"
    );
    if (!response.ok) {
      throw new Error("GitHub API 응답 오류 (" + response.status + ")");
    }
    const data = await response.json();

    // filter: 포크 저장소 제외, 최근 수정순 정렬 후 6개만 사용
    const mine = data
      .filter((repo) => !repo.fork)
      .sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at))
      .slice(0, 6);

    if (mine.length === 0) {
      setState({ repos: { status: "empty", items: [], message: "표시할 저장소가 없습니다." } });
      return;
    }
    setState({ repos: { status: "success", items: mine, message: "" } });
  } catch (error) {
    setState({
      repos: {
        status: "error",
        items: [],
        message: "저장소를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요. (" + error.message + ")",
      },
    });
  }
}

// map: 저장소 데이터 배열을 카드 요소 배열로 변환
function createCard({ name, description, html_url, language, updated_at, stargazers_count }) {
  const card = document.createElement("article");
  card.className = "card";

  const title = document.createElement("h3");
  const link = document.createElement("a");
  link.href = html_url;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.textContent = name;
  title.appendChild(link);

  const desc = document.createElement("p");
  desc.textContent = description || "설명이 없습니다.";

  const meta = document.createElement("p");
  meta.className = "meta";
  const date = new Date(updated_at).toLocaleDateString("ko-KR");
  meta.textContent = (language || "언어 정보 없음") + " · ★ " + stargazers_count + " · " + date + " 수정";

  card.append(title, desc, meta);
  return card;
}

/* ---------- 언어별 필터 ---------- */
// map -> filter(Boolean) -> Set: 저장소의 언어를 중복 없이 뽑는다
function getLanguages() {
  const languages = state.repos.items.map((repo) => repo.language);
  const valid = languages.filter(Boolean); // language가 null인 저장소 제외
  return [...new Set(valid)];
}

// filter: 선택된 언어와 같은 저장소만 남긴다 (원본 배열은 바뀌지 않는다)
function getVisibleRepos() {
  if (state.filter === "all") return state.repos.items;
  return state.repos.items.filter((repo) => repo.language === state.filter);
}

function renderFilters() {
  const languages = getLanguages();
  const names = languages.length ? ["all", ...languages] : [];
  const buttons = names.map((name) => {
    const isActive = name === state.filter;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "filter-btn" + (isActive ? " active" : "");
    button.dataset.filter = name;
    button.textContent = name === "all" ? "전체" : name;
    button.setAttribute("aria-pressed", String(isActive));
    return button;
  });
  repoFilters.replaceChildren(...buttons);
}

// 이벤트 위임: 버튼이 다시 만들어져도 부모에서 한 번만 연결한다
repoFilters.addEventListener("click", (event) => {
  const button = event.target.closest(".filter-btn");
  if (!button) return;
  setState({ filter: button.dataset.filter });
});

function renderRepos() {
  const { status, message } = state.repos;
  repoStatus.textContent = message;
  repoStatus.classList.toggle("error-text", status === "error");
  renderFilters();
  repoList.replaceChildren(...getVisibleRepos().map(createCard));
}

/* ---------- 폼 유효성 검사 ---------- */
function validateField(name, value) {
  const text = value.trim();
  if (name === "name") {
    if (!text) return "이름을 입력해 주세요.";
    if (text.length < 2) return "이름은 2자 이상 입력해 주세요.";
  }
  if (name === "email") {
    if (!text) return "이메일을 입력해 주세요.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text)) return "올바른 이메일 형식이 아닙니다.";
  }
  if (name === "message") {
    if (!text) return "메시지를 입력해 주세요.";
    if (text.length < 10) return "메시지는 10자 이상 입력해 주세요.";
  }
  return "";
}

// 실시간 검사: 입력할 때마다 해당 필드만 검사
fields.forEach((name) => {
  document.querySelector("#" + name).addEventListener("input", (event) => {
    const errors = { ...state.form.errors, [name]: validateField(name, event.target.value) };
    setState({ form: { errors, result: "" } });
  });
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const errors = {};
  fields.forEach((name) => {
    errors[name] = validateField(name, document.querySelector("#" + name).value);
  });
  const hasError = Object.values(errors).some(Boolean);

  if (hasError) {
    setState({ form: { errors, result: "" } });
    const firstInvalid = fields.find((name) => errors[name]);
    document.querySelector("#" + firstInvalid).focus();
    return;
  }
  const data = {
    name: document.querySelector("#name").value.trim(),
    email: document.querySelector("#email").value.trim(),
    message: document.querySelector("#message").value.trim(),
  };

  // 주소를 아직 설정하지 않았다면 데모 모드
  if (!FORM_ENDPOINT) {
    form.reset();
    setState({ form: { errors: {}, result: "입력 내용이 확인되었습니다. (데모: 전송 주소가 설정되지 않았습니다)" } });
    return;
  }

  // 실제 전송: 전송 중 -> 성공 / 실패 상태를 화면에 표시
  submitButton.disabled = true;
  setState({ form: { errors: {}, result: "전송 중입니다..." } });
  try {
    const response = await fetch(FORM_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(data),
    });
    if (!response.ok) {
      throw new Error("전송 응답 오류 (" + response.status + ")");
    }
    form.reset();
    setState({ form: { errors: {}, result: "메시지가 전송되었습니다. 감사합니다!" } });
  } catch (error) {
    setState({ form: { errors: {}, result: "전송에 실패했습니다. 잠시 후 다시 시도해 주세요. (" + error.message + ")", failed: true } });
  } finally {
    submitButton.disabled = false;
  }
});

/* ---------- 타이핑 효과 (Hero) ---------- */
function startTyping() {
  const el = document.querySelector("#typing");
  if (!el) return;
  const fullText = el.textContent;
  el.setAttribute("aria-label", fullText); // 화면 읽기 프로그램에는 전체 문장을 알려준다

  // 움직임을 줄이도록 설정한 사용자에게는 효과 없이 바로 보여준다
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  el.textContent = "";
  el.classList.add("typing-active");
  let index = 0;

  function typeNext() {
    index += 1;
    el.textContent = fullText.slice(0, index);
    if (index < fullText.length) {
      setTimeout(typeNext, 60);
    } else {
      el.classList.remove("typing-active"); // 다 쓰면 커서 숨김
    }
  }
  typeNext();
}

/* ---------- 시작 ---------- */
startTyping();
setState({ theme: loadTheme() });
fetchRepos();
