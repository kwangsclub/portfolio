# 이희광 포트폴리오

- 배포 주소: https://kwangsclub.github.io/portfolio/
- 저장소: https://github.com/kwangsclub/portfolio
- 순수 HTML / CSS / JavaScript만 사용했고 외부 라이브러리는 없습니다.

## 주요 기능
- 반응형 레이아웃 (모바일 우선) + 햄버거 메뉴 + 맨 위로 버튼
- 다크 모드 토글 (localStorage에 저장되어 새로고침 후에도 유지)
- 부드러운 스크롤, 스크롤 등장 애니메이션 (IntersectionObserver)
- 문의 폼 실시간 유효성 검사 (필수값, 이메일 형식, 글자 수)
- GitHub API로 저장소 목록을 가져와 카드로 표시 (로딩 / 에러 / 빈 상태)

## 파일 구조와 역할
| 파일 | 역할 |
|---|---|
| index.html | 문서의 구조와 의미 (시맨틱 마크업) |
| css/style.css | 디자인, 반응형, 테마 변수 |
| js/main.js | 상호작용, 상태 관리(state), API 연동 |
| images/ | 이미지 파일 |

HTML, CSS, JS를 파일로 나눈 이유는 역할을 분리해 수정 범위를 좁히고, 같은 CSS와 JS를 여러 페이지에서 재사용하며, 브라우저 캐시로 로딩을 줄이기 위해서입니다.

## 설계 이유

### 1. 시맨틱 태그를 쓴 이유
계약서와 법령에 조문 제목과 장절이 있듯, 이름 있는 태그를 쓰면 문서 구조가 한눈에 보이고, 검색엔진과 화면 읽기 프로그램도 내용을 정확히 이해한다.

**선택 기준**: "이 영역이 무슨 역할인가"로 골랐다. 단순히 모양을 잡을 때만 div를 쓴다.
- header, nav: 사이트 맨 위와 메뉴 (nav에는 aria-label로 용도를 표시)
- main: 페이지의 핵심 내용 (문서당 하나)
- section: 주제가 다른 구획 (Hero, About, Skills, Projects, Contact)
- article: 따로 떼어 놓아도 의미가 있는 카드 (GitHub 저장소 카드)
- footer: 저작권과 소셜 링크
- 이미지에는 의미 있는 alt를, 폼에는 label의 for와 input의 id를 연결했습니다.

### 2. Flexbox와 Grid의 선택 기준
- Flexbox: 한 방향으로 나열할 때 사용합니다. 메뉴(로고 왼쪽, 링크 오른쪽), 폼 입력창 세로 나열, 버튼 줄.
- Grid: 행과 열을 함께 다룰 때 사용합니다. Skills 카드와 프로젝트 카드 목록(모바일 1열, 태블릿 2열, 데스크톱 3열).

### 3. CSS 변수와 테마
색상, 폰트(--font-base, --font-heading), 간격을 :root 변수로 정의해 한 곳에서 관리합니다. 다크 모드는 `[data-theme="dark"]`에서 변수 값만 바꿔 전체 색을 전환합니다.

### 4. 모바일 우선(Mobile First)
기본 CSS는 작은 화면 기준으로 작성하고, `@media (min-width: 768px)`, `(min-width: 1024px)`로 화면이 커질수록 기능을 확장합니다. 모바일에서는 불필요한 규칙이 적어 가볍고, 확장 방향이 한 방향이라 CSS가 단순해집니다.

### 5. addEventListener를 쓴 이유
인라인 `onclick` 대신 JS 파일에서 `addEventListener`로 연결했습니다.
- 회피: HTML과 JS가 섞이지 않습니다.
- 위임: 하나의 요소에 여러 이벤트 핸들러를 연결할 수 있습니다.
- 유지보수: 이벤트 로직이 한 파일에 모여 있어 수정과 제거가 쉽습니다.

### 6. 상태 -> 렌더 흐름
`state` 객체에 화면에 영향을 주는 값(테마, 메뉴 열림, 저장소 목록, 폼 오류)을 모읍니다. 이벤트가 발생하면 `setState()`로 상태만 바꾸고, `render()`가 상태를 읽어 DOM을 갱신합니다.
```
이벤트(click, input, scroll) -> setState(상태 변경) -> render(DOM 업데이트)
```

어떤 이벤트가 어떤 상태를 바꾸고, `render()`가 무엇을 갱신하는지 정리하면 다음과 같습니다.

| 이벤트 | 바뀌는 상태 | render()가 갱신하는 화면 |
|---|---|---|
| 테마 버튼 클릭 | `theme` | `data-theme` 속성, 버튼 아이콘 |
| ☰ 버튼 클릭 | `menuOpen` | 메뉴 열림/닫힘, `aria-expanded` |
| 스크롤 300px 이상 | `showTop` | 맨 위로 버튼 표시 |
| 필터 버튼 클릭 | `filter` | 선택 버튼 강조, 표시되는 카드 |
| 입력, 제출 | `form.errors` | 오류 메시지, `aria-invalid` |
| API 응답 | `repos` | 로딩/에러/빈 상태 문구와 카드 목록 |

### 7. 비동기 처리와 배열 메서드
- `fetch` + `async/await`로 GitHub API를 호출하고 `try/catch`로 실패를 처리합니다.
- 상태는 loading / success / empty / error 네 가지로 나눠 각각 다른 메시지를 보여줍니다.
- `filter`로 포크 저장소를 제외하고, `map`으로 데이터 배열을 카드 요소 배열로 변환합니다.
- 화살표 함수와 구조분해 할당은 코드를 짧고 읽기 쉽게 하기 위해 사용했습니다.
- 화면에 넣을 때 textContent를 사용해 외부 데이터가 HTML로 해석되지 않도록(XSS 방지) 했습니다.

### 8. 보너스: 언어별 필터 버튼
저장소 카드를 언어(HTML, Python 등)별로 거르는 버튼입니다.
- 버튼은 HTML에 고정하지 않고, 불러온 저장소 데이터에서 `map` -> `filter(Boolean)` -> `Set`으로 언어 목록을 뽑아 자동 생성합니다. 저장소가 늘어도 코드를 고칠 필요가 없습니다.
- 선택한 언어는 `state.filter`에 저장하고, `render()`에서 `array.filter()`로 보여줄 카드만 고릅니다. `filter`는 원본 배열을 바꾸지 않고 새 배열을 만들기 때문에 "전체"로 돌아가도 데이터가 그대로입니다.
- 버튼이 다시 만들어져도 동작하도록 부모 요소에 이벤트 위임(`addEventListener` 한 번)을 썼습니다.

### 9. 보너스: 시스템 다크 모드 감지
처음 방문하면 저장된 값이 없으므로 `prefers-color-scheme` 미디어 쿼리로 OS 설정을 따릅니다. 사용자가 토글하면 그 선택이 localStorage에 저장되어 우선합니다.

### 10. 보너스: 타이핑 효과
Hero의 소개 문장이 타자기처럼 한 글자씩 나타납니다.
- HTML에는 전체 문장을 그대로 두고, JS가 그 문장을 읽어 비운 뒤 `setTimeout`으로 60ms마다 한 글자씩 다시 채웁니다. JS가 동작하지 않아도 문장이 보입니다.
- `slice(0, index)`로 앞에서부터 잘라 보여주고, 깜박이는 커서는 CSS `::after`와 `@keyframes`로 만들었습니다.
- 접근성: `aria-label`에 전체 문장을 넣어 화면 읽기 프로그램이 한 글자씩 읽지 않게 했고, `prefers-reduced-motion` 설정을 켠 사용자에게는 효과 없이 바로 보여줍니다.

### 11. 보너스: 폼 실제 전송
문의 폼은 검증을 통과하면 Formspree로 `fetch` POST 요청을 보내 이메일로 받아봅니다.
- 전송 주소(`FORM_ENDPOINT`)는 상수 하나로 분리했고, 비어 있으면 서버로 보내지 않는 데모 모드로 동작합니다.
- 전송 중 / 성공 / 실패 세 상태를 화면에 보여주고, 전송하는 동안은 버튼을 비활성화해 중복 전송을 막습니다.
- 실패는 `try/catch`와 `response.ok` 검사로 처리합니다. 폼 입력 검증은 전송 전에 끝내므로 잘못된 데이터는 서버로 가지 않습니다.

## 실행 방법
VS Code에서 Live Server로 index.html을 엽니다.
