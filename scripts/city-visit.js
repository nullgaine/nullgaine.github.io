(() => {
  "use strict";
  if (window.cityVisit || window.top !== window) return;
  const key = "city.visit.";
  function read(name) {
    try { return localStorage.getItem(key + name); } catch { return null; }
  }
  function write(name, value) {
    try { localStorage.setItem(key + name, String(value)); } catch {}
  }

  const hospital = document.body.classList.contains("hospital-main-page");
  const weather = /^\/weather(?:\.html)?\/?$/.test(location.pathname);
  const preview = weather && new URLSearchParams(location.search).has("preview");
  const nightArrival = weather && !preview && location.hash === "#night-call";
  if (nightArrival) history.replaceState(history.state, "", location.pathname + location.search);
  const day = 86400000;
  const jst = now => new Date(now + 9 * 3600000);
  const late = now => [2,3,4].includes(jst(now).getUTCHours());
  function increment(name) {
    const value = (Number(read(name)) || 0) + 1;
    write(name, value);
    return value;
  }

  // One encounter per weather screen, even when several effects overlap.
  let weatherSeen = false;
  function encounter() {
    if (preview || (weather && weatherSeen)) return;
    write("seen", 1);
    const n = increment("glitches");
    const warnings = {1:"予期せぬエラーが発生しました。",5:"またですか？",10:"慣れてきましたか？",20:"もう読めますよね？"};
    const messages = [];
    if (warnings[n]) messages.push(warnings[n]);
    if (weather) {
      weatherSeen = true;
      if (increment("weather") === 5) messages.push("いつもの天気です");
    }
    if (messages.length) notice(messages.join("\n"), Math.max(3500, 8500 - n * 250));
  }

  function unlock() {
    const badge = document.getElementById("lost-record");
    if (!badge || Number(read("glitches")) < 20 || badge.firstElementChild) return;
    const link = document.createElement("a");
    link.href = "/record020";
    link.textContent = badge.textContent;
    link.setAttribute("aria-label", "文字化けした記録");
    badge.replaceChildren(link);
  }

  function repeat(name, message) {
    if (increment(name) === 4) notice(message);
  }
  function idle(active, message, root) {
    let timer;
    let shown = false;
    function reset() {
      clearTimeout(timer);
      if (!active()) shown = false;
      if (shown || document.hidden || !active()) return;
      const now = jst(Date.now());
      const untilNight = !root && now.getUTCHours() < 2
        ? 7200000 - now.getTime() % day : 0;
      timer = setTimeout(() => {
        if (document.hidden || !active()) return;
        shown = true;
        if (!root && !late(Date.now())) return;
        notice(message);
      }, 30000 + untilNight);
    }
    for (const event of ["pointerdown","pointermove","keydown","input","scroll","wheel","touchmove","visibilitychange"])
      document.addEventListener(event, reset, {capture:true, passive:true});
    if (root) new MutationObserver(reset).observe(root, {
      attributes:true, subtree:true, attributeFilter:["open","hidden"]
    });
    window.addEventListener("pagehide", () => clearTimeout(timer));
    window.addEventListener("pageshow", reset);
    reset();
  }
  function install() {
    if (hospital) {
      unlock();
      window.addEventListener("storage", unlock);
    }
    if (/^\/schedule(?:\.html)?\/?$/.test(location.pathname))
      idle(() => true, "次の診察予定を追加しました");
    const gate = document.querySelector("dialog#access");
    if (gate) {
      idle(() => gate.open && !gate.querySelector("#access-form")?.hidden,
        "代わりに入力しましょうか？", gate);
      gate.addEventListener("close", dismiss);
    }
    if (document.querySelector("[data-image-lightbox]"))
      document.addEventListener("click", event => {
        const src = event.target.closest?.("[data-image-src]")?.dataset.imageSrc;
        if (src) repeat("image." + src, "よく覚えていらっしゃいますね");
      });
  }
  window.cityVisit = {
    nightArrival,
    encountered: encounter,
    place(id) { repeat("place." + id, "そこにはもう誰もいません"); },
    glitchChance() { return read("seen") === "1" ? 1 / 48 : 1 / 64; }
  };
  if (preview) return;

  function nightCall(now) {
    // 02:00–04:59 JST, once per calendar day across tabs.
    const jst = new Date(now + 9 * 3600000);
    if (jst.getUTCHours() < 2 || jst.getUTCHours() >= 5) return false;
    const date = jst.toISOString().slice(0, 10);
    const [last, count] = (read("night") || "").split("/");
    const visits = last === date ? Number(count) || 0 : 0;
    if (visits >= 3) return false;
    write("night", date + "/" + (visits + 1));
    return visits === 2;
  }

  let greeting;
  let timer;
  function dismiss() {
    clearTimeout(timer);
    greeting?.remove();
  }
  function notice(message, duration = 8000) {
    if (greeting?.isConnected && !greeting.textContent.includes(message) && greeting.parentNode === (document.querySelector("dialog[open]") || document.body)) {
      message = greeting.textContent + "\n" + message;
    }
    dismiss();
    greeting = document.createElement("div");
    greeting.lang = "ja";
    greeting.setAttribute("role", "status");
    greeting.style.cssText = `
      all:initial; position:fixed; z-index:2147483647; pointer-events:none;
      top:clamp(16px,12vh,110px); left:50%; transform:translateX(-50%);
      box-sizing:border-box; width:max-content; max-width:96vw; text-align:center;
      font:600 clamp(18px,4.8vw,30px)/1.6 "Yu Gothic","Meiryo",sans-serif;
      padding:.65em 1.15em; letter-spacing:.08em; color:#821739;
      background:#fff6f8; border:1px solid #cd869c; box-shadow:0 5px 26px #68233a26;`;
    greeting.style.whiteSpace = "pre-line";
    (document.querySelector("dialog[open]") || document.body).append(greeting);
    greeting.textContent = message;
    timer = setTimeout(dismiss, duration);
  }
  function visit() {
    const now = Date.now();
    const date = jst(now).toISOString().slice(0,10);
    if (read("date") !== date) {
      write("date", date);
      if (increment("days") === 365) write("anniversary", 1);
    }
    if (hospital && increment("hospital") === 100) write("reception", 1);
    if (hospital && nightCall(now)) {
      location.replace("/weather#night-call");
      return;
    }
    const last = Number(read("last"));
    write("last", now);
    const lines = [];
    if (last > 0 && now - last >= 30 * day) lines.push("おかえりなさい");
    if (read("anniversary") === "1") {
      lines.push("入院一周年、おめでとうございます");
      write("anniversary", 0);
    }
    if (read("reception") === "1") {
      lines.push("もう受付は必要ありませんね");
      write("reception", 0);
    }
    if (lines.length) notice(lines.join("\n"), 15000);
  }
  install();
  window.addEventListener("pagehide", dismiss);
  window.addEventListener("pageshow", event => { if (event.persisted) { unlock(); visit(); } });
  if (document.prerendering) document.addEventListener("prerenderingchange", visit, { once:true });
  else visit();
})();
