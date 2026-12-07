(() => {
  if (window.__xCleanerLoaded) return;
  window.__xCleanerLoaded = true;

  const DEFAULTS = {
    running: false,
    delTweets: true,      // حذف توییت‌ها و ریپلای‌ها
    undoReposts: true,    // لغو ریپست‌ها
    delay: 1200,          // تأخیر بین هر عملیات (میلی‌ثانیه)
    username: "",
    deleted: 0,
    unreposted: 0,
    failed: 0,
    failStreak: 0,
    backoffCycles: 0,
    emptyChecks: 0,
    status: "آماده"
  };

  // متن گزینه‌ی Delete در زبان‌های مختلف
  const DELETE_RE =
    /^(delete|حذف|supprimer|löschen|eliminar|elimina|excluir|удалить|sil|削除|삭제|删除|刪除|verwijderen|usuń|διαγραφή|hapus|xóa|ลบ)/i;

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const api = globalThis.browser?.runtime ? globalThis.browser : globalThis.chrome;
  const get = () => api.storage.local.get(DEFAULTS);
  const set = (o) => api.storage.local.set(o);

  async function waitFor(fn, timeout = 5000, interval = 100) {
    const start = Date.now();
    while (Date.now() - start < timeout) {
      const v = fn();
      if (v) return v;
      await sleep(interval);
    }
    return null;
  }

  const articles = () =>
    [...document.querySelectorAll('article[data-testid="tweet"]')];

  async function resolveUser(s) {
    if (s.username) return s.username.replace(/^@/, "").trim();
    const link = await waitFor(
      () => document.querySelector('a[data-testid="AppTabBar_Profile_Link"]'),
      10000
    );
    if (!link) return null;
    return link.getAttribute("href").split("/")[1] || null;
  }

  function isOwn(article, user) {
    const link = article.querySelector('[data-testid="User-Name"] a[href^="/"]');
    if (!link) return false;
    const h = link.getAttribute("href").split("/")[1] || "";
    return h.toLowerCase() === user.toLowerCase();
  }

  function findCandidate(user, s) {
    for (const a of articles()) {
      if (a.dataset.xcSkip) continue;
      if (isOwn(a, user)) {
        if (s.delTweets) return { a, type: "delete" };
      } else if (
        s.undoReposts &&
        a.querySelector('[data-testid="socialContext"]') &&
        a.querySelector('[data-testid="unretweet"]')
      ) {
        return { a, type: "unrepost" };
      }
    }
    return null;
  }

  function closeOverlays() {
    document.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", code: "Escape", bubbles: true })
    );
  }

  async function deleteTweet(a) {
    a.scrollIntoView({ block: "center" });
    await sleep(300);
    const caret = a.querySelector('[data-testid="caret"]');
    if (!caret) return false;
    caret.click();

    const menu = await waitFor(() => document.querySelector('[role="menu"]'), 3000);
    if (!menu) return false;
    const items = [...menu.querySelectorAll('[role="menuitem"]')];
    const item = items.find((i) => DELETE_RE.test(i.innerText.trim())) || items[0];
    if (!item) { closeOverlays(); return false; }
    item.click();

    const confirmBtn = await waitFor(
      () => document.querySelector('[data-testid="confirmationSheetConfirm"]'),
      3000
    );
    if (!confirmBtn) { closeOverlays(); return false; }
    confirmBtn.click();

    return !!(await waitFor(() => !a.isConnected, 8000));
  }

  async function undoRepost(a) {
    a.scrollIntoView({ block: "center" });
    await sleep(300);
    const btn = a.querySelector('[data-testid="unretweet"]');
    if (!btn) return false;
    btn.click();
    const confirmBtn = await waitFor(
      () => document.querySelector('[data-testid="unretweetConfirm"]'),
      3000
    );
    if (!confirmBtn) { closeOverlays(); return false; }
    confirmBtn.click();
    await sleep(800);
    return !!(await waitFor(
      () => !a.isConnected || !a.querySelector('[data-testid="unretweet"]'),
      6000
    ));
  }

  // اسکرول تا وقتی که مورد جدیدی پیدا شود یا صفحه تمام شود
  async function scrollUntil(check) {
    let lastHeight = -1;
    let sameCount = 0;
    for (let i = 0; i < 60; i++) {
      window.scrollTo(0, document.documentElement.scrollHeight);
      await sleep(1500);
      if (check()) return true;
      const h = document.documentElement.scrollHeight;
      if (h === lastHeight) {
        if (++sameCount >= 3) return false;
      } else {
        sameCount = 0;
        lastHeight = h;
      }
      const c = await get();
      if (!c.running) return false;
    }
    return false;
  }

  async function finish(msg) {
    await set({ running: false, status: msg });
  }

  let looping = false;

  async function loop() {
    if (looping) return;
    looping = true;
    try {
      while (true) {
        const s = await get();
        if (!s.running) break;

        const user = await resolveUser(s);
        if (!user) {
          await finish("نام کاربری شناسایی نشد؛ آن را در پاپ‌آپ وارد کنید.");
          break;
        }

        const target = `/${user}/with_replies`;
        if (location.pathname.toLowerCase().replace(/\/$/, "") !== target.toLowerCase()) {
          await set({ status: "در حال رفتن به صفحه‌ی پروفایل…" });
          location.assign(target);
          return;
        }

        await waitFor(() => articles().length > 0, 10000);

        let cand = findCandidate(user, s);
        if (!cand) {
          await set({ status: "در حال جست‌وجوی پست‌های بیشتر…" });
          const found = await scrollUntil(() => !!findCandidate(user, s));
          const cur = await get();
          if (!cur.running) break;
          if (found) continue;
          if (cur.emptyChecks < 1) {
            await set({ emptyChecks: cur.emptyChecks + 1, status: "بررسی نهایی…" });
            location.reload();
            return;
          }
          await finish("تمام شد ✅ پست دیگری پیدا نشد.");
          break;
        }

        await set({
          status: cand.type === "delete" ? "در حال حذف پست…" : "در حال لغو ریپست…"
        });

        let ok = false;
        try {
          ok = cand.type === "delete"
            ? await deleteTweet(cand.a)
            : await undoRepost(cand.a);
        } catch (e) {
          console.warn("[X Cleaner]", e);
        }

        const cur = await get();
        if (ok) {
          const key = cand.type === "delete" ? "deleted" : "unreposted";
          await set({
            [key]: cur[key] + 1,
            failStreak: 0,
            backoffCycles: 0,
            emptyChecks: 0
          });
        } else {
          cand.a.dataset.xcSkip = "1";
          const streak = cur.failStreak + 1;
          await set({ failed: cur.failed + 1, failStreak: streak });

          if (streak >= 3) {
            // احتمالاً محدودیت نرخ (Rate limit) → استراحت با افزایش تدریجی
            if (cur.backoffCycles >= 5) {
              await finish(
                "چند بار پشت‌سرهم ناموفق بود؛ احتمالاً X موقتاً محدودیت اعمال کرده. چند ساعت بعد دوباره امتحان کنید."
              );
              break;
            }
            const wait = Math.min(30 * 2 ** cur.backoffCycles, 600);
            await set({ backoffCycles: cur.backoffCycles + 1, failStreak: 0 });
            for (let t = wait; t > 0; t--) {
              const c = await get();
              if (!c.running) break;
              await set({ status: `استراحت به‌علت خطا/محدودیت: ${t} ثانیه` });
              await sleep(1000);
            }
            const c = await get();
            if (!c.running) break;
            location.reload();
            return;
          }
        }

        await sleep(s.delay + Math.random() * 400);
      }
    } finally {
      looping = false;
    }
  }

  api.storage.onChanged.addListener((changes, area) => {
    if (area === "local" && changes.running && changes.running.newValue === true) {
      loop();
    }
  });

  get().then((s) => {
    if (s.running) loop();
  });
})();
