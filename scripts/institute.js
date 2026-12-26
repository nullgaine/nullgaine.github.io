(() => {
  const field = document.getElementById("q");
  const badge = document.getElementById("lost-record");
  const dialog = document.createElement("dialog");
  dialog.id = "institute-question";
  dialog.setAttribute("aria-labelledby", "institute-message");
  dialog.innerHTML = `
    <p id="institute-message" aria-live="polite"></p>
    <div class="choices">
      <button type="button" class="btn" data-yes>はい</button>
      <button type="button" class="btn" data-no autofocus>いいえ</button>
      <a href="/record020" hidden>文字化けした記録</a>
      <button type="button" class="btn" data-close hidden>閉じる</button>
    </div>`;
  const style = document.createElement("style");
  style.textContent = `
    #lost-record {cursor:pointer}
    #institute-question {box-sizing:border-box;width:min(92vw,28rem);padding:1.4rem;border:1px solid #897676;background:#fffaf6;color:#311f24;text-align:center}
    #institute-question::backdrop {background:#16091099}
    #institute-question p {margin:0 0 1.3rem;font:600 18px/1.7 sans-serif;overflow-wrap:anywhere}
    #institute-question.distorted {background:#20191c;color:#ff99b2;border-color:#c66}
    #institute-question.distorted p {font-family:monospace;text-shadow:1px 0 #940018,-1px 0 #28747f}
    #institute-question .choices {display:flex;justify-content:center;align-items:center;gap:1rem;flex-wrap:wrap}
    #institute-question [hidden] {display:none}
    #institute-question a {color:#ff99b2}
    #institute-question button {min-width:5rem;min-height:44px;cursor:pointer}
  `;
  document.head.append(style);
  document.body.append(dialog);
  const message = dialog.querySelector("p");
  const yes = dialog.querySelector("[data-yes]");
  const no = dialog.querySelector("[data-no]");
  const close = dialog.querySelector("[data-close]");
  const record = dialog.querySelector("a");
  function render(answered) {
    dialog.classList.toggle("distorted", answered);
    message.textContent = answered ? "譛ｬ蠖薙↓?".repeat(15) : "この言葉について知っていますか";
    yes.hidden = no.hidden = answered;
    close.hidden = !answered;
    record.hidden = !answered || !badge?.querySelector('a[href="/record020"]');
  }
  function ask() {
    if (dialog.open) return;
    render(false);
    dialog.showModal();
  }
  window.askInstitute = value => {
    if (value.trim() !== "生体情報再構築研究所") return false;
    ask();
    return true;
  };
  yes.onclick = () => { render(true); close.focus(); };
  no.onclick = close.onclick = () => dialog.close();
  field.addEventListener("input", e => {
    if (!e.isComposing) window.askInstitute(field.value);
  });
  field.addEventListener("compositionend", () => window.askInstitute(field.value));
  if (badge) {
    badge.addEventListener("click", e => { e.preventDefault(); ask(); });
    badge.addEventListener("keydown", e => {
      if (e.target === badge && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        ask();
      }
    });
    // Once unlocked, the nested link supplies keyboard focus instead.
    const sync = () => {
      if (badge.firstElementChild) {
        badge.removeAttribute("role");
        badge.removeAttribute("tabindex");
      } else {
        badge.setAttribute("role", "button");
        badge.tabIndex = 0;
      }
    };
    sync();
    new MutationObserver(sync).observe(badge, {childList:true});
  }
})();
