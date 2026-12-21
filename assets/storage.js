function localRecords(key) {
  let failed = false;
  function warn() {
    failed = true;
    document.getElementById('warning').hidden = false;
  }
  return {
    read() {
      try {
        return JSON.parse(localStorage.getItem(key));
      } catch { warn(); return null; }
    },
    save(value) {
      try {
        localStorage.setItem(key, JSON.stringify(value));
        return true;
      } catch { warn(); return false; }
    },
    erase() {
      try {
        localStorage.removeItem(key);
        return true;
      } catch { warn(); return false; }
    },
    get failed() { return failed; }
  };
}
