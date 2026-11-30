"use strict";
(() => {
  let allowed = false;
  try { allowed = window.self === window.top; } catch {}
  window.BlogFrameGuard = Object.freeze({ allowed });
  if (allowed) document.getElementById("blog-frame-gate")?.remove();
  else window.stop();
})();
