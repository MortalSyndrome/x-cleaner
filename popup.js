const api = globalThis.browser?.runtime ? globalThis.browser : globalThis.chrome;
const $ = (id) => document.getElementById(id);

const DEFAULTS = {
  running: false, delTweets: true, undoReposts: true, delay: 1200,
  username: "", deleted: 0, unreposted: 0, failed: 0, status: "آماده"
};

const ICON_INFO = "M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z";
const ICON_SYNC = "M12 4V1L8 5l4 4V6c3.31 0 6 2.69 6 6 0 1.01-.25 1.97-.7 2.8l1.46 1.46C19.54 15.03 20 13.57 20 12c0-4.42-3.58-8-8-8zm0 14c-3.31 0-6-2.69-6-6 0-1.01.25-1.97.7-2.8L5.24 7.74C4.46 8.97 4 10.43 4 12c0 4.42 3.58 8 8 8v3l4-4-4-4v3z";

function updateSlider() {
  const el = $("delay");
  const pct = ((el.value - el.min) / (el.max - el.min)) * 100;
  el.style.setProperty("--fill", pct + "%");
  $("delayVal").textContent = el.value + " ms";
}

function render(s) {
  $("deleted").textContent = s.deleted;
  $("unreposted").textContent = s.unreposted;
  $("failed").textContent = s.failed;
  $("status").textContent = s.status;
  $("start").disabled = s.running;
  $("stop").disabled = !s.running;
  $("progress").classList.toggle("active", s.running);
  $("statusBox").classList.toggle("running", s.running);
  $("statusIcon").firstElementChild.setAttribute("d", s.running ? ICON_SYNC : ICON_INFO);
  for (const id of ["delTweets", "undoReposts", "username", "delay"]) {
    $(id).disabled = s.running;
  }
}

async function init() {
  const s = await api.storage.local.get(DEFAULTS);
  $("delTweets").checked = s.delTweets;
  $("undoReposts").checked = s.undoReposts;
  $("username").value = s.username;
  $("delay").value = s.delay;
  updateSlider();
  render(s);
}

api.storage.onChanged.addListener(async (_c, area) => {
  if (area === "local") render(await api.storage.local.get(DEFAULTS));
});

$("delay").addEventListener("input", updateSlider);

// Ripple effect for buttons
document.addEventListener("pointerdown", (e) => {
  const btn = e.target.closest(".btn");
  if (!btn || btn.disabled) return;
  const r = btn.getBoundingClientRect();
  const size = Math.max(r.width, r.height) * 2;
  const span = document.createElement("span");
  span.className = "ripple";
  span.style.width = span.style.height = size + "px";
  span.style.left = e.clientX - r.left - size / 2 + "px";
  span.style.top = e.clientY - r.top - size / 2 + "px";
  btn.appendChild(span);
  span.addEventListener("animationend", () => span.remove());
});

// Confirm dialog
const openDialog = () => $("scrim").classList.add("open");
const closeDialog = () => $("scrim").classList.remove("open");
$("start").addEventListener("click", openDialog);
$("dCancel").addEventListener("click", closeDialog);
$("scrim").addEventListener("click", (e) => { if (e.target === $("scrim")) closeDialog(); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeDialog(); });

$("dOk").addEventListener("click", async () => {
  closeDialog();

  const [tab] = await api.tabs.query({ active: true, currentWindow: true });
  const onX = /^https:\/\/(x|twitter)\.com\//.test(tab?.url || "");

  await api.storage.local.set({
    delTweets: $("delTweets").checked,
    undoReposts: $("undoReposts").checked,
    username: $("username").value.replace(/^@/, "").trim(),
    delay: Math.max(500, parseInt($("delay").value, 10) || 1200),
    deleted: 0, unreposted: 0, failed: 0,
    failStreak: 0, backoffCycles: 0, emptyChecks: 0,
    status: "در حال شروع…",
    running: true
  });

  if (onX) {
    try {
      await api.scripting.executeScript({ target: { tabId: tab.id }, files: ["content.js"] });
    } catch (e) { /* already loaded */ }
  } else {
    await api.tabs.update(tab.id, { url: "https://x.com/home" });
  }
});

$("stop").addEventListener("click", async () => {
  await api.storage.local.set({ running: false, status: "متوقف شد." });
});

init();
