console.log("main.js 연결됨");

// 메뉴 링크 클릭 시 해당 섹션으로 부드럽게 이동
const links = document.querySelectorAll('nav a[href^="#"]');

links.forEach((link) => {
  link.addEventListener("click", (event) => {
    event.preventDefault();
    const target = document.querySelector(link.getAttribute("href"));
    if (target) {
      target.scrollIntoView({ behavior: "smooth" });
    }
  });
});
