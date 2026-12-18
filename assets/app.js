"use strict";

const games = [
  { name: "梁山争渡", href: "shuihu/game.html", image: "assets/images/liangshan-cover.svg", alt: "梁山争渡，水泊月夜与三张人物牌", key: "liangshan", description: "水浒策略卡牌，三路布阵争旗", tags: ["策略卡牌", "水浒人物", "三路布阵"] },
  { name: "回声庭院", href: "echo-garden/index.html", image: "assets/images/echo-cover.svg", alt: "回声庭院：角色与影子配合开启机关", key: "echo", description: "录制回声，穿过火线，借风越过缺口", tags: ["路线解谜", "十八关", "触屏可玩"] },
  { name: "象棋", href: "chess/index.html", image: "assets/images/chess-cover.svg", key: "chess", description: "盲棋、技能挑战、练习与沙盘推演", tags: ["盲棋", "练习指导", "沙盘推演"] },
  { name: "贪吃蛇", href: "gameGPT/neon-serpent/dist/index.html", image: "assets/images/snake-cover.svg", key: "snake", description: "随机强化、连击冲刺与触屏操作", tags: ["随机强化", "连击冲刺", "触屏可玩"] }
];

document.querySelectorAll("[data-game-count]").forEach(label => { label.textContent = `${games.length} 款游戏`; });

function icon(name, className = "icon") {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("class", className);
  svg.setAttribute("aria-hidden", "true");
  const use = document.createElementNS(svg.namespaceURI, "use");
  use.setAttribute("href", `#i-${name}`);
  svg.append(use);
  return svg;
}

for (const list of document.querySelectorAll("[data-game-list]")) {
  for (const game of games) {
    const article = document.createElement("article");
    article.className = "game-card";
    const picture = document.createElement("a");
    picture.className = `game-picture game-picture-${game.key}`;
    picture.href = game.href;
    picture.dataset.gameTitle = game.name;
    picture.setAttribute("aria-label", `打开${game.name}`);
    const img = new Image();
    img.src = game.image;
    img.alt = game.alt || (game.name === "象棋" ? "中国象棋封面：楚河棋盘上的红黑棋子" : "贪吃蛇封面：深蓝赛场上的绿色蛇与食物");
    img.width = game.key === "chess" ? 1000 : 1200;
    img.height = 900;
    img.loading = "lazy";
    picture.append(img);
    if (game.key === "liangshan") picture.append(document.createElement("span"));
    const caption = document.createElement("div");
    caption.className = "game-caption";
    const text = document.createElement("div");
    const heading = document.createElement(list.dataset.gameList === "full" ? "h2" : "h3");
    heading.textContent = game.name;
    const description = document.createElement("p");
    description.textContent = game.description;
    text.append(heading, description);
    const play = document.createElement("a");
    play.href = game.href;
    play.className = "text-link";
    play.dataset.gameTitle = game.name;
    play.textContent = "开始游戏";
    play.setAttribute("aria-label", `开始${game.name}`);
    caption.append(text, play);
    article.append(picture, caption);
    list.append(article);
  }
}

document.addEventListener("click", event => {
  const link = event.target.closest?.("a[data-game-title]");
  if (!link || event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || !window.BlogPageTransition?.navigate) return;
  event.preventDefault();
  window.BlogPageTransition.navigate(link.href, link.dataset.gameTitle);
});

const pages = [...document.querySelectorAll("[data-page]")];
const nav = document.querySelector("#site-nav");
const menu = document.querySelector(".menu-toggle");
const titles = { home: "首页", resources: "资料仓库", games: "自制游戏", posts: "帖子", notes: "随笔", about: "关于" };
let previousPage;
function closeMenu() { nav.classList.remove("is-open"); menu.setAttribute("aria-expanded", "false"); menu.setAttribute("aria-label", "展开导航"); }
function route() {
  const { page: pageName, id: postId, section, params } = BlogPosts.parseRoute(location.hash);
  let current = pageName || "home";
  if (!Object.hasOwn(titles, current)) { current = "home"; history.replaceState(null, "", "#home"); }
  for (const page of pages) page.hidden = page.dataset.page !== current;
  for (const link of nav.querySelectorAll("a")) {
    if (link.hash === `#${current}`) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
  document.title = current === "home" ? "万不言的博客" : `${titles[current]} | 万不言的博客`;
  if (current === "posts") window.renderBlogPosts(postId, section, params);
  closeMenu();
  const routeKey = current + (current === "posts" && postId ? "/" + postId : "");
  if (previousPage && previousPage !== routeKey) { window.scrollTo({ top: 0, behavior: "instant" }); document.querySelector("#main").focus({ preventScroll: true }); }
  previousPage = routeKey;
}
menu.addEventListener("click", () => {
  const open = menu.getAttribute("aria-expanded") !== "true";
  nav.classList.toggle("is-open", open);
  menu.setAttribute("aria-expanded", String(open));
  menu.setAttribute("aria-label", open ? "收起导航" : "展开导航");
});
document.addEventListener("keydown", (event) => { if (event.key === "Escape" && menu.getAttribute("aria-expanded") === "true") { closeMenu(); menu.focus(); } });
window.addEventListener("hashchange", route);
route();
