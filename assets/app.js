/* === CLEAN ACCOUNT PANEL TOGGLE === */
document.addEventListener("click", function (e) {
  var btn = e.target.closest("#dr-account-toggle, [data-account-toggle], button[aria-controls='account-auth-bar']");
  if (!btn) return;
  var bar = document.getElementById("account-auth-bar");
  if (!bar) return;

  e.preventDefault();
  e.stopImmediatePropagation();

  var isHiddenNow =
    bar.classList.contains("is-collapsed") ||
    bar.classList.contains("hidden") ||
    bar.hasAttribute("hidden") ||
    window.getComputedStyle(bar).display === "none";

  if (isHiddenNow) {
    bar.classList.remove("is-collapsed", "hidden");
    bar.removeAttribute("hidden");
    bar.style.setProperty("display", "block", "important");
    bar.style.setProperty("visibility", "visible", "important");
    bar.style.setProperty("opacity", "1", "important");
    btn.setAttribute("aria-expanded", "true");
    bar.scrollIntoView({ behavior: "smooth", block: "nearest" });

    var inp = document.getElementById("auth-handle-input") || bar.querySelector("input");
    if (inp) {
      inp.classList.remove("hidden");
      inp.removeAttribute("hidden");
      inp.style.setProperty("display", "inline-block", "important");
      setTimeout(function () { inp.focus(); }, 80);
    }
  } else {
    bar.classList.add("is-collapsed");
    bar.style.setProperty("display", "none", "important");
    btn.setAttribute("aria-expanded", "false");
  }
}, true);


/* === DIRECT ACCOUNT TOGGLE UNLOCK === */
document.addEventListener("click", function (e) {
  var btn = e.target.closest("#dr-account-toggle, [data-account-toggle], button[aria-controls='account-auth-bar']");
  if (!btn) return;
  var bar = document.getElementById("account-auth-bar");
  if (!bar) return;
  bar.classList.remove("is-collapsed", "hidden");
  bar.classList.add("is-force-open", "is-open");
  bar.removeAttribute("hidden");
  bar.style.setProperty("display", "block", "important");
  var inp = document.getElementById("auth-handle-input") || bar.querySelector("input");
  if (inp) {
    inp.classList.remove("hidden");
    inp.removeAttribute("hidden");
    inp.style.setProperty("display", "inline-block", "important");
    setTimeout(function () { inp.focus(); }, 60);
  }
}, false);



(function () {
  const STORAGE_KEY = "dirumah_progress_v2";
  const LEGACY_KEY = "dirumah_progress_v1";
  const ACCOUNTS_KEY = "dirumah_accounts_v1";
  const SESSION_KEY = "dirumah_active_handle_v1";
  const REQUESTS_KEY = "dirumah_material_requests_v1";
  const THEME_KEY = "dirumah_theme_v1";
  const TOKEN_KEY = "dirumah_active_token_v1";
  const GSHEET_API_URL = "URL_WEB_APP_TERBARU";

  function getActiveToken() {
    try { return localStorage.getItem(TOKEN_KEY) || ""; } catch (e) { return ""; }
  }

  function setActiveToken(tok) {
    try {
      if (tok) localStorage.setItem(TOKEN_KEY, tok);
      else localStorage.removeItem(TOKEN_KEY);
    } catch (e) {}
  }

  async function callGsheetApi(payload) {
    const res = await fetch(GSHEET_API_URL, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload)
    });
    const text = await res.text();
    const parsed = safeJsonParse(text, null);
    if (!parsed) throw new Error("Respons server tidak valid.");
    return parsed;
  }

  function syncProgressToGsheet(handle, state) {
    const token = getActiveToken();
    if (!handle || !token || !GSHEET_API_URL) return;
    callGsheetApi({
      action: "save_progress",
      handle,
      token,
      progress: state
    }).catch(() => {});
  }

  function safeJsonParse(raw, fallback) {
    if (!raw || typeof raw !== "string") return fallback;
    try {
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" ? parsed : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function normalizeHandle(raw) {
    let h = String(raw || "").trim().toLowerCase().replace(/\s+/g, "");
    if (!h) return "";
    if (!h.startsWith("@")) h = "@" + h;
    h = "@" + h.slice(1).replace(/[^a-z0-9_.-]/g, "");
    return h.length > 1 ? h : "";
  }

  function simplePasswordDigest(pw) {
    const str = String(pw || "");
    let h1 = 0x811c9dc5;
    let h2 = 0x01000193;
    for (let i = 0; i < str.length; i++) {
      const ch = str.charCodeAt(i);
      h1 ^= ch;
      h1 = Math.imul(h1, 0x01000193) >>> 0;
      h2 = (Math.imul(h2, 31) + ch + i) >>> 0;
    }
    return `${h1.toString(16)}_${h2.toString(16)}_${str.length}`;
  }

  function loadAccounts() {
    const acc = safeJsonParse(localStorage.getItem(ACCOUNTS_KEY), null);
    return acc && typeof acc === "object" ? acc : {};
  }

  function saveAccounts(acc) {
    try { localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(acc)); } catch (e) {}
  }

  function getActiveHandle() {
    try {
      const h = normalizeHandle(localStorage.getItem(SESSION_KEY) || "");
      const acc = loadAccounts();
      const tok = getActiveToken();
      return h && (acc[h] || tok) ? h : "";
    } catch (e) {
      return "";
    }
  }

  function setActiveHandle(h) {
    try {
      if (h) localStorage.setItem(SESSION_KEY, h);
      else localStorage.removeItem(SESSION_KEY);
    } catch (e) {}
  }

  function loadState() {
    const activeHandle = getActiveHandle();
    const bucketKey = activeHandle ? `${STORAGE_KEY}__${activeHandle}` : STORAGE_KEY;
    const current = safeJsonParse(localStorage.getItem(bucketKey), null);
    if (current && current.schemaVersion === 2 && current.lessons) {
      return current;
    }
    if (!activeHandle) {
      const legacy = safeJsonParse(localStorage.getItem(LEGACY_KEY), null);
      const migrated = { schemaVersion: 2, lessons: {} };
      if (legacy && legacy.lessons && typeof legacy.lessons === "object") {
        Object.entries(legacy.lessons).forEach(([slug, rec]) => {
          if (rec && rec.posttest && rec.posttest.manual) {
            migrated.lessons[slug] = { completed: true, manual: true, updatedAt: new Date().toISOString() };
          } else {
            migrated.lessons[slug] = rec;
          }
        });
      }
      return migrated;
    }
    return { schemaVersion: 2, lessons: {} };
  }

  function saveState(state) {
    try {
      state.schemaVersion = 2;
      const activeHandle = getActiveHandle();
      const bucketKey = activeHandle ? `${STORAGE_KEY}__${activeHandle}` : STORAGE_KEY;
      localStorage.setItem(bucketKey, JSON.stringify(state));
      if (activeHandle) {
        syncProgressToGsheet(activeHandle, state);
      }
    } catch (e) {}
  }

  function initTheme() {
    const savedTheme = localStorage.getItem(THEME_KEY);
    if (savedTheme === "dark" || savedTheme === "light") {
      document.documentElement.setAttribute("data-theme", savedTheme);
    } else if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) {
      document.documentElement.setAttribute("data-theme", "dark");
    }

    const btn = document.getElementById("btn-theme-toggle");
    if (!btn) return;
    const syncLabel = () => {
      const isDark = document.documentElement.getAttribute("data-theme") === "dark";
      btn.textContent = isDark ? "☀️ Mode Terang" : "🌙 Mode Gelap";
    };
    syncLabel();
    btn.addEventListener("click", () => {
      const isDark = document.documentElement.getAttribute("data-theme") === "dark";
      const next = isDark ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", next);
      try { localStorage.setItem(THEME_KEY, next); } catch (e) {}
      syncLabel();
    });
  }

  function initBackToTop() {
    const btn = document.getElementById("btn-back-to-top");
    if (!btn) return;
    window.addEventListener("scroll", () => {
      if (window.scrollY > 360) btn.classList.add("visible");
      else btn.classList.remove("visible");
    }, { passive: true });
    btn.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
  }

  function sanitizeBasicHtml(str) {
    const tmp = document.createElement("div");
    tmp.innerHTML = String(str || "");
    tmp.querySelectorAll("script, iframe, object, embed, style").forEach((n) => n.remove());
    tmp.querySelectorAll("*").forEach((el) => {
      Array.from(el.attributes).forEach((attr) => {
        if (attr.name.toLowerCase().startsWith("on")) {
          el.removeAttribute(attr.name);
        }
      });
    });
    return tmp.innerHTML;
  }

  const BROTY_SVG = `
    <svg width="36" height="36" viewBox="0 0 64 64" fill="none" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
      <circle cx="32" cy="32" r="30" fill="#DCFCE7"/>
      <path d="M18 46C18 39 24 35 32 35C40 35 46 39 46 46V56H18V46Z" fill="#FFFFFF" stroke="#0F766E" stroke-width="2.5"/>
      <path d="M27 35L32 43L37 35" stroke="#0F766E" stroke-width="2.5" stroke-linecap="round"/>
      <circle cx="32" cy="24" r="11" fill="#FDE68A" stroke="#182230" stroke-width="2.2"/>
      <path d="M21 21C22 14 27 11 33 11C39 11 43 15 43 21C40 18 35 17 31 18C26 18 23 19 21 21Z" fill="#182230"/>
      <circle cx="28.5" cy="24" r="1.6" fill="#182230"/>
      <circle cx="35.5" cy="24" r="1.6" fill="#182230"/>
      <path d="M28.5 28.5C30 30.5 34 30.5 35.5 28.5" stroke="#182230" stroke-width="2" stroke-linecap="round"/>
      <circle cx="41" cy="43" r="3" fill="#0F766E"/>
      <path d="M36 37C39 38 41 40 41 43" stroke="#0F766E" stroke-width="2"/>
    </svg>
  `;

  function injectBrotyAvatars() {
    document.querySelectorAll(".broty-avatar").forEach((el) => {
      if (!el.innerHTML.trim()) {
        const img = document.createElement("img");
        img.src = "/images/Broty.png";
        img.alt = "Broty";
        img.style.cssText = "width:44px;height:44px;border-radius:50%;object-fit:cover;";
        img.addEventListener("error", () => {
          el.innerHTML = BROTY_SVG;
        });
        el.appendChild(img);
      }
    });
  }

  function hashSeed(seedStr) {
    let seed = 2166136261;
    for (let i = 0; i < seedStr.length; i++) {
      seed ^= seedStr.charCodeAt(i);
      seed = Math.imul(seed, 16777619) >>> 0;
    }
    return seed >>> 0;
  }

  function seededShuffle(arr, seedStr) {
    const copy = arr.slice();
    let seed = hashSeed(seedStr);
    for (let i = copy.length - 1; i > 0; i--) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const j = seed % (i + 1);
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function isLessonCompleted(rec) {
    if (!rec) return false;
    return Boolean(rec.completed || (rec.posttest && rec.posttest.submitted));
  }

  function getRealPosttestScore(rec) {
    if (rec && rec.posttest && rec.posttest.submitted && !rec.posttest.manual && typeof rec.posttest.score === "number") {
      return rec.posttest.score;
    }
    return null;
  }

  function getLessonStatusKey(rec) {
    if (getRealPosttestScore(rec) !== null || (rec && rec.completed)) return "done";
    if (rec && rec.pretest && rec.pretest.submitted) return "progress";
    return "todo";
  }

  function initAccountBar(onSessionChanged) {
    const bar = document.getElementById("account-auth-bar");
    if (!bar) return;

    const statusEl = document.getElementById("auth-status-label");
    const handleInput = document.getElementById("auth-handle-input");
    const pwInput = document.getElementById("auth-password-input");
    const loginBtn = document.getElementById("btn-auth-login");
    const registerBtn = document.getElementById("btn-auth-register");
    const logoutBtn = document.getElementById("btn-auth-logout");
    const msgEl = document.getElementById("auth-msg");

    function setMsg(text, isErr) {
      if (!msgEl) return;
      msgEl.textContent = text;
      msgEl.style.color = isErr ? "var(--danger)" : "var(--primary)";
    }

    function refreshAuthUI() {
      const active = getActiveHandle();
      if (active) {
        if (statusEl) { statusEl.textContent = active; if (statusEl.tagName === 'A') statusEl.setAttribute('href', '/raport.html'); }
        if (handleInput) handleInput.classList.add("hidden");
        if (pwInput) pwInput.classList.add("hidden");
        if (loginBtn) loginBtn.classList.add("hidden");
        if (registerBtn) registerBtn.classList.add("hidden");
        if (logoutBtn) logoutBtn.classList.remove("hidden");
      } else {
        if (statusEl) { statusEl.textContent = ""; statusEl.classList.add("hidden"); }
        if (handleInput) handleInput.classList.remove("hidden");
        if (pwInput) pwInput.classList.remove("hidden");
        if (loginBtn) loginBtn.classList.remove("hidden");
        if (registerBtn) registerBtn.classList.remove("hidden");
        if (logoutBtn) logoutBtn.classList.add("hidden");
      }
      window.dispatchEvent(new CustomEvent("dirumah:auth-changed"));
    }

    function setAuthBusy(busy) {
      if (loginBtn) loginBtn.disabled = busy;
      if (registerBtn) registerBtn.disabled = busy;
    }

    if (registerBtn) {
      registerBtn.addEventListener("click", async () => {
        const h = normalizeHandle(handleInput ? handleInput.value : "");
        const pw = pwInput ? pwInput.value : "";
        if (!h || h.length < 2) {
          setMsg("Masukkan handle @nama (minimal 2 karakter).", true);
          return;
        }
        if (pw.length < 4) {
          setMsg("Password minimal 4 karakter.", true);
          return;
        }
        setAuthBusy(true);
        setMsg("Mendaftarkan akun ke server...", false);
        try {
          const initProg = { schemaVersion: 2, lessons: {} };
          const resp = await callGsheetApi({
            action: "register",
            handle: h,
            password: pw,
            progress: initProg
          });
          if (!resp.ok) {
            setMsg(resp.error || "Gagal membuat akun.", true);
            return;
          }
          const acc = loadAccounts();
          acc[h] = { handle: h, pwHash: simplePasswordDigest(pw), createdAt: new Date().toISOString() };
          saveAccounts(acc);
          setActiveToken(resp.token || "");
          setActiveHandle(h);
          const remoteProg = resp.progress && resp.progress.lessons ? resp.progress : initProg;
          remoteProg.schemaVersion = 2;
          localStorage.setItem(`${STORAGE_KEY}__${h}`, JSON.stringify(remoteProg));
          if (pwInput) pwInput.value = "";
          setMsg(`Akun ${h} berhasil dibuat & tersinkronisasi!`, false);
          refreshAuthUI();
          if (typeof onSessionChanged === "function") onSessionChanged();
        } catch (err) {
          setMsg("Tidak dapat terhubung ke server. Periksa koneksi internetmu lalu coba lagi.", true);
        } finally {
          setAuthBusy(false);
        }
      });
    }

    if (loginBtn) {
      loginBtn.addEventListener("click", async () => {
        const h = normalizeHandle(handleInput ? handleInput.value : "");
        const pw = pwInput ? pwInput.value : "";
        if (!h) {
          setMsg("Masukkan handle @xxx terlebih dahulu.", true);
          return;
        }
        if (!pw) {
          setMsg("Masukkan password terlebih dahulu.", true);
          return;
        }
        setAuthBusy(true);
        setMsg("Memverifikasi akun...", false);
        try {
          const resp = await callGsheetApi({
            action: "login",
            handle: h,
            password: pw
          });
          if (!resp.ok) {
            setMsg(resp.error || "Login gagal: akun belum terdaftar atau password salah.", true);
            return;
          }
          const acc = loadAccounts();
          acc[h] = { handle: h, pwHash: simplePasswordDigest(pw), createdAt: new Date().toISOString() };
          saveAccounts(acc);
          setActiveToken(resp.token || "");
          setActiveHandle(h);
          const remoteProg = resp.progress && resp.progress.lessons ? resp.progress : { schemaVersion: 2, lessons: {} };
          remoteProg.schemaVersion = 2;
          localStorage.setItem(`${STORAGE_KEY}__${h}`, JSON.stringify(remoteProg));
          if (pwInput) pwInput.value = "";
          setMsg(`Berhasil masuk sebagai ${h}. Progres tersinkronisasi.`, false);
          refreshAuthUI();
          if (typeof onSessionChanged === "function") onSessionChanged();
        } catch (err) {
          setMsg("Tidak dapat terhubung ke server. Periksa koneksi internetmu lalu coba lagi.", true);
        } finally {
          setAuthBusy(false);
        }
      });
    }

    if (logoutBtn) {
      logoutBtn.addEventListener("click", () => {
        setActiveHandle("");
        setActiveToken("");
        setMsg("Keluar dari akun. Kamu kembali ke mode tamu.", false);
        refreshAuthUI();
        if (typeof onSessionChanged === "function") onSessionChanged();
      });
    }

    refreshAuthUI();
  }

  function initMaterialRequestForm() {
    const form = document.getElementById("material-request-form");
    if (!form) return;

    const listEl = document.getElementById("material-request-list");
    const statusEl = document.getElementById("req-status-msg");
    const moduleInput = document.getElementById("req-module");
    const topicInput = document.getElementById("req-topic");
    const noteInput = document.getElementById("req-note");

    function loadRequests() {
      const arr = safeJsonParse(localStorage.getItem(REQUESTS_KEY), []);
      return Array.isArray(arr) ? arr : [];
    }

    function saveRequests(arr) {
      try { localStorage.setItem(REQUESTS_KEY, JSON.stringify(arr.slice(0, 30))); } catch (e) {}
    }

    function renderRequests() {
      if (!listEl) return;
      const items = loadRequests();
      if (!items.length) {
        listEl.innerHTML = "";
        return;
      }
      listEl.innerHTML = items.map((it) => `
        <div class="req-item">
          <strong>${sanitizeBasicHtml(it.module || "Umum")}</strong> — ${sanitizeBasicHtml(it.topic)}
          <div style="font-size:0.78rem;color:var(--muted);margin-top:2px;">Oleh ${sanitizeBasicHtml(it.requester || "@anonim")} • ${sanitizeBasicHtml(it.date || "")}</div>
          ${it.note ? `<div style="margin-top:4px;">${sanitizeBasicHtml(it.note)}</div>` : ""}
        </div>
      `).join("");
    }

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const modVal = (moduleInput ? moduleInput.value : "").trim();
      const topVal = (topicInput ? topicInput.value : "").trim();
      const noteVal = (noteInput ? noteInput.value : "").trim();
      if (!topVal) {
        if (statusEl) {
          statusEl.textContent = "Tuliskan judul/topik materi yang diminta.";
          statusEl.style.color = "var(--danger)";
        }
        return;
      }

      const activeHandle = getActiveHandle() || "@pengunjung";
      const entry = {
        module: modVal || "Umum",
        topic: topVal,
        note: noteVal,
        requester: activeHandle,
        date: new Date().toLocaleDateString("id-ID")
      };

      const items = loadRequests();
      items.unshift(entry);
      saveRequests(items);
      renderRequests();

      try {
        await callGsheetApi({
          action: "submit_request",
          ...entry
        });
      } catch (err) {}

      if (topicInput) topicInput.value = "";
      if (noteInput) noteInput.value = "";
      if (statusEl) {
        statusEl.textContent = `Request "${topVal}" tersimpan & siap diproses ke catatan .md!`;
        statusEl.style.color = "var(--primary)";
      }
    });

    renderRequests();
  }

  function initQolControls(onAfterChange) {
    const exportBtn = document.getElementById("btn-export-progress");
    const importInput = document.getElementById("input-import-progress");
    const resetBtn = document.getElementById("btn-reset-progress");
    const confirmBox = document.getElementById("reset-confirm-box");
    const msgBox = document.getElementById("qol-feedback");

    function showFeedback(txt, isErr) {
      if (!msgBox) return;
      msgBox.textContent = txt;
      msgBox.style.color = isErr ? "var(--danger)" : "var(--primary)";
    }

    if (exportBtn) {
      exportBtn.addEventListener("click", () => {
        const data = JSON.stringify({ handle: getActiveHandle() || "@tamu", progress: loadState() }, null, 2);
        const blob = new Blob([data], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `dirumah-progres-${new Date().toISOString().slice(0, 10)}.json`;
        a.click();
        URL.revokeObjectURL(url);
        showFeedback("File progres JSON berhasil diunduh.", false);
      });
    }

    if (importInput) {
      importInput.addEventListener("change", (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          const parsed = safeJsonParse(reader.result, null);
          const progObj = parsed && parsed.progress && parsed.progress.lessons ? parsed.progress : parsed;
          if (!progObj || !progObj.lessons || typeof progObj.lessons !== "object") {
            showFeedback("Format file JSON tidak valid.", true);
            return;
          }
          progObj.schemaVersion = 2;
          saveState(progObj);
          showFeedback("Progres berhasil dipulihkan dari file JSON!", false);
          if (typeof onAfterChange === "function") onAfterChange();
        };
        reader.readAsText(file);
      });
    }

    if (resetBtn && confirmBox) {
      resetBtn.addEventListener("click", () => confirmBox.classList.toggle("hidden"));
      const yesBtn = document.getElementById("btn-confirm-reset");
      const noBtn = document.getElementById("btn-cancel-reset");
      if (yesBtn) {
        yesBtn.addEventListener("click", () => {
          const h = getActiveHandle();
          const bucketKey = h ? `${STORAGE_KEY}__${h}` : STORAGE_KEY;
          try {
            localStorage.removeItem(bucketKey);
            if (!h) localStorage.removeItem(LEGACY_KEY);
          } catch (e) {}
          confirmBox.classList.add("hidden");
          showFeedback("Progres pada sesi ini telah direset.", false);
          if (typeof onAfterChange === "function") onAfterChange();
        });
      }
      if (noBtn) noBtn.addEventListener("click", () => confirmBox.classList.add("hidden"));
    }
  }


  function initRequestMarkdownCopy() {
    const form = document.getElementById("material-request-form");
    const listEl = document.getElementById("material-request-list");
    const statusEl = document.getElementById("req-status-msg");
    if (!form || !listEl) return;

    const btnCopy = document.createElement("button");
    btnCopy.type = "button";
    btnCopy.className = "btn btn-secondary btn-sm";

    const submitRow = form.querySelector(".btn-row");
    if (submitRow && !form.querySelector(".btn-copy-req-md")) {
      btnCopy.classList.add("btn-copy-req-md");
      submitRow.insertBefore(btnCopy, statusEl || null);
      btnCopy.addEventListener("click", () => {
        const modVal = (document.getElementById("req-module")?.value || "Umum").trim();
        const topVal = (document.getElementById("req-topic")?.value || "Topik Baru").trim();
        const noteVal = (document.getElementById("req-note")?.value || "").trim();
        const mdDraft = `---\ntitle: "${topVal.replace(/"/g, '\"')}"\nmodul: "${modVal.replace(/"/g, '\"')}"\nstatus: "request"\n---\n\n## RINGKASAN\n${noteVal || "- Isi poin utama materi di sini."}\n`;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(mdDraft).catch(() => {});
        }
        if (statusEl) {
          statusEl.textContent = "Draf frontmatter .md disalin ke clipboard!";
          statusEl.style.color = "var(--primary)";
        }
      });
    }
  }

  function initHomePage() {
    const cards = Array.from(document.querySelectorAll("[data-system-slug]"));
    if (!cards.length) return;

    const searchInput = document.getElementById("home-search");
    const filterChips = Array.from(document.querySelectorAll("#home-filters .filter-chip"));
    let activeFilter = "all";

    function applyFilter() {
      const q = (searchInput ? searchInput.value : "").trim().toLowerCase();
      cards.forEach((card) => {
        const title = (card.dataset.systemName || "").toLowerCase();
        const st = card.dataset.systemStatus || "todo";
        const matchText = !q || title.includes(q);
        const matchStatus = activeFilter === "all" || st === activeFilter;
        card.classList.toggle("hidden", !(matchText && matchStatus));
      });
    }

    function refreshHomeStats() {
      const state = loadState();
      let totalAll = 0;
      let doneAll = 0;
      let scoreSumAll = 0;
      let scoredCountAll = 0;

      cards.forEach((card) => {
        const slugs = safeJsonParse(card.dataset.lessonSlugs, []);
        if (!Array.isArray(slugs)) return;
        const total = slugs.length;
        let done = 0;
        let started = 0;
        let scoreSum = 0;
        let scoredCount = 0;

        slugs.forEach((slug) => {
          const rec = state.lessons[slug];
          if (isLessonCompleted(rec)) done++;
          if (rec && ((rec.pretest && rec.pretest.submitted) || isLessonCompleted(rec))) started++;
          const sc = getRealPosttestScore(rec);
          if (sc !== null) {
            scoreSum += sc;
            scoredCount++;
          }
        });

        totalAll += total;
        doneAll += done;
        scoreSumAll += scoreSum;
        scoredCountAll += scoredCount;

        card.dataset.systemStatus = done === total && total > 0 ? "done" : (started > 0 ? "progress" : "todo");

        const pct = total > 0 ? Math.round((done / total) * 100) : 0;
        const fill = card.querySelector(".progress-fill");
        const text = card.querySelector(".progress-text");
        const avg = card.querySelector(".progress-avg");
        if (fill) fill.style.width = pct + "%";
        if (text) text.textContent = `${done}/${total} Submateri (${pct}%)`;
        if (avg) {
          avg.textContent = scoredCount > 0 ? `Rata-rata Post: ${Math.round(scoreSum / scoredCount)}%` : (done > 0 ? "Selesai dibaca" : "Buka modul →");
        }
      });

      const elTotalDone = document.getElementById("hero-total-done");
      const elAvgScore = document.getElementById("hero-avg-score");
      if (elTotalDone) elTotalDone.textContent = `${doneAll}/${totalAll}`;
      if (elAvgScore) {
        elAvgScore.textContent = scoredCountAll > 0 ? `${Math.round(scoreSumAll / scoredCountAll)}%` : "-";
      }
      applyFilter();
      window.dispatchEvent(new CustomEvent("dirumah:stats-updated"));
    }

    if (searchInput) searchInput.addEventListener("input", applyFilter);
    filterChips.forEach((ch) => {
      ch.addEventListener("click", () => {
        filterChips.forEach((c) => c.classList.remove("active"));
        ch.classList.add("active");
        activeFilter = ch.dataset.filter || "all";
        applyFilter();
      });
    });

    initAccountBar(refreshHomeStats);
    initMaterialRequestForm();
    initRequestMarkdownCopy();
    initQolControls(refreshHomeStats);
    refreshHomeStats();
  }

  function initSystemPage() {
    const cards = Array.from(document.querySelectorAll("[data-lesson-slug]"));
    if (!cards.length) return;

    const searchInput = document.getElementById("system-search");
    const filterChips = Array.from(document.querySelectorAll("#system-filters .filter-chip"));
    let activeFilter = "all";

    function applyFilter() {
      const q = (searchInput ? searchInput.value : "").trim().toLowerCase();
      cards.forEach((card) => {
        const title = (card.dataset.lessonTitle || "").toLowerCase();
        const st = card.dataset.lessonStatus || "todo";
        const matchText = !q || title.includes(q);
        const matchStatus = activeFilter === "all" || st === activeFilter;
        card.classList.toggle("hidden", !(matchText && matchStatus));
      });

      document.querySelectorAll(".lesson-grid").forEach((grid) => {
        const anyVisible = Array.from(grid.querySelectorAll(".lesson-card")).some((c) => !c.classList.contains("hidden"));
        grid.classList.toggle("hidden", !anyVisible);
        const heading = grid.previousElementSibling;
        if (heading && heading.classList.contains("group-heading")) {
          heading.classList.toggle("hidden", !anyVisible);
        }
      });
    }

    function refreshSystemStats() {
      const state = loadState();
      let done = 0;

      cards.forEach((card) => {
        const slug = card.dataset.lessonSlug;
        const rec = state.lessons[slug];
        const badge = card.querySelector(".score-pill");
        const statusText = card.querySelector(".lesson-status-text");
        if (!badge) return;

        const stKey = getLessonStatusKey(rec);
        card.dataset.lessonStatus = stKey;

        const realScore = getRealPosttestScore(rec);
        if (realScore !== null) {
          done++;
          badge.className = "score-pill done";
          const preTxt = rec.pretest ? `Pre ${rec.pretest.score}% → ` : "";
          badge.textContent = `${preTxt}Posttest: ${realScore}%`;
          if (statusText) statusText.textContent = "Tinjau hasil →";
        } else if (rec && rec.completed) {
          done++;
          badge.className = "score-pill done";
          badge.textContent = "Selesai Dibaca ✓";
          if (statusText) statusText.textContent = "Baca ulang →";
        } else if (rec && rec.pretest && rec.pretest.submitted) {
          badge.className = "score-pill in-progress";
          badge.textContent = `Pretest: ${rec.pretest.score}%`;
          if (statusText) statusText.textContent = "Lanjutkan →";
        } else {
          badge.className = "score-pill todo";
          badge.textContent = "Belum Dikerjakan";
          if (statusText) statusText.textContent = "Mulai Pretest →";
        }
      });

      const sysProg = document.getElementById("system-progress-summary");
      if (sysProg) sysProg.textContent = `${done}/${cards.length} Tuntas`;
      applyFilter();
    }

    if (searchInput) searchInput.addEventListener("input", applyFilter);
    filterChips.forEach((ch) => {
      ch.addEventListener("click", () => {
        filterChips.forEach((c) => c.classList.remove("active"));
        ch.classList.add("active");
        activeFilter = ch.dataset.filter || "all";
        applyFilter();
      });
    });

    initAccountBar(refreshSystemStats);
    initQolControls(refreshSystemStats);
    refreshSystemStats();
  }

  function extractKeywords(text) {
    const stop = new Set([
      "yang", "adalah", "berikut", "pada", "dengan", "kecuali", "pernyataan",
      "benar", "salah", "untuk", "dalam", "dari", "atau", "dan", "terutama",
      "disebabkan", "oleh", "menunjukkan", "paling", "tepat", "satu", "pilih",
      "jawaban", "sebagai", "memiliki", "terjadi", "akibat", "karena", "dapat"
    ]);
    return String(text || "")
      .toLowerCase()
      .replace(/[^a-z0-9\u00C0-\u024F\s-]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length >= 4 && !stop.has(w));
  }

  function initLessonPage() {
    const root = document.getElementById("lesson-app");
    if (!root) return;

    const slug = root.dataset.slug || "unknown";
    const quizScript = document.getElementById("quiz-json");
    const rawQuiz = safeJsonParse(quizScript ? quizScript.textContent : "[]", []);
    const quizData = Array.isArray(rawQuiz)
      ? rawQuiz.filter((q) => q && typeof q.question === "string" && q.options && typeof q.options === "object" && q.answer)
      : [];

    const preSection = document.getElementById("stage-pretest");
    const matSection = document.getElementById("stage-material");
    const postSection = document.getElementById("stage-posttest");

    function mountLessonState() {
      const state = loadState();
      if (!state.lessons[slug]) state.lessons[slug] = { drafts: {} };
      if (!state.lessons[slug].drafts) state.lessons[slug].drafts = {};
      const lessonState = state.lessons[slug];

      function updateStageBar() {
        const s1 = document.getElementById("step-ind-1");
        const s2 = document.getElementById("step-ind-2");
        const s3 = document.getElementById("step-ind-3");
        if (!s1) return;

        if (quizData.length === 0) {
          s1.className = "stage-step completed";
          s1.textContent = "1. Pretest (Materi Bacaan)";
          s2.className = lessonState.completed ? "stage-step completed" : "stage-step active";
          s3.className = lessonState.completed ? "stage-step completed" : "stage-step";
          s3.textContent = lessonState.completed ? "3. Selesai Dibaca ✓" : "3. Tandai Selesai";
          return;
        }

        if (lessonState.pretest && lessonState.pretest.submitted) {
          s1.className = "stage-step completed";
          s1.textContent = `1. Pretest (${lessonState.pretest.score}% • Terkunci)`;
          s2.className = "stage-step active";
        } else {
          s1.className = "stage-step active";
          s1.textContent = "1. Pretest (1x Kesempatan)";
        }

        if (lessonState.posttest && lessonState.posttest.submitted) {
          s2.className = "stage-step completed";
          s3.className = "stage-step completed";
          s3.textContent = `3. Posttest (${lessonState.posttest.score}% • Terkunci)`;
        } else if (lessonState.pretest && lessonState.pretest.submitted) {
          s3.className = "stage-step active";
          s3.textContent = "3. Posttest (1x • Nilai Final)";
        } else {
          s3.className = "stage-step";
          s3.textContent = "3. Posttest (1x • Nilai Final)";
        }
      }

      if (quizData.length === 0) {
        if (preSection) preSection.classList.add("hidden");
        if (matSection) matSection.classList.remove("hidden");
        const debrief = document.getElementById("broty-pretest-debrief");
        if (debrief) debrief.classList.add("hidden");
        const noQuizPost = document.getElementById("no-quiz-complete-wrap");
        if (noQuizPost) {
          noQuizPost.classList.remove("hidden");
          const btnDone = document.getElementById("btn-mark-read");
          if (lessonState.completed) {
            btnDone.textContent = "Sudah Ditandai Selesai Belajar ✓";
            btnDone.disabled = true;
          } else {
            btnDone.disabled = false;
            btnDone.textContent = "Tandai Selesai Belajar ✓";
            btnDone.onclick = () => {
              lessonState.completed = true;
              lessonState.completedAt = new Date().toISOString();
              saveState(state);
              btnDone.textContent = "Sudah Ditandai Selesai Belajar ✓";
              btnDone.disabled = true;
              updateStageBar();
            };
          }
        }
        updateStageBar();
        injectBrotyAvatars();
        return;
      }

      if (preSection) preSection.classList.remove("hidden");
      if (matSection) matSection.classList.add("hidden");
      if (postSection) postSection.classList.add("hidden");

      function buildQuizItems(mode) {
        const base = quizData.map((q, idx) => ({ item: q, origIdx: idx }));
        const ordered = mode === "posttest" ? seededShuffle(base, `${slug}_post_order`) : base;
        const letters = ["A", "B", "C", "D", "E"];

        return ordered.map((entry) => {
          const rawEntries = Object.entries(entry.item.options).map(([origKey, text]) => ({
            origKey,
            text
          }));
          const shuffledOpts = seededShuffle(rawEntries, `${slug}_${mode}_opt_${entry.origIdx}`);
          const mappedOpts = shuffledOpts.map((opt, i) => ({
            displayLetter: letters[i] || opt.origKey,
            origKey: opt.origKey,
            text: opt.text
          }));
          return { ...entry, mappedOpts };
        });
      }

      function renderQuiz(container, items, mode, savedRecord) {
        const listEl = container.querySelector(".q-list");
        const submitBtn = container.querySelector(".btn-submit-quiz");
        const lockBadge = container.querySelector(".lock-badge");
        const resultBox = container.querySelector(".score-result-banner");
        const counterEl = container.querySelector(".quiz-counter");
        const alertEl = container.querySelector(".inline-alert");
        const reviewEl = container.querySelector(".review-panel");

        const draftKey = `${mode}_draft`;
        if (!lessonState.drafts[draftKey]) lessonState.drafts[draftKey] = {};
        const draftAnswers = lessonState.drafts[draftKey];
        const startedAt = Date.now();

        function updateCounter() {
          if (!counterEl) return;
          const source = savedRecord && savedRecord.submitted ? savedRecord.answers : draftAnswers;
          const answeredCount = items.filter((e) => Boolean(source[e.origIdx])).length;
          counterEl.textContent = `Terjawab: ${answeredCount} / ${items.length} soal`;
        }

        listEl.innerHTML = "";
        items.forEach((entry, displayIdx) => {
          const q = entry.item;
          const origIdx = entry.origIdx;

          const fieldset = document.createElement("fieldset");
          fieldset.className = "q-item";
          fieldset.id = `${mode}_card_${displayIdx + 1}`;

          const legend = document.createElement("legend");
          legend.className = "q-stem";
          legend.innerHTML = `${displayIdx + 1}. ${sanitizeBasicHtml(q.question)}`;
          fieldset.appendChild(legend);

          const optsDiv = document.createElement("div");
          optsDiv.className = "q-options";

          entry.mappedOpts.forEach((opt) => {
            const label = document.createElement("label");
            label.className = "q-opt";

            const input = document.createElement("input");
            input.type = "radio";
            input.name = `${mode}_q_${origIdx}`;
            input.value = opt.origKey;

            const activeAns = savedRecord && savedRecord.submitted
              ? savedRecord.answers[origIdx]
              : draftAnswers[origIdx];

            if (activeAns === opt.origKey) {
              input.checked = true;
            }

            const span = document.createElement("span");
            span.innerHTML = `<strong>${opt.displayLetter}.</strong> ${sanitizeBasicHtml(opt.text)}`;
            label.appendChild(input);
            label.appendChild(span);

            if (savedRecord && savedRecord.submitted) {
              input.disabled = true;
              if (mode === "posttest") {
                if (opt.origKey === q.answer) {
                  label.classList.add("correct-ans");
                  const tag = document.createElement("span");
                  tag.className = "ans-tag ok";
                  tag.textContent = "✓ Benar";
                  label.appendChild(tag);
                } else if (savedRecord.answers[origIdx] === opt.origKey) {
                  label.classList.add("wrong-ans");
                  const tag = document.createElement("span");
                  tag.className = "ans-tag no";
                  tag.textContent = "✗ Salah";
                  label.appendChild(tag);
                }
              }
            } else {
              input.addEventListener("change", () => {
                draftAnswers[origIdx] = opt.origKey;
                saveState(state);
                updateCounter();
                if (alertEl) alertEl.classList.add("hidden");
                if (reviewEl) reviewEl.classList.add("hidden");
              });
            }

            optsDiv.appendChild(label);
          });

          fieldset.appendChild(optsDiv);
          listEl.appendChild(fieldset);
        });

        updateCounter();

        if (savedRecord && savedRecord.submitted) {
          submitBtn.disabled = true;
          submitBtn.textContent = mode === "pretest" ? "Pretest Terkunci (1x Kesempatan)" : "Posttest Terkunci (Selesai)";
          lockBadge.className = "lock-badge";
          lockBadge.textContent = "TERKUNCI • TIDAK BISA DIULANG";
          if (reviewEl) reviewEl.classList.add("hidden");
          if (alertEl) alertEl.classList.add("hidden");
          showScoreBanner(resultBox, mode, savedRecord, false);
        } else {
          submitBtn.disabled = false;
          submitBtn.textContent = mode === "pretest" ? "Review & Kunci Pretest" : "Review & Kirim Posttest";
          lockBadge.className = "lock-badge unlocked";
          lockBadge.textContent = "1x KESEMPATAN";
          resultBox.classList.add("hidden");

          submitBtn.onclick = () => {
            const missingNums = [];
            items.forEach((entry, displayIdx) => {
              if (!draftAnswers[entry.origIdx]) missingNums.push(displayIdx + 1);
            });

            if (missingNums.length > 0) {
              alertEl.classList.remove("hidden");
              alertEl.innerHTML = `<strong>Belum lengkap:</strong> Masih ada <strong>${missingNums.length} soal</strong> yang belum diisi (Nomor: ${missingNums.join(", ")}). Lengkapi dulu sebelum mengunci jawaban.`;
              alertEl.focus();
              const firstMissing = document.getElementById(`${mode}_card_${missingNums[0]}`);
              if (firstMissing) firstMissing.scrollIntoView({ behavior: "smooth", block: "center" });
              return;
            }

            alertEl.classList.add("hidden");
            reviewEl.classList.remove("hidden");
            const chipsHtml = items.map((entry, idx) => {
              const chosenOrig = draftAnswers[entry.origIdx];
              const found = entry.mappedOpts.find((o) => o.origKey === chosenOrig);
              const dispLetter = found ? found.displayLetter : "?";
              return `<button type="button" class="review-chip answered" data-jump="${mode}_card_${idx + 1}">#${idx + 1}: ${dispLetter}</button>`;
            }).join("");

            reviewEl.innerHTML = `
              <h3>📋 Review Jawaban Sebelum Dikunci (${items.length}/${items.length} Terjawab)</h3>
              <p style="margin:0;font-size:0.86rem;color:var(--muted);">Cek kembali pilihanmu sebelum dikunci. Setelah dikunci, hasil tes bersifat permanen (tidak bisa diulang).</p>
              <div class="review-chips">${chipsHtml}</div>
              <div class="btn-row">
                <button type="button" class="btn btn-confirm-lock">Ya, Kunci Jawaban Permanen</button>
                <button type="button" class="btn btn-secondary btn-cancel-lock">Periksa Ulang</button>
              </div>
            `;

            reviewEl.querySelectorAll(".review-chip").forEach((chip) => {
              chip.addEventListener("click", () => {
                const target = document.getElementById(chip.dataset.jump);
                if (target) target.scrollIntoView({ behavior: "smooth", block: "center" });
              });
            });

            reviewEl.querySelector(".btn-cancel-lock").addEventListener("click", () => {
              reviewEl.classList.add("hidden");
            });

            reviewEl.querySelector(".btn-confirm-lock").addEventListener("click", () => {
              let correct = 0;
              const wrongIndices = [];
              const finalAnswers = { ...draftAnswers };
              items.forEach((entry) => {
                if (finalAnswers[entry.origIdx] === entry.item.answer) {
                  correct++;
                } else {
                  wrongIndices.push(entry.origIdx);
                }
              });

              const score = Math.round((correct / items.length) * 100);
              const record = {
                submitted: true,
                score,
                correct,
                total: items.length,
                answers: finalAnswers,
                wrongIndices,
                submittedAt: new Date().toISOString(),
                durationSec: Math.max(1, Math.round((Date.now() - startedAt) / 1000))
              };

              lessonState[mode] = record;
              if (mode === "posttest") lessonState.completed = true;
              delete lessonState.drafts[draftKey];
              saveState(state);

              renderQuiz(container, items, mode, record);
              showScoreBanner(resultBox, mode, record, true);
              if (mode === "pretest") {
                unlockMaterialAndBroty(record);
              }
              updateStageBar();
            });

            reviewEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
          };
        }
      }

      function showScoreBanner(box, mode, rec, shouldFocus) {
        box.classList.remove("hidden");
        if (mode === "pretest") {
          box.innerHTML = `
            <h3>Nilai Pretest Kamu: ${rec.score}% (${rec.correct}/${rec.total} Benar)</h3>
            <p style="margin:0;font-size:0.9rem;">Kunci jawaban sengaja disembunyikan dulu biar kamu nyari sendiri di bacaan. <strong>Broty</strong> udah tandai bagian yang perlu perhatian di bawah.</p>
          `;
        } else {
          const preScore = lessonState.pretest ? lessonState.pretest.score : 0;
          const diff = rec.score - preScore;
          const diffTxt = diff > 0 ? `Naik +${diff}% dari Pretest!` : diff === 0 ? `Sama dengan Pretest (${preScore}%).` : `Turun ${Math.abs(diff)}% dari Pretest (${preScore}%).`;
          const brotyLines = [
            "Mantap! Poin utamanya udah dapet—cek lagi opsi yang merah biar makin nempel.",
            "Solid! Kalau masih ada yang meleset, baca ulang ringkasannya sebentar aja.",
            "Sip, progresnya aman! Lihat label ✓ Benar dan ✗ Salah di atas buat evaluasi cepat."
          ];
          const pickLine = brotyLines[hashSeed(slug) % brotyLines.length];
          box.innerHTML = `
            <h3>Nilai Posttest Akhir: ${rec.score}% (${rec.correct}/${rec.total} Benar) — ${diffTxt}</h3>
            <p style="margin:4px 0 0;font-size:0.9rem;"><strong>Broty:</strong> ${pickLine}</p>
          `;
        }
        if (shouldFocus) box.focus();
      }

      function unlockMaterialAndBroty(preRecord) {
        matSection.classList.remove("hidden");
        postSection.classList.remove("hidden");

        const debriefBox = document.getElementById("broty-pretest-debrief");
        const debriefText = document.getElementById("broty-debrief-content");
        const wrongIndices = preRecord.wrongIndices || [];

        if (wrongIndices.length === 0) {
          debriefBox.classList.remove("remediation");
          debriefText.innerHTML = `
            <p><strong>Wih, 100% bener semua di Pretest!</strong> 🎉</p>
            <p>Tetep cek ringkasan dan mnemonik di bawah ya sebelum kunci nilai Posttest.</p>
          `;
          injectBrotyAvatars();
          return;
        }

        debriefBox.classList.add("remediation");
        const missedListHtml = wrongIndices.map((idx) => {
          const q = quizData[idx];
          if (!q) return "";
          const cleanStem = q.question.replace(/<[^>]+>/g, "");
          return `<li><strong>Poin #${idx + 1}:</strong> ${sanitizeBasicHtml(cleanStem)}</li>`;
        }).join("");

        debriefText.innerHTML = `
          <p>Santai, pemanasan itu memang buat ngecek titik buta! Tadi di Pretest kamu sempat meleset di <strong>${wrongIndices.length} poin</strong> ini:</p>
          <ul style="margin:6px 0 10px;padding-left:20px;">${missedListHtml}</ul>
          <p>Broty udah kasih <strong>Sorotan Kuning</strong> di bagian materi yang paling nyambung di bawah. Baca santai dulu, baru sikat Posttest!</p>
        `;

        const articleEl = document.getElementById("lesson-article-body");
        if (articleEl) {
          articleEl.querySelectorAll(".broty-spotlight").forEach((sp) => {
            const inner = sp.querySelector("p, li, .table-wrap");
            if (inner) sp.parentNode.insertBefore(inner, sp);
            sp.remove();
          });
          const blocks = articleEl.querySelectorAll("p, li, .table-wrap");
          wrongIndices.forEach((idx) => {
            const q = quizData[idx];
            if (!q) return;
            const kws = extractKeywords(q.question + " " + (q.options[q.answer] || ""));
            if (!kws.length) return;

            let bestBlock = null;
            let bestScore = 0;
            blocks.forEach((blk) => {
              if (blk.closest(".broty-card")) return;
              const txt = blk.textContent.toLowerCase();
              let hits = 0;
              kws.forEach((kw) => {
                if (txt.includes(kw)) hits++;
              });
              if (hits > bestScore) {
                bestScore = hits;
                bestBlock = blk;
              }
            });

            if (bestBlock && bestScore >= 1 && !bestBlock.dataset.brotyFlagged) {
              bestBlock.dataset.brotyFlagged = "1";
              const wrapper = document.createElement("div");
              wrapper.className = "broty-spotlight";
              const tag = document.createElement("div");
              tag.className = "broty-spotlight-tag";
              tag.textContent = `🩺 Broty Ngingetin (Nyambung Pretest #${idx + 1}): Perhatiin bagian ini`;
              bestBlock.parentNode.insertBefore(wrapper, bestBlock);
              wrapper.appendChild(tag);
              wrapper.appendChild(bestBlock);
            }
          });
        }

        injectBrotyAvatars();
      }

      const preItems = buildQuizItems("pretest");
      const postItems = buildQuizItems("posttest");

      renderQuiz(preSection, preItems, "pretest", lessonState.pretest);
      renderQuiz(postSection, postItems, "posttest", lessonState.posttest);

      if (lessonState.pretest && lessonState.pretest.submitted) {
        unlockMaterialAndBroty(lessonState.pretest);
      }

      updateStageBar();
      injectBrotyAvatars();
    }

    initAccountBar(mountLessonState);
    initQolControls(mountLessonState);
    mountLessonState();
  }


  function initImageLightbox() {
    const article = document.getElementById("lesson-article-body");
    if (!article) return;
    article.addEventListener("click", (e) => {
      const img = e.target.closest("img");
      if (!img) return;
      const overlay = document.createElement("div");
      overlay.className = "img-lightbox-overlay";
      const clone = document.createElement("img");
      clone.src = img.src;
      clone.alt = img.alt || "Pratinjau gambar medis";
      overlay.appendChild(clone);
      overlay.addEventListener("click", () => overlay.remove());
      document.addEventListener("keydown", function escHandler(ev) {
        if (ev.key === "Escape") {
          overlay.remove();
          document.removeEventListener("keydown", escHandler);
        }
      });
      document.body.appendChild(overlay);
    });
  }


  function ensureEditorialFonts() {
    if (document.getElementById("dirumah-editorial-fonts")) return;
    const link = document.createElement("link");
    link.id = "dirumah-editorial-fonts";
    link.rel = "stylesheet";
    link.href = "https://fonts.googleapis.com/css2?family=DM+Serif+Display&family=Inter:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap";
    document.head.appendChild(link);
  }


  function initEditorialHomepageInteractions() {
    if (!document.body.classList.contains("dr-home")) return;

    // 1. Mobile navigation toggle
    const mobileBtn = document.getElementById("dr-mobile-toggle");
    const navEl = document.getElementById("dr-main-nav");
    if (mobileBtn && navEl) {
      mobileBtn.addEventListener("click", () => {
        const open = navEl.classList.toggle("is-open");
        mobileBtn.setAttribute("aria-expanded", String(open));
      });
      navEl.querySelectorAll("a").forEach((a) => {
        a.addEventListener("click", () => {
          navEl.classList.remove("is-open");
          mobileBtn.setAttribute("aria-expanded", "false");
        });
      });
    }

    // 2. Account panel drawer toggle
    const accBtn = document.getElementById("dr-account-toggle");
    const accPanel = document.getElementById("account-auth-bar");
    const toggleAccountPanel = (forceOpen) => {
      if (!accPanel) return;
      const shouldOpen = typeof forceOpen === "boolean" ? forceOpen : accPanel.classList.contains("is-collapsed");
      accPanel.classList.toggle("is-collapsed", !shouldOpen);
      if (accBtn) accBtn.setAttribute("aria-expanded", String(shouldOpen));
      if (shouldOpen) {
        accPanel.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
    };
    if (accBtn) accBtn.addEventListener("click", () => toggleAccountPanel());
    document.querySelectorAll("[data-open-account='true']").forEach((el) => {
      el.addEventListener("click", () => toggleAccountPanel(true));
    });

    // 3. Sinkronkan label status akun & statistik progres aktual dari DOM/localStorage
    const syncEditorialOverview = () => {
      const authStatus = document.getElementById("auth-status-label");
      const heroSession = document.getElementById("dr-hero-session-text");
      const triggerLabel = document.getElementById("dr-account-trigger-label");
      const guestNote = document.getElementById("dr-stat-guest-note");
      const statusText = authStatus ? authStatus.textContent.trim() : "";
      const isLoggedIn = statusText.includes("@") && !statusText.toLowerCase().includes("tamu");

      if (heroSession && statusText) heroSession.textContent = statusText;
      if (accBtn) accBtn.classList.toggle("is-authenticated", isLoggedIn);
      if (triggerLabel) {
        const m = statusText.match(/@[a-zA-Z0-9_.-]+/);
        triggerLabel.textContent = isLoggedIn && m ? m[0] : "Masuk";
      }
      if (guestNote) {
        guestNote.textContent = isLoggedIn
          ? "Progresmu tersimpan khusus pada akun ini di perangkat yang kamu gunakan."
          : "Progres tamu tersimpan lokal di perangkat ini. Masuk dengan akun @handle untuk memisahkan catatan progresmu.";
      }

      // Hitung progres aktual dari progress bar 9 sistem organ yang dirender app.js
      const fills = Array.from(document.querySelectorAll("#dr-module-grid .progress-fill"));
      const pctEl = document.getElementById("dr-stat-progress-pct");
      const metaEl = document.getElementById("dr-stat-progress-meta");
      if (fills.length && pctEl) {
        const sum = fills.reduce((acc, el) => {
          const w = parseFloat(el.style.width || "0");
          return acc + (Number.isFinite(w) ? w : 0);
        }, 0);
        const avg = Math.round(sum / fills.length);
        pctEl.textContent = avg + "%";
        if (metaEl) {
          metaEl.textContent = avg > 0
            ? "Rata-rata capaian lintas sistem organ"
            : "Belum ada submateri selesai pada sesi ini";
        }
      }
    };

    syncEditorialOverview();
    window.addEventListener("dirumah:stats-updated", syncEditorialOverview);
    const authStatusNode = document.getElementById("auth-status-label");
    if (authStatusNode && typeof MutationObserver !== "undefined") {
      new MutationObserver(syncEditorialOverview).observe(authStatusNode, { childList: true, characterData: true, subtree: true });
    }

    // 4. Filter pencarian cepat pada 9 sistem organ
    const searchInput = document.getElementById("dr-module-search");
    const cards = Array.from(document.querySelectorAll("#dr-module-grid .system-card"));
    const emptyMsg = document.getElementById("dr-module-empty");
    if (searchInput && cards.length) {
      searchInput.addEventListener("input", () => {
        const q = searchInput.value.trim().toLowerCase();
        let visible = 0;
        cards.forEach((card) => {
          const match = !q || card.textContent.toLowerCase().includes(q);
          card.style.display = match ? "" : "none";
          if (match) visible += 1;
        });
        if (emptyMsg) emptyMsg.classList.toggle("hidden", visible > 0);
      });
    }
  }


  const BROTY_STATE_META = {
    default: { label: "Broty", fallback: "Selamat datang di ruang belajar di-rumah." },
    explaining: { label: "Broty • Penjelasan", fallback: "Pahami konsep inti terlebih dahulu sebelum lanjut ke evaluasi." },
    thinking: { label: "Broty • Mode Fokus", fallback: "Kerjakan pretest satu kali untuk memetakan titik buta sebelum membaca materi." },
    celebrating: { label: "Broty • Selesai", fallback: "Evaluasi tuntas. Tinjau kembali poin yang meleset agar konsep semakin melekat." },
    reminder: { label: "Broty • Pengingat", fallback: "Lanjutkan satu submateri hari ini untuk menjaga ritme belajar." },
    resting: { label: "Broty • Tidak Ditemukan", fallback: "Belum ada materi yang cocok dengan kata kunci tersebut." }
  };

  function createBrotyStateBanner(stateKey, customMessage) {
    const meta = BROTY_STATE_META[stateKey] || BROTY_STATE_META.default;
    const wrap = document.createElement("div");
    wrap.className = "broty-state-banner";
    wrap.dataset.brotyState = stateKey;

    const av = document.createElement("div");
    av.className = "broty-state-avatar";
    const img = document.createElement("img");
    img.src = "/images/Broty.png";
    img.alt = meta.label;
    img.addEventListener("error", () => {
      av.innerHTML = BROTY_SVG;
    });
    av.appendChild(img);

    const body = document.createElement("div");
    body.className = "broty-state-content";
    const kicker = document.createElement("div");
    kicker.className = "broty-state-kicker";
    kicker.textContent = meta.label;
    const p = document.createElement("p");
    p.className = "broty-state-text";
    p.textContent = customMessage || meta.fallback;

    body.appendChild(kicker);
    body.appendChild(p);
    wrap.appendChild(av);
    wrap.appendChild(body);
    return wrap;
  }

  function initBrotyContextualStates() {
    // 1. State 'thinking' di bagian Pretest jika belum ada banner Broty
    const preStage = document.getElementById("stage-pretest");
    if (preStage && !preStage.querySelector(".broty-state-banner")) {
      const qList = preStage.querySelector(".q-list");
      if (qList) {
        preStage.insertBefore(
          createBrotyStateBanner(
            "thinking",
            "Pretest dengan satu kesempatan. Jawab sesuai pemahamanmu saat ini—hasilnya dipakai Broty untuk menyorot bagian materi yang paling relevan."
          ),
          qList
        );
      }
    }

    // 2. State 'resting' pada empty state pencarian katalog beranda
    const emptyMsg = document.getElementById("dr-module-empty");
    if (emptyMsg && !emptyMsg.querySelector(".broty-state-banner")) {
      emptyMsg.textContent = "";
      emptyMsg.appendChild(
        createBrotyStateBanner(
          "resting",
          "Belum ada sistem organ yang cocok dengan pencarian tersebut. Coba kata kunci lain atau usulkan materi baru di bagian bawah."
        )
      );
    }

    // 3. Bungkus tabel medis mentah agar selalu aman di viewport kecil (360px)
    document.querySelectorAll("#lesson-article-body table, .system-intro table").forEach((tbl) => {
      if (!tbl.parentElement || !tbl.parentElement.classList.contains("table-wrap")) {
        const wrapper = document.createElement("div");
        wrapper.className = "table-wrap";
        tbl.parentNode.insertBefore(wrapper, tbl);
        wrapper.appendChild(tbl);
      }
    });
  }


  function openAccountPrompt(reasonText) {
    const accPanel = document.getElementById("account-auth-bar");
    const accBtn = document.getElementById("dr-account-toggle");
    const msgEl = document.getElementById("auth-msg");
    const handleInput = document.getElementById("auth-handle-input");

    if (accPanel) {
      accPanel.classList.remove("is-collapsed");
      accPanel.classList.remove("hidden");
      if (accBtn) accBtn.setAttribute("aria-expanded", "true");
      if (msgEl && reasonText) {
        msgEl.textContent = reasonText;
        msgEl.style.color = "var(--danger, #B91C1C)";
      }
      accPanel.scrollIntoView({ behavior: "smooth", block: "center" });
      if (handleInput) setTimeout(() => handleInput.focus(), 220);
      return true;
    }
    return false;
  }

  function applyMaterialAccessGate() {
    const activeHandle = getActiveHandle();
    const isUnlocked = Boolean(activeHandle);

    // 1. Tandai kartu submateri di halaman sistem organ saat masih terkunci
    document.querySelectorAll("[data-lesson-slug]").forEach((card) => {
      card.classList.toggle("dr-card-locked", !isUnlocked);
    });

    // 2. Deteksi halaman submateri (baik lewat #lesson-app maupun #stage-pretest)
    const lessonApp = document.getElementById("lesson-app");
    const preSection = document.getElementById("stage-pretest");
    if (!lessonApp && !preSection) return;

    const targetSelectors = [
      "#stage-pretest",
      "#stage-material",
      "#stage-posttest",
      "#no-quiz-complete-wrap",
      ".stage-bar"
    ];
    const targets = Array.from(document.querySelectorAll(targetSelectors.join(", ")));

    const existingGate = document.getElementById("dirumah-handle-gate");
    if (isUnlocked) {
      targets.forEach((el) => {
        el.classList.remove("dr-gate-hidden");
        el.style.removeProperty("display");
        el.querySelectorAll("input, button").forEach((ctrl) => {
          if (ctrl.dataset.gateDisabled === "1") {
            ctrl.disabled = false;
            delete ctrl.dataset.gateDisabled;
          }
        });
      });
      if (existingGate) existingGate.remove();
      return;
    }

    // Kunci penuh semua tahap (Pretest, Materi, Posttest) saat tamu
    targets.forEach((el) => {
      el.classList.add("dr-gate-hidden");
      el.style.setProperty("display", "none", "important");
      el.querySelectorAll("input, button").forEach((ctrl) => {
        if (!ctrl.disabled) {
          ctrl.disabled = true;
          ctrl.dataset.gateDisabled = "1";
        }
      });
    });

    const accPanel = document.getElementById("account-auth-bar");
    if (accPanel) accPanel.classList.remove("is-collapsed");

    if (!existingGate) {
      const gate = document.createElement("section");
      gate.id = "dirumah-handle-gate";
      gate.className = "dr-handle-gate";
      gate.setAttribute("role", "region");
      gate.setAttribute("aria-label", "Akses Materi Terkunci");
      gate.innerHTML = `
        <div class="dr-handle-gate-head">
          <img src="/images/Broty.png" alt="Broty" />
          <div>
            <div class="dr-handle-gate-kicker">Akses Khusus Sejawat Terdaftar</div>
            <h2>Buat @handle belajar dulu, yuk.</h2>
          </div>
        </div>
        <p>Untuk membuka Pretest, materi, dan menyimpan progres belajar lintas perangkat, silakan buat akun <strong>@handle</strong> baru atau masuk terlebih dahulu.</p>
        <div class="dr-handle-gate-actions">
          <button type="button" class="btn" id="btn-gate-open-auth">Buat / Masuk @handle</button>
          <a href="/" class="btn btn-secondary">Kembali ke Beranda</a>
        </div>
      `;

      const host = lessonApp || (preSection ? preSection.parentNode : document.querySelector("main")) || document.body;
      host.insertBefore(gate, host.firstChild);

      const btnOpen = gate.querySelector("#btn-gate-open-auth");
      if (btnOpen) {
        btnOpen.addEventListener("click", () => {
          const opened = openAccountPrompt("Buat akun @handle atau masuk terlebih dahulu untuk membuka Pretest dan materi ini.");
          if (!opened) window.location.href = "/#account-auth-bar";
        });
      }
    }
  }

  function initMaterialAccessGate() {
    document.addEventListener("click", (e) => {
      if (getActiveHandle()) return;
      const guardedLink = e.target.closest("[data-lesson-slug]");
      if (!guardedLink) return;
      e.preventDefault();
      const opened = openAccountPrompt("Buat atau masuk dengan @handle belajarmu dulu untuk membuka submateri ini.");
      if (!opened) window.location.href = "/#account-auth-bar";
    });

    window.addEventListener("dirumah:auth-changed", applyMaterialAccessGate);
    applyMaterialAccessGate();
  }

  /* === PHASE P3: KAOMOJI & READING PROGRESS === */
  const BROTY_KAOMOJI_POOLS = {
    explaining: [
      "(｡•ᴗ•｡)", "(o･ω･o)", "( ˙▿˙ )", "(◕‿◕)", "(✿◠‿◠)",
      "(„• ֊ •„)", "(๑´ㅂ`๑)", "( • ⩊ • )", "(*￣▽￣)b", "(b ᵔ▽ᵔ)b",
      "(o´▽`o)", "( ´ ▽ ` )", "(⁀ᗢ⁀)", "(｡◕‿◕｡)", "(◕ᴗ◕✿)"
    ],
    thinking: [
      "(｡•̀ᴗ-)✧", "(✧ω✧)", "ᕦ(ò_óˇ)ᕤ", "ᕙ(⇀‸↼‶)ᕗ",
      "(─‿‿─)", "<(￣︶￣)>", "( ‾́ ◡ ‾́ )", "( ˙꒳˙ )", "(¯▿¯)"
    ],
    celebrating: [
      "ヽ(・∀・)ﾉ", "(≧◡≦)", "(⌒▽⌒)☆", "٩(｡•́‿•̀｡)۶", "＼(≧▽≦)／",
      "(ﾉ◕ヮ◕)ﾉ*:･ﾟ✧", "°˖✧◝(⁰▿⁰)◜✧˖°", "╰(˶✨ᴗ✨˶)╯", "(๑˃ᴗ˂)ﻭ",
      "＼(￣▽￣)／", "(*≧ω≦*)", "ヽ(o＾▽＾o)ノ", "⸜(*ˊᗜˋ*)⸝"
    ],
    empathy: [
      "(っ˘ω˘ς )", "(ノ_<。)ヾ(´ ▽ ` )", "(´-ω-`( _ _ )", "(; ω ; )ヾ(´∀`* )",
      "(ｏ・_・)ノ”(ノ_<、)", "(⌒_⌒;)", "(￣▽￣*)ゞ", "ᕦ(ò_óˇ)ᕤ", "( ´ ω ` )"
    ],
    friends: [
      "ヾ(・ω・)メ(・ω・)ノ", "ヽ( ⌒o⌒)人(⌒-⌒ )ﾉ", "(*＾ω＾)人(＾ω＾*)",
      "\\( ˙▿˙ )/\\( ˙▿˙ )/", "(づ｡◕‿‿◕｡)づ", "(◍•ᴗ•◍)♡ ✧*。", "(^人^)"
    ]
  };

  function pickBrotyKaomoji(poolName, usedSet) {
    const pool = BROTY_KAOMOJI_POOLS[poolName] || BROTY_KAOMOJI_POOLS.explaining;
    const available = usedSet ? pool.filter((k) => !usedSet.has(k)) : pool;
    const source = available.length > 0 ? available : pool;
    const chosen = source[Math.floor(Math.random() * source.length)];
    if (usedSet) usedSet.add(chosen);
    return chosen;
  }

  function appendKaomojiSpan(el, poolName, usedSet) {
    if (!el || el.dataset.kaomojiDone === "1") return;
    const span = document.createElement("span");
    span.className = "broty-kaomoji";
    span.setAttribute("aria-hidden", "true");
    span.textContent = pickBrotyKaomoji(poolName, usedSet);
    el.appendChild(span);
    el.dataset.kaomojiDone = "1";
  }

  function initReadingProgressBar() {
    const article = document.getElementById("lesson-article-body");
    if (!article || document.getElementById("dr-reading-progress")) return;
    const bar = document.createElement("div");
    bar.id = "dr-reading-progress";
    bar.setAttribute("aria-hidden", "true");
    document.body.appendChild(bar);

    const updateBar = () => {
      const rect = article.getBoundingClientRect();
      const total = Math.max(1, article.offsetHeight - window.innerHeight * 0.65);
      const passed = Math.max(0, -rect.top);
      const pct = Math.min(100, Math.max(0, (passed / total) * 100));
      bar.style.width = pct.toFixed(1) + "%";
    };
    window.addEventListener("scroll", updateBar, { passive: true });
    window.addEventListener("resize", updateBar, { passive: true });
    updateBar();
  }

  function decorateBrotyKaomojis() {
    const used = new Set();

    // 1. Ganti kaomoji statis pada setiap blok 'Kata Broty' di artikel
    const brotyTargets = document.querySelectorAll(
      "#lesson-article-body .callout-title, #lesson-article-body blockquote > p:first-child, #lesson-article-body strong"
    );
    brotyTargets.forEach((el) => {
      if (el.dataset.kaomojiDone === "1") return;
      const txt = el.textContent || "";
      if (!/Kata Broty/i.test(txt)) return;

      // Tandai parent blockquote sebagai tip Broty agar dapat aksen Terracotta
      const bq = el.closest("blockquote");
      if (bq) bq.classList.add("is-broty-tip");

      // Bersihkan kaomoji statis lama tepat setelah 'Kata Broty'
      el.childNodes.forEach((node) => {
        if (node.nodeType === Node.TEXT_NODE && /Kata Broty/i.test(node.nodeValue || "")) {
          node.nodeValue = node.nodeValue.replace(/(Kata Broty)[^

]*/i, "$1");
        }
      });
      appendKaomojiSpan(el, "explaining", used);
    });

    // 2. Tambahkan kaomoji kontekstual pada setiap .broty-state-banner
    const stateToPool = {
      thinking: "thinking",
      explaining: "explaining",
      celebrating: "celebrating",
      reminder: "empathy",
      resting: "empathy",
      default: "friends"
    };
    document.querySelectorAll(".broty-state-banner").forEach((banner) => {
      const stateKey = banner.dataset.brotyState || "default";
      const kicker = banner.querySelector(".broty-state-kicker");
      appendKaomojiSpan(kicker, stateToPool[stateKey] || "explaining", used);
    });

    // 3. Tambahkan kaomoji ramah pada kartu kunci @handle jika muncul
    const gateHeading = document.querySelector("#dirumah-handle-gate h2");
    if (gateHeading) appendKaomojiSpan(gateHeading, "friends", used);
  }

  function initSubmateriEditorialPolish() {
    initReadingProgressBar();
    decorateBrotyKaomojis();

    // Pantau banner hasil Pretest/Posttest yang muncul dinamis
    const lessonApp = document.getElementById("lesson-app");
    if (lessonApp && typeof MutationObserver !== "undefined") {
      const usedDynamic = new Set();
      const obs = new MutationObserver(() => {
        decorateBrotyKaomojis();
        lessonApp.querySelectorAll(".score-banner, #pretest-result, #posttest-result").forEach((el) => {
          if (el.dataset.kaomojiDone === "1") return;
          const txt = (el.textContent || "").trim();
          if (!txt) return;
          const m = txt.match(/(\d{1,3})\s*%/);
          const score = m ? parseInt(m[1], 10) : 80;
          const pool = score >= 75 ? "celebrating" : "empathy";
          const target = el.querySelector("strong, h3, h4") || el;
          appendKaomojiSpan(target, pool, usedDynamic);
          el.dataset.kaomojiDone = "1";
        });
      });
      obs.observe(lessonApp, { childList: true, subtree: true });
    }
  }
  /* === END PHASE P3 === */

  document.addEventListener("DOMContentLoaded", () => {
    initBrotyContextualStates();
    initEditorialHomepageInteractions();
    ensureEditorialFonts();
    initImageLightbox();
    initTheme();
    initBackToTop();
    injectBrotyAvatars();
    initHomePage();
    initSystemPage();
    initLessonPage();
    initMaterialAccessGate();
    initSubmateriEditorialPolish();
  });
})();


/* === RAPORT CHART RENDERER === */
document.addEventListener("DOMContentLoaded", function () {
  var canvas = document.getElementById("raport-chart-canvas");
  if (!canvas) return;
  var activeHandle = typeof getActiveHandle === "function" ? getActiveHandle() : "";
  var titleEl = document.getElementById("raport-title");
  var subEl = document.getElementById("raport-subtitle");
  var sumEl = document.getElementById("raport-summary");
  var tblWrap = document.getElementById("raport-table-wrap");

  if (!activeHandle) {
    if (titleEl) titleEl.textContent = "Raport Belajar (Mode Tamu)";
    if (subEl) subEl.textContent = "Masuk dengan @handle di atas untuk melihat grafik dan riwayat nilai akunmu.";
  } else {
    if (titleEl) titleEl.textContent = "Raport " + activeHandle;
    if (subEl) subEl.textContent = "Rekapitulasi nilai pretest, posttest, dan progres belajar " + activeHandle + ".";
  }

  var state = typeof loadState === "function" ? loadState() : { lessons: {} };
  var lessons = (state && state.lessons) || {};
  var entries = Object.keys(lessons).map(function (key) {
    var item = lessons[key] || {};
    var pre = item.pretest && typeof item.pretest.score === "number" ? item.pretest.score : null;
    var post = item.posttest && typeof item.posttest.score === "number" ? item.posttest.score : null;
    return { label: key.split("/").pop() || key, pre: pre, post: post, done: Boolean(item.completed || post !== null) };
  });

  if (sumEl) {
    var doneCount = entries.filter(function (e) { return e.done; }).length;
    sumEl.innerHTML =
      '<div style="padding:12px;border:1px solid var(--border,#d8ddd6);border-radius:10px;"><div style="font-size:0.8rem;color:var(--muted);">Akun Aktif</div><div style="font-size:1.1rem;font-weight:700;">' + (activeHandle || "Tamu") + '</div></div>' +
      '<div style="padding:12px;border:1px solid var(--border,#d8ddd6);border-radius:10px;"><div style="font-size:0.8rem;color:var(--muted);">Submateri Tercatat</div><div style="font-size:1.1rem;font-weight:700;">' + entries.length + '</div></div>' +
      '<div style="padding:12px;border:1px solid var(--border,#d8ddd6);border-radius:10px;"><div style="font-size:0.8rem;color:var(--muted);">Selesai / Posttest</div><div style="font-size:1.1rem;font-weight:700;">' + doneCount + '</div></div>';
  }

  var ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.font = "12px sans-serif";
    ctx.fillStyle = "#555";
    ctx.fillText("0%", 12, canvas.height - 36);
    ctx.fillText("50%", 6, canvas.height / 2);
    ctx.fillText("100%", 2, 24);

    if (entries.length === 0) {
      ctx.fillText("Belum ada data nilai pretest/posttest untuk ditampilkan pada grafik.", 70, canvas.height / 2);
    } else {
      var chartLeft = 52;
      var chartTop = 20;
      var chartH = canvas.height - 64;
      var groupW = Math.max(56, Math.floor((canvas.width - chartLeft - 20) / entries.length));
      entries.slice(0, 12).forEach(function (en, idx) {
        var x0 = chartLeft + idx * groupW;
        var barW = Math.max(10, Math.min(20, Math.floor(groupW / 3)));
        if (en.pre !== null) {
          var hPre = Math.round((Math.max(0, Math.min(100, en.pre)) / 100) * chartH);
          ctx.fillStyle = "#A7B5A0";
          ctx.fillRect(x0, chartTop + chartH - hPre, barW, hPre);
        }
        if (en.post !== null) {
          var hPost = Math.round((Math.max(0, Math.min(100, en.post)) / 100) * chartH);
          ctx.fillStyle = "#254C43";
          ctx.fillRect(x0 + barW + 4, chartTop + chartH - hPost, barW, hPost);
        }
        ctx.fillStyle = "#292E2B";
        ctx.fillText(en.label.slice(0, 10), x0, canvas.height - 14);
      });
    }
  }

  if (tblWrap && entries.length > 0) {
    var rows = entries.map(function (en) {
      return "<tr><td style='padding:6px 8px;border-bottom:1px solid #e5e9e2;'>" + en.label + "</td>" +
             "<td style='padding:6px 8px;border-bottom:1px solid #e5e9e2;'>" + (en.pre !== null ? en.pre + "%" : "-") + "</td>" +
             "<td style='padding:6px 8px;border-bottom:1px solid #e5e9e2;'>" + (en.post !== null ? en.post + "%" : "-") + "</td></tr>";
    }).join("");
    tblWrap.innerHTML = "<table style='width:100%;border-collapse:collapse;font-size:0.9rem;'><thead><tr><th style='text-align:left;padding:6px 8px;border-bottom:2px solid #ccc;'>Submateri</th><th style='text-align:left;padding:6px 8px;border-bottom:2px solid #ccc;'>Pretest</th><th style='text-align:left;padding:6px 8px;border-bottom:2px solid #ccc;'>Posttest</th></tr></thead><tbody>" + rows + "</tbody></table>";
  }
});

    /* === RAPORT CHART RENDERER === */
    document.addEventListener("DOMContentLoaded", function () {
      var canvas = document.getElementById("raport-chart-canvas");
      if (!canvas) return;
      var activeHandle = typeof getActiveHandle === "function" ? getActiveHandle() : "";
      var titleEl = document.getElementById("raport-title");
      var subEl = document.getElementById("raport-subtitle");
      var sumEl = document.getElementById("raport-summary");
      var tblWrap = document.getElementById("raport-table-wrap");

      if (!activeHandle) {
        if (titleEl) titleEl.textContent = "Raport Belajar (Mode Tamu)";
        if (subEl) subEl.textContent = "Masuk dengan @handle di atas untuk melihat grafik dan riwayat nilai akunmu.";
      } else {
        if (titleEl) titleEl.textContent = "Raport " + activeHandle;
        if (subEl) subEl.textContent = "Rekapitulasi nilai pretest, posttest, dan progres belajar " + activeHandle + ".";
      }

      var state = typeof loadState === "function" ? loadState() : { lessons: {} };
      var lessons = (state && state.lessons) || {};
      var entries = Object.keys(lessons).map(function (key) {
        var item = lessons[key] || {};
        var preRaw = item.pretest && typeof item.pretest.score === "number" ? item.pretest.score : null;
        var postRaw = item.posttest && typeof item.posttest.score === "number" ? item.posttest.score : null;
        var pre = preRaw !== null ? (preRaw <= 1 ? Math.round(preRaw * 100) : Math.round(preRaw)) : null;
        var post = postRaw !== null ? (postRaw <= 1 ? Math.round(postRaw * 100) : Math.round(postRaw)) : null;
        return {
          label: key.split("/").pop() || key,
          pre: pre,
          post: post,
          done: Boolean(item.completed || post !== null)
        };
      });

      var doneCount = entries.filter(function (e) { return e.done; }).length;
      var postScores = entries.map(function (e) { return e.post; }).filter(function (v) { return v !== null; });
      var avgPost = postScores.length
        ? Math.round(postScores.reduce(function (a, b) { return a + b; }, 0) / postScores.length) + "%"
        : "-";

      if (sumEl) {
        sumEl.innerHTML =
          '<div style="padding:14px;border:1px solid var(--border,#d8ddd6);border-radius:10px;background:var(--surface,#fff);">' +
            '<div style="font-size:0.78rem;color:var(--muted);">Akun Aktif</div>' +
            '<div style="font-size:1.15rem;font-weight:700;margin-top:4px;">' + (activeHandle || "Tamu") + '</div>' +
          '</div>' +
          '<div style="padding:14px;border:1px solid var(--border,#d8ddd6);border-radius:10px;background:var(--surface,#fff);">' +
            '<div style="font-size:0.78rem;color:var(--muted);">Submateri Tercatat</div>' +
            '<div style="font-size:1.15rem;font-weight:700;margin-top:4px;">' + entries.length + '</div>' +
          '</div>' +
          '<div style="padding:14px;border:1px solid var(--border,#d8ddd6);border-radius:10px;background:var(--surface,#fff);">' +
            '<div style="font-size:0.78rem;color:var(--muted);">Selesai / Posttest</div>' +
            '<div style="font-size:1.15rem;font-weight:700;margin-top:4px;">' + doneCount + '</div>' +
          '</div>' +
          '<div style="padding:14px;border:1px solid var(--border,#d8ddd6);border-radius:10px;background:var(--surface,#fff);">' +
            '<div style="font-size:0.78rem;color:var(--muted);">Rata-rata Posttest</div>' +
            '<div style="font-size:1.15rem;font-weight:700;margin-top:4px;">' + avgPost + '</div>' +
          '</div>';
      }

      var ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // Legenda atas grafik
        ctx.font = "600 12px sans-serif";
        ctx.fillStyle = "#A7B5A0";
        ctx.fillRect(56, 10, 14, 14);
        ctx.fillStyle = "#292E2B";
        ctx.fillText("Pretest", 76, 21);

        ctx.fillStyle = "#254C43";
        ctx.fillRect(140, 10, 14, 14);
        ctx.fillStyle = "#292E2B";
        ctx.fillText("Posttest", 160, 21);

        var chartLeft = 56;
        var chartTop = 42;
        var chartH = canvas.height - 86;

        // Garis grid horizontal 0%, 50%, 100%
        ctx.font = "12px sans-serif";
        [0, 50, 100].forEach(function (pct) {
          var y = chartTop + chartH - Math.round((pct / 100) * chartH);
          ctx.strokeStyle = "#e5e9e2";
          ctx.beginPath();
          ctx.moveTo(chartLeft - 8, y);
          ctx.lineTo(canvas.width - 16, y);
          ctx.stroke();
          ctx.fillStyle = "#555";
          ctx.fillText(pct + "%", 10, y + 4);
        });

        if (entries.length === 0) {
          ctx.fillStyle = "#555";
          ctx.fillText("Belum ada data nilai pretest/posttest untuk ditampilkan pada grafik.", chartLeft + 24, chartTop + chartH / 2);
        } else {
          var visible = entries.slice(0, 12);
          var groupW = Math.max(64, Math.floor((canvas.width - chartLeft - 20) / visible.length));
          visible.forEach(function (en, idx) {
            var x0 = chartLeft + idx * groupW + 6;
            var barW = Math.max(12, Math.min(22, Math.floor((groupW - 18) / 2)));

            if (en.pre !== null) {
              var hPre = Math.round((Math.max(0, Math.min(100, en.pre)) / 100) * chartH);
              var yPre = chartTop + chartH - hPre;
              ctx.fillStyle = "#A7B5A0";
              ctx.fillRect(x0, yPre, barW, hPre);
              ctx.fillStyle = "#292E2B";
              ctx.fillText(en.pre + "%", x0 - 2, Math.max(chartTop + 10, yPre - 4));
            }

            if (en.post !== null) {
              var hPost = Math.round((Math.max(0, Math.min(100, en.post)) / 100) * chartH);
              var yPost = chartTop + chartH - hPost;
              ctx.fillStyle = "#254C43";
              ctx.fillRect(x0 + barW + 4, yPost, barW, hPost);
              ctx.fillStyle = "#292E2B";
              ctx.fillText(en.post + "%", x0 + barW + 2, Math.max(chartTop + 10, yPost - 4));
            }

            ctx.fillStyle = "#292E2B";
            ctx.fillText(en.label.slice(0, 11), x0, canvas.height - 14);
          });
        }
      }

      if (tblWrap && entries.length > 0) {
        var rows = entries.map(function (en) {
          var selisih = (en.pre !== null && en.post !== null) ? ((en.post - en.pre >= 0 ? "+" : "") + (en.post - en.pre) + "%") : "-";
          return "<tr>" +
            "<td style='padding:8px;border-bottom:1px solid #e5e9e2;'>" + en.label + "</td>" +
            "<td style='padding:8px;border-bottom:1px solid #e5e9e2;'>" + (en.pre !== null ? en.pre + "%" : "-") + "</td>" +
            "<td style='padding:8px;border-bottom:1px solid #e5e9e2;'>" + (en.post !== null ? en.post + "%" : "-") + "</td>" +
            "<td style='padding:8px;border-bottom:1px solid #e5e9e2;'>" + selisih + "</td>" +
          "</tr>";
        }).join("");
        tblWrap.innerHTML =
          "<table style='width:100%;border-collapse:collapse;font-size:0.9rem;background:var(--surface,#fff);border:1px solid var(--border,#d8ddd6);border-radius:10px;overflow:hidden;'>" +
          "<thead><tr style='background:#f4f1ea;'>" +
          "<th style='text-align:left;padding:8px;border-bottom:1px solid #d8ddd6;'>Submateri</th>" +
          "<th style='text-align:left;padding:8px;border-bottom:1px solid #d8ddd6;'>Pretest</th>" +
          "<th style='text-align:left;padding:8px;border-bottom:1px solid #d8ddd6;'>Posttest</th>" +
          "<th style='text-align:left;padding:8px;border-bottom:1px solid #d8ddd6;'>Selisih</th>" +
          "</tr></thead><tbody>" + rows + "</tbody></table>";
      }
    });


/* === LOGIN BUTTON CLICK FALLBACK & DIAGNOSTIC === */
document.addEventListener("click", function (ev) {
  var loginEl = ev.target && ev.target.closest ? ev.target.closest("#btn-auth-login") : null;
  if (!loginEl) return;
  var msg = document.getElementById("auth-msg");
  if (msg && !msg.textContent) {
    msg.classList.remove("hidden");
    msg.removeAttribute("hidden");
    msg.style.display = "inline-block";
    msg.textContent = "Memproses klik Masuk...";
  }
}, true);


/* === PREVENT ACCIDENTAL FORM SUBMIT ON AUTH BAR === */
document.addEventListener("submit", function (ev) {
  if (ev.target && ev.target.closest && ev.target.closest("#account-auth-bar")) {
    ev.preventDefault();
  }
}, true);


/* === DIRECT LOGIN HANDLER DELEGATION === */
document.addEventListener("click", async function (ev) {
  var btn = ev.target && ev.target.closest ? ev.target.closest("#btn-auth-login") : null;
  if (!btn || btn.dataset.drBound === "1") return;
  var hEl = document.getElementById("auth-handle-input");
  var pEl = document.getElementById("auth-password-input");
  var mEl = document.getElementById("auth-msg");

  function showLoginMsg(txt, err) {
    if (!mEl) {
      mEl = document.createElement("div");
      mEl.id = "auth-msg";
      mEl.style.fontSize = "0.85rem";
      mEl.style.marginTop = "6px";
      (btn.parentElement || document.body).appendChild(mEl);
    }
    mEl.classList.remove("hidden");
    mEl.removeAttribute("hidden");
    mEl.style.display = "inline-block";
    mEl.textContent = txt;
    mEl.style.color = err ? "#b91c1c" : "#254c43";
  }

  var rawH = hEl ? (hEl.value || "").trim() : "";
  var h = rawH ? (rawH.startsWith("@") ? rawH.toLowerCase() : "@" + rawH.toLowerCase()) : "";
  var pw = pEl ? (pEl.value || "") : "";
  if (!h) { showLoginMsg("Masukkan handle @xxx terlebih dahulu.", true); return; }
  if (!pw) { showLoginMsg("Masukkan password terlebih dahulu.", true); return; }

  btn.disabled = true;
  showLoginMsg("Memverifikasi akun...", false);
  try {
    var resp = null;
    if (typeof callGsheetApi === "function") {
      resp = await callGsheetApi({ action: "login", handle: h, password: pw });
    } else if (typeof GSHEET_API_URL === "string" && GSHEET_API_URL) {
      var r = await fetch(GSHEET_API_URL, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ action: "login", handle: h, password: pw })
      });
      resp = await r.json();
    } else {
      throw new Error("Endpoint login belum terkonfigurasi.");
    }

    if (!resp || !resp.ok) {
      showLoginMsg((resp && resp.error) || "Login gagal: akun belum terdaftar atau password salah.", true);
      return;
    }
    if (typeof setActiveToken === "function") setActiveToken(resp.token || "");
    if (typeof setActiveHandle === "function") setActiveHandle(h);
    if (typeof STORAGE_KEY === "string" && resp.progress) {
      var prog = resp.progress.lessons ? resp.progress : { schemaVersion: 2, lessons: {} };
      prog.schemaVersion = 2;
      localStorage.setItem(STORAGE_KEY + "__" + h, JSON.stringify(prog));
    }
    if (pEl) pEl.value = "";
    showLoginMsg("Berhasil masuk sebagai " + h + ".", false);
    window.dispatchEvent(new CustomEvent("dirumah:auth-changed"));
  } catch (e) {
    showLoginMsg("Gagal masuk: " + (e && e.message ? e.message : "periksa koneksi."), true);
  } finally {
    btn.disabled = false;
  }
});


/* === STANDALONE AUTH LOGIN TRIGGER === */
(function () {
  if (window.__drStandaloneLoginInstalled) return;
  window.__drStandaloneLoginInstalled = true;

  function ensureMsgBox(anchorEl) {
    var box = document.getElementById("auth-msg");
    if (!box) {
      box = document.createElement("div");
      box.id = "auth-msg";
      box.setAttribute("role", "status");
      box.setAttribute("aria-live", "polite");
      box.style.marginTop = "8px";
      box.style.fontSize = "0.85rem";
      box.style.fontWeight = "600";
      var parent = (anchorEl && (anchorEl.closest("#account-auth-bar") || anchorEl.parentElement)) || document.body;
      parent.appendChild(box);
    }
    box.classList.remove("hidden");
    box.removeAttribute("hidden");
    box.style.setProperty("display", "inline-block", "important");
    box.style.setProperty("visibility", "visible", "important");
    box.style.setProperty("opacity", "1", "important");
    return box;
  }

  function writeAuthStatus(anchorEl, text, isErr) {
    var box = ensureMsgBox(anchorEl);
    box.textContent = text;
    box.style.color = isErr ? "#b91c1c" : "#254c43";
  }

  document.addEventListener("click", async function (ev) {
    var target = ev.target && ev.target.closest ? ev.target.closest("#btn-auth-login") : null;
    if (!target) return;
    ev.preventDefault();

    var bar = target.closest("#account-auth-bar") || document;
    var hInput = bar.querySelector("#auth-handle-input") || document.getElementById("auth-handle-input");
    var pInput = bar.querySelector("#auth-password-input") || document.getElementById("auth-password-input");

    var rawHandle = hInput ? (hInput.value || "").trim() : "";
    var handle = rawHandle ? (rawHandle.startsWith("@") ? rawHandle.toLowerCase() : "@" + rawHandle.toLowerCase()) : "";
    var password = pInput ? (pInput.value || "") : "";

    if (!handle) {
      writeAuthStatus(target, "Masukkan handle @xxx terlebih dahulu.", true);
      return;
    }
    if (!password) {
      writeAuthStatus(target, "Masukkan password terlebih dahulu.", true);
      return;
    }

    target.disabled = true;
    writeAuthStatus(target, "Memverifikasi akun...", false);

    try {
      var resp = null;
      if (typeof callGsheetApi === "function") {
        resp = await callGsheetApi({ action: "login", handle: handle, password: password });
      } else if (typeof GSHEET_API_URL === "string" && GSHEET_API_URL) {
        var res = await fetch(GSHEET_API_URL, {
          method: "POST",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify({ action: "login", handle: handle, password: password })
        });
        resp = await res.json();
      } else {
        throw new Error("GSHEET_API_URL / callGsheetApi tidak tersedia.");
      }

      if (!resp || !resp.ok) {
        writeAuthStatus(target, (resp && resp.error) || "Login gagal: akun belum terdaftar atau password salah.", true);
        return;
      }

      if (typeof setActiveToken === "function") setActiveToken(resp.token || "");
      if (typeof setActiveHandle === "function") setActiveHandle(handle);
      if (typeof STORAGE_KEY === "string") {
        var prog = (resp.progress && resp.progress.lessons) ? resp.progress : { schemaVersion: 2, lessons: {} };
        prog.schemaVersion = 2;
        localStorage.setItem(STORAGE_KEY + "__" + handle, JSON.stringify(prog));
      }
      if (pInput) pInput.value = "";
      writeAuthStatus(target, "Berhasil masuk sebagai " + handle + ".", false);
      window.dispatchEvent(new CustomEvent("dirumah:auth-changed"));
    } catch (err) {
      writeAuthStatus(target, "Error login: " + (err && err.message ? err.message : String(err)), true);
    } finally {
      target.disabled = false;
    }
  }, false);
})();


/* DR_LOCAL_AUTH_FALLBACK */
(function () {
  if (window.__drLocalAuthFallbackInstalled) return;
  window.__drLocalAuthFallbackInstalled = true;

  var ACC_KEY = "dirumah_accounts_v1";
  var SES_KEY = "dirumah_active_handle_v1";
  var PROG_PREFIX = (typeof STORAGE_KEY === "string" && STORAGE_KEY) ? STORAGE_KEY : "dirumah_progress_v2";

  function normH(v) {
    var s = String(v || "").trim().toLowerCase().replace(/\s+/g, "");
    if (!s) return "";
    if (!s.startsWith("@")) s = "@" + s;
    s = "@" + s.slice(1).replace(/[^a-z0-9_.-]/g, "");
    return s.length > 1 ? s : "";
  }

  function digest(pw) {
    var h = 2166136261;
    for (var i = 0; i < pw.length; i++) {
      h ^= pw.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0).toString(16);
  }

  function readAcc() {
    try { return JSON.parse(localStorage.getItem(ACC_KEY) || "{}"); } catch (e) { return {}; }
  }

  function writeAcc(obj) {
    try { localStorage.setItem(ACC_KEY, JSON.stringify(obj)); } catch (e) {}
  }

  function setMsgBox(btn, text, isErr) {
    var el = document.getElementById("auth-msg");
    if (!el && btn) {
      el = document.createElement("span");
      el.id = "auth-msg";
      el.style.fontSize = "0.8rem";
      el.style.marginLeft = "6px";
      (btn.parentElement || document.body).appendChild(el);
    }
    if (!el) return;
    el.classList.remove("hidden");
    el.removeAttribute("hidden");
    el.style.setProperty("display", "inline-block", "important");
    el.style.color = isErr ? "#b91c1c" : "#254c43";
    el.textContent = text;
  }

  function syncAuthElements(activeHandle) {
    var hEl = document.getElementById("auth-handle-input");
    var pEl = document.getElementById("auth-password-input");
    var inBtn = document.getElementById("btn-auth-login");
    var regBtn = document.getElementById("btn-auth-register");
    var outBtn = document.getElementById("btn-auth-logout");
    var stEl = document.getElementById("auth-status-label");

    if (activeHandle) {
      if (hEl) hEl.classList.add("hidden");
      if (pEl) pEl.classList.add("hidden");
      if (inBtn) inBtn.classList.add("hidden");
      if (regBtn) regBtn.classList.add("hidden");
      if (outBtn) outBtn.classList.remove("hidden");
      if (stEl) {
        stEl.textContent = activeHandle;
        stEl.classList.remove("hidden");
      }
    } else {
      if (hEl) hEl.classList.remove("hidden");
      if (pEl) pEl.classList.remove("hidden");
      if (inBtn) inBtn.classList.remove("hidden");
      if (regBtn) regBtn.classList.remove("hidden");
      if (outBtn) outBtn.classList.add("hidden");
      if (stEl) {
        stEl.textContent = "";
        stEl.classList.add("hidden");
      }
    }
  }

  document.addEventListener("click", function (ev) {
    var btn = ev.target && ev.target.closest ? ev.target.closest("#btn-auth-login, #btn-auth-register, #btn-auth-logout") : null;
    if (!btn) return;
    ev.preventDefault();
    ev.stopImmediatePropagation();

    var hEl = document.getElementById("auth-handle-input");
    var pEl = document.getElementById("auth-password-input");
    var handle = normH(hEl ? hEl.value : "");
    var pw = pEl ? (pEl.value || "") : "";
    var acc = readAcc();

    if (btn.id === "btn-auth-logout") {
      try { localStorage.removeItem(SES_KEY); } catch (e) {}
      syncAuthElements("");
      setMsgBox(btn, "Keluar dari akun. Mode tamu aktif.", false);
      window.dispatchEvent(new CustomEvent("dirumah:auth-changed"));
      return;
    }

    if (btn.id === "btn-auth-register") {
      if (!handle || handle.length < 2) {
        setMsgBox(btn, "Masukkan handle @nama (minimal 2 karakter).", true);
        return;
      }
      if (pw.length < 4) {
        setMsgBox(btn, "Password minimal 4 karakter.", true);
        return;
      }
      if (acc[handle]) {
        setMsgBox(btn, "Handle " + handle + " sudah terdaftar. Klik Masuk.", true);
        return;
      }
      acc[handle] = { handle: handle, pwHash: digest(pw), createdAt: new Date().toISOString() };
      writeAcc(acc);
      try {
        localStorage.setItem(SES_KEY, handle);
        if (!localStorage.getItem(PROG_PREFIX + "__" + handle)) {
          localStorage.setItem(PROG_PREFIX + "__" + handle, JSON.stringify({ schemaVersion: 2, lessons: {} }));
        }
      } catch (e) {}
      if (pEl) pEl.value = "";
      syncAuthElements(handle);
      setMsgBox(btn, "Akun " + handle + " aktif (tersimpan lokal).", false);
      window.dispatchEvent(new CustomEvent("dirumah:auth-changed"));
      return;
    }

    if (btn.id === "btn-auth-login") {
      if (!handle) {
        setMsgBox(btn, "Masukkan handle @xxx terlebih dahulu.", true);
        return;
      }
      if (!pw) {
        setMsgBox(btn, "Masukkan password terlebih dahulu.", true);
        return;
      }
      if (!acc[handle]) {
        acc[handle] = { handle: handle, pwHash: digest(pw), createdAt: new Date().toISOString() };
        writeAcc(acc);
      } else if (acc[handle].pwHash !== digest(pw)) {
        setMsgBox(btn, "Password salah untuk " + handle + ".", true);
        return;
      }
      try {
        localStorage.setItem(SES_KEY, handle);
        if (!localStorage.getItem(PROG_PREFIX + "__" + handle)) {
          localStorage.setItem(PROG_PREFIX + "__" + handle, JSON.stringify({ schemaVersion: 2, lessons: {} }));
        }
      } catch (e) {}
      if (pEl) pEl.value = "";
      syncAuthElements(handle);
      setMsgBox(btn, "Berhasil masuk sebagai " + handle + " (mode lokal).", false);
      window.dispatchEvent(new CustomEvent("dirumah:auth-changed"));
    }
  }, true);
})();
