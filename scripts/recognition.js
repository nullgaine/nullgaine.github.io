// Fictional event only. No credentials or access permissions are stored.
window.cityRecognition = (() => {
  const key = "city.recognition.v1";
  let fallback;
  function read() {
    let record = fallback;
    try { record = JSON.parse(localStorage.getItem(key)) || fallback; } catch {}
    if (record?.until > Date.now()) return record;
    if (record) clear();
    return { count: 0, pending: false };
  }
  function save(record) {
    fallback = record;
    try { localStorage.setItem(key, JSON.stringify(record)); fallback = undefined; } catch {}
  }
  function clear() {
    fallback = undefined;
    try { localStorage.removeItem(key); } catch {}
  }
  return {
    fail() {
      const count = Math.min(4, read().count + 1);
      if (count >= 2) window.cityVisit?.encountered();
      save({ count, pending: count >= 3, until: Date.now() + 86400000 });
      return count;
    },
    success() {
      const record = read();
      if (record.pending) save({ ...record, count: 0 });
      else clear();
    },
    consume() {
      const record = read();
      if (!record.pending) return false;
      save({ ...record, pending: false });
      return true;
    }
  };
})();
