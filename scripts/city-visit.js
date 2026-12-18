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
  window.cityVisit = {
    nightArrival,
    encountered() { if (!preview) write("seen", 1); },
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
  function welcome() {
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
    document.body.append(greeting);
    greeting.textContent = "おかえりなさい";
    timer = setTimeout(dismiss, 15000);
  }
  function visit() {
    const now = Date.now();
    if (hospital && nightCall(now)) {
      location.replace("/weather#night-call");
      return;
    }
    const last = Number(read("last"));
    write("last", now);
    if (last > 0 && now - last >= 30 * 86400000) welcome();
  }
  window.addEventListener("pagehide", dismiss);
  window.addEventListener("pageshow", event => { if (event.persisted) visit(); });
  if (document.prerendering) document.addEventListener("prerenderingchange", visit, { once:true });
  else visit();
})();
