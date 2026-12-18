const root = document.documentElement;
const menu = document.querySelector("#menu");
const sidebar = document.querySelector("#sidebar");
const split = document.querySelector("#split");
const mobile = matchMedia("(max-width: 800px)");
const themes = document.querySelector("#themes");

function save(key, value) {
  try { localStorage.setItem(key, value); } catch {}
}

function showSidebar(open) {
  document.body.classList.toggle("open", open);
  sidebar.inert = !open;
  menu.setAttribute("aria-expanded", open);
  menu.title = open ? "收起目录" : "展开目录";
  document.querySelector(".reader").inert = open && mobile.matches;
  if (mobile.matches) {
    if (open) sidebar.querySelector(".brand").focus();
    else if (sidebar.contains(document.activeElement)) menu.focus();
  }
}
let desktopOpen = true;
try { desktopOpen = localStorage.getItem("sidebarOpen") !== "false"; } catch {}
showSidebar(!mobile.matches && desktopOpen);
mobile.addEventListener("change", () => showSidebar(!mobile.matches && desktopOpen));
menu.onclick = () => {
  const open = sidebar.inert;
  if (!mobile.matches) {
    desktopOpen = open;
    save("sidebarOpen", open);
  }
  showSidebar(open);
};
document.querySelector("#shade").onclick = () => showSidebar(false);
sidebar.onclick = event => {
  if (mobile.matches && event.target.closest("a")) showSidebar(false);
};
document.addEventListener("keydown", event => {
  if (event.key === "Escape") {
    themes.open = false;
    if (mobile.matches) showSidebar(false);
  }
});
document.addEventListener("click", event => {
  if (!themes.contains(event.target)) themes.open = false;
});
const themeOptions = themes.querySelectorAll("button");
function markTheme() {
  for (const option of themeOptions) {
    option.setAttribute("aria-pressed", option.dataset.color === (root.dataset.theme || "blue"));
  }
}
markTheme();
for (const option of themeOptions) {
  option.onclick = () => {
    root.dataset.theme = option.dataset.color;
    markTheme();
    save("theme", root.dataset.theme);
    themes.open = false;
    themes.querySelector("summary").focus();
  };
}

function resize(width) {
  const value = Math.round(Math.max(240, Math.min(width, innerWidth * .42, 520)));
  root.style.setProperty("--width", value + "px");
  split.setAttribute("aria-valuenow", value);
}
split.onpointerdown = e => split.setPointerCapture(e.pointerId);
split.onpointermove = e => {
  if (split.hasPointerCapture(e.pointerId)) resize(e.clientX);
};
split.onlostpointercapture = () => save("sidebarWidth", sidebar.offsetWidth);
split.onkeydown = e => {
  if (!["ArrowLeft", "ArrowRight"].includes(e.key)) return;
  e.preventDefault();
  resize(sidebar.offsetWidth + (e.key === "ArrowLeft" ? -16 : 16));
  save("sidebarWidth", sidebar.offsetWidth);
};

const canonical = document.querySelector('link[rel="canonical"]');
const sections = [...sidebar.querySelectorAll("nav a")].map(link =>
  [link, document.getElementById(decodeURIComponent(link.hash.slice(1)))]
).filter(([, heading]) => heading);
for (const [link] of sections) {
  link.href = new URL(canonical.href).pathname + link.hash;
}
let active;
function trackHeading() {
  const atEnd = scrollY > 0 && scrollY + innerHeight >= root.scrollHeight - 2;
  const current = sections.findLast(([, heading]) => atEnd || heading.getBoundingClientRect().top <= 110)?.[0];
  if (active === current) return;
  active?.removeAttribute("aria-current");
  active = current;
  if (active) {
    active.setAttribute("aria-current", "location");
    const rect = active.getBoundingClientRect();
    if (rect.bottom > innerHeight || rect.top < 0) sidebar.scrollTop += rect.top - innerHeight / 2;
  }
}
addEventListener("scroll", trackHeading, { passive: true });
addEventListener("resize", trackHeading);
addEventListener("load", trackHeading);
const selected = sidebar.querySelector('[aria-current="page"]');
if (selected && selected.offsetTop > sidebar.clientHeight) sidebar.scrollTop = selected.offsetTop - 100;

for (const block of document.querySelectorAll("article pre")) {
  if (!block.closest(".highlight")) {
    const wrapper = document.createElement("div");
    wrapper.className = "highlight";
    block.before(wrapper);
    wrapper.append(block);
  }
  const button = document.createElement("button");
  button.className = "copy";
  button.textContent = "复制";
  button.onclick = async () => {
    try {
      await navigator.clipboard.writeText(block.querySelector("code").textContent);
      button.textContent = "已复制";
    } catch { button.textContent = "请手动复制"; }
    setTimeout(() => button.textContent = "复制", 1600);
  };
  block.before(button);
}
