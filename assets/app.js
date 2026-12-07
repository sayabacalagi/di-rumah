/* === ACCOUNT TOGGLE RESCUE === */
(function () {
  function toggleAccountBarFallback(triggerEl) {
    var bar =
      document.getElementById("account-auth-bar") ||
      document.querySelector("[data-account-panel], .account-auth-bar, #dr-account-panel");
    if (!bar) return false;
    var willCollapse = !bar.classList.contains("is-collapsed");
    bar.classList.toggle("is-collapsed", willCollapse);
    bar.classList.remove("hidden");
    bar.style.removeProperty("display");
    var btn = triggerEl || document.getElementById("dr-account-toggle");
    if (btn) btn.setAttribute("aria-expanded", String(!willCollapse));
    return true;
  }

  document.addEventListener("click", function (e) {
    var toggleBtn = e.target.closest(
      "#dr-account-toggle, [data-account-toggle], button[aria-controls='account-auth-bar']"
    );
    if (!toggleBtn) return;
    e.preventDefault();
    toggleAccountBarFallback(toggleBtn);
  }, true);
})();

(function () {
  const STORAGE_KEY = "dirumah_progress_v2";
  const LEGACY_KEY = "dirumah_progress_v1";
  const ACCOUNTS_KEY = "dirumah_accounts_v1";
  const SESSION_KEY = "dirumah_active_handle_v1";
  const REQUESTS_KEY = "dirumah_material_requests_v1";
  const THEME_KEY = "dirumah_theme_v1";
  const TOKEN_KEY = "dirumah_active_token_v1";
  const GSHEET_API_URL = "https://script.google.com/macros/s/AKfycbxCrwRgC-5O04UQEpXmHhV9chB8xRvKY9kaF3yO0vX0um4Bnos2iTfB3o1tjhEdwAVxkA/exec";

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
      redirect: "follow",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify((payload && !payload.token && typeof getActiveToken === "function" && getActiveToken()) ? Object.assign({}, payload, { token: getActiveToken() }) : payload)
    });
    const text = await res.text();
    const parsed = safeJsonParse(text, null);
    if (!parsed) throw new Error("Respons server tidak valid.");
    return parsed;
  }

  function syncProgressToGsheet(handle, state) {
    const token = getActiveToken();
    if (!handle || !token || !GSHEET_API_URL) return;
    showSyncPill("Menyimpan progres…", false, 0);
    callGsheetApi({
      action: "save_progress",
      handle,
      token,
      progress: state
    }).then((res) => {
      if (res && res.ok) showSyncPill("Progres tersimpan", false, 1800);
      else {
            const mapped = mapBackendError(res && res.error, "sync");
            showSyncPill(mapped.sessionExpired ? "Sesi berakhir" : "Belum tersinkron", true, 0);
            drNotify({
              type: mapped.type,
              title: mapped.title,
              message: mapped.message,
              persist: Boolean(mapped.sessionExpired),
              actionLabel: mapped.sessionExpired ? "Masuk kembali" : "Coba lagi",
              onAction: () => {
                if (mapped.sessionExpired) {
                  if (typeof saveReturnPath === "function") saveReturnPath(window.location.pathname + window.location.search);
                  window.location.href = "/auth.html?mode=login&returnTo=%2Fraport.html";
                } else {
                  syncProgressToGsheet(handle, state);
                }
              }
            });
          }
    }).catch(() => {
      showSyncPill("Belum tersinkron (tersimpan lokal)", true, 0); showSyncRetryOption(handle, state);
    });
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
      window.dispatchEvent(new CustomEvent("dirumah:theme-changed"));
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

    if (statusEl && !statusEl.dataset.drRaportClickBound) {
      statusEl.dataset.drRaportClickBound = "1";
      statusEl.style.cursor = "pointer";
      statusEl.title = "Buka halaman Raport Belajar";
      statusEl.addEventListener("click", (ev) => {
        if (!getActiveHandle()) return;
        if (statusEl.tagName !== "A") {
          ev.preventDefault();
          window.location.href = "/raport.html";
        } else {
          statusEl.setAttribute("href", "/raport.html");
        }
      });
    }

    function refreshAuthUI() {
      const active = getActiveHandle();
      if (active) {
        if (statusEl) {
          statusEl.textContent = active;
          if (bar.querySelector(".dr-header-auth-entry")) {
            statusEl.classList.add("hidden");
            statusEl.style.setProperty("display", "none", "important");
          } else {
            statusEl.classList.remove("hidden");
            statusEl.style.setProperty("display", "inline-flex", "important");
            statusEl.style.fontWeight = "600";
          }
        }
        [handleInput, pwInput, loginBtn, registerBtn].forEach((el) => {
          if (!el) return;
          el.classList.add("hidden");
          el.style.setProperty("display", "none", "important");
        });
        if (logoutBtn) {
          logoutBtn.classList.remove("hidden");
          logoutBtn.style.removeProperty("display");
        }
      } else {
        if (statusEl) {
          statusEl.textContent = "";
          statusEl.classList.add("hidden");
          statusEl.style.setProperty("display", "none", "important");
        }
        [handleInput, pwInput].forEach((el) => {
          if (!el) return;
          el.classList.remove("hidden");
          el.style.setProperty("display", "inline-block", "important");
        });
        [loginBtn, registerBtn].forEach((el) => {
          if (!el) return;
          el.classList.remove("hidden");
          el.style.removeProperty("display");
        });
        if (logoutBtn) {
          logoutBtn.classList.add("hidden");
          logoutBtn.style.setProperty("display", "none", "important");
        }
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
        if (pw.length < 8) {
          setMsg("Password minimal 8 karakter (boleh memakai frasa panjang).", true);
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
          acc[h] = { handle: h, createdAt: new Date().toISOString() };
          saveAccounts(acc);
          setActiveToken(resp.token || "");
          setActiveHandle(h); if (typeof resp !== "undefined" && resp && resp.recoveryCode && typeof showRecoveryCodeModal === "function") { showRecoveryCodeModal(h, resp.recoveryCode); }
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
            setMsg(resp.error || "Handle atau password salah.", true);
            return;
          }
          const acc = loadAccounts();
          acc[h] = { handle: h, createdAt: new Date().toISOString() };
          saveAccounts(acc);
          setActiveToken(resp.token || "");
          setActiveHandle(h); if (typeof resp !== "undefined" && resp && resp.recoveryCode && typeof showRecoveryCodeModal === "function") { showRecoveryCodeModal(h, resp.recoveryCode); }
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
        statusEl.textContent = `Usulan "${topVal}" sudah masuk antrean. Terima kasih sudah ikut melengkapi di-rumah.`;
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
          s1.textContent = "1. Materi Bacaan";
          s2.className = lessonState.completed ? "stage-step completed" : "stage-step active";
          s3.className = lessonState.completed ? "stage-step completed" : "stage-step";
          s3.textContent = lessonState.completed ? "3. Selesai Dibaca ✓" : "3. Tandai Selesai";
          return;
        }

        if (lessonState.pretest && lessonState.pretest.submitted) {
          s1.className = "stage-step completed";
          s1.textContent = `1. Pretest • Skor ${lessonState.pretest.score}%`;
          s2.className = "stage-step active";
        } else {
          s1.className = "stage-step active";
          s1.textContent = "1. Pretest • Cek Baseline";
        }

        if (lessonState.posttest && lessonState.posttest.submitted) {
          s2.className = "stage-step completed";
          s3.className = "stage-step completed";
          s3.textContent = `3. Posttest • Final ${lessonState.posttest.score}%`;
        } else if (lessonState.pretest && lessonState.pretest.submitted) {
          s3.className = "stage-step active";
          s3.textContent = "3. Posttest • Skor Final";
        } else {
          s3.className = "stage-step";
          s3.textContent = "3. Posttest • Skor Final";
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

      function formatTimerMMSS(sec) {
        const s = Math.max(0, Math.floor(sec));
        const mm = String(Math.floor(s / 60)).padStart(2, "0");
        const ss = String(s % 60).padStart(2, "0");
        return `${mm}:${ss}`;
      }

      function renderQuiz(container, items, mode, savedRecord) {
        const listEl = container.querySelector(".q-list");
        const toolbarEl = container.querySelector(".quiz-toolbar");
        const submitBtn = container.querySelector(".btn-submit-quiz");
        const lockBadge = container.querySelector(".lock-badge");
        const resultBox = container.querySelector(".score-result-banner");
        const counterEl = container.querySelector(".quiz-counter");
        const alertEl = container.querySelector(".inline-alert");
        const reviewEl = container.querySelector(".review-panel");

        // Bersihkan timer & gate lama bila renderQuiz dipanggil ulang
        if (container._drTimerId) {
          clearInterval(container._drTimerId);
          container._drTimerId = null;
        }
        if (container._drVisHandler) {
          document.removeEventListener("visibilitychange", container._drVisHandler);
          container._drVisHandler = null;
        }
        const oldTimerBar = container.querySelector(".dr-quiz-timer-bar");
        if (oldTimerBar) oldTimerBar.remove();
        const oldStartGate = container.querySelector(".dr-quiz-start-gate");
        if (oldStartGate) oldStartGate.remove();

        const draftKey = `${mode}_draft`;
        const deadlineKey = `${mode}_deadline`;
        const startedKey = `${mode}_startedAt`;
        if (!lessonState.drafts[draftKey]) lessonState.drafts[draftKey] = {};
        const draftAnswers = lessonState.drafts[draftKey];
        const durationSecTotal = Math.max(5, items.length) * 60;
        const durationMin = Math.round(durationSecTotal / 60);

        function updateCounter() {
          if (!counterEl) return;
          const source = savedRecord && savedRecord.submitted ? savedRecord.answers : draftAnswers;
          const answeredCount = items.filter((e) => Boolean(source[e.origIdx])).length;
          counterEl.textContent = `Terjawab: ${answeredCount} / ${items.length} soal`;
        }

        function commitQuizLock(isTimedOut) {
          if (lessonState[mode] && lessonState[mode].submitted) return;
          if (container._drTimerId) {
            clearInterval(container._drTimerId);
            container._drTimerId = null;
          }
          if (container._drVisHandler) {
            document.removeEventListener("visibilitychange", container._drVisHandler);
            container._drVisHandler = null;
          }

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

          const startTs = Number(lessonState.drafts[startedKey]) || Date.now();
          const elapsedSec = isTimedOut
            ? durationSecTotal
            : Math.max(1, Math.min(durationSecTotal, Math.round((Date.now() - startTs) / 1000)));

          const score = Math.round((correct / items.length) * 100);
          const record = {
            submitted: true,
            timedOut: Boolean(isTimedOut),
            score,
            correct,
            total: items.length,
            answers: finalAnswers,
            wrongIndices,
            submittedAt: new Date().toISOString(),
            durationSec: elapsedSec
          };

          lessonState[mode] = record;
          if (mode === "posttest") lessonState.completed = true;
          delete lessonState.drafts[draftKey];
          delete lessonState.drafts[deadlineKey];
          delete lessonState.drafts[startedKey];
          saveState(state);

          renderQuiz(container, items, mode, record);
          showScoreBanner(resultBox, mode, record, true);
          if (mode === "pretest") {
            unlockMaterialAndBroty(record);
          }
          updateStageBar();

          if (isTimedOut && typeof drNotify === "function") {
            drNotify({
              type: "warning",
              title: "Waktu pengerjaan habis",
              message: `Jawaban ${mode === "pretest" ? "Pretest" : "Posttest"} dikunci otomatis sesuai pilihan terakhir.`
            });
          }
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
          listEl.classList.remove("hidden");
          if (toolbarEl) toolbarEl.classList.remove("hidden");
          submitBtn.disabled = true;
          submitBtn.textContent = mode === "pretest" ? "Pretest Selesai • Terkunci" : "Posttest Final • Terkunci";
          lockBadge.className = "lock-badge";
          const durTxt = typeof savedRecord.durationSec === "number" ? ` • ${formatTimerMMSS(savedRecord.durationSec)}` : "";
          lockBadge.textContent = savedRecord.timedOut
            ? `WAKTU HABIS • TERKUNCI OTOMATIS (TIDAK BISA DIULANG)${durTxt}`
            : `FINAL • TERKUNCI (TIDAK BISA DIULANG)${durTxt}`;
          if (reviewEl) reviewEl.classList.add("hidden");
          if (alertEl) alertEl.classList.add("hidden");
          showScoreBanner(resultBox, mode, savedRecord, false);
          return;
        }

        // Mode aktif (belum disubmit)
        submitBtn.disabled = false;
        submitBtn.textContent = mode === "pretest" ? "Cek & Kunci Pretest" : "Cek & Finalisasi Posttest";
        lockBadge.className = "lock-badge unlocked";
        lockBadge.textContent = `1x ATTEMPT • ${durationMin} MENIT`;
        resultBox.classList.add("hidden");

        function startActiveTimer(deadlineMs) {
          listEl.classList.remove("hidden");
          if (toolbarEl) toolbarEl.classList.remove("hidden");

          const timerBar = document.createElement("div");
          timerBar.className = "dr-quiz-timer-bar";
          timerBar.setAttribute("role", "timer");
          timerBar.setAttribute("aria-live", "off");
          timerBar.innerHTML = `
            <span class="dr-quiz-timer-label">Waktu ${mode === "pretest" ? "Pretest" : "Posttest"}</span>
            <strong class="dr-quiz-timer-clock">${formatTimerMMSS(durationSecTotal)}</strong>
            <span class="dr-quiz-timer-hint">Terkunci otomatis saat 00:00</span>
          `;
          listEl.parentNode.insertBefore(timerBar, listEl);
          const clockEl = timerBar.querySelector(".dr-quiz-timer-clock");

          const tick = () => {
            const remSec = Math.ceil((deadlineMs - Date.now()) / 1000);
            if (remSec <= 0) {
              clockEl.textContent = "00:00";
              timerBar.classList.add("is-danger");
              commitQuizLock(true);
              return;
            }
            clockEl.textContent = formatTimerMMSS(remSec);
            timerBar.classList.toggle("is-warning", remSec <= 180 && remSec > 60);
            timerBar.classList.toggle("is-danger", remSec <= 60);
          };

          tick();
          if (!lessonState[mode] || !lessonState[mode].submitted) {
            container._drTimerId = setInterval(tick, 1000);
            container._drVisHandler = () => {
              if (!document.hidden) tick();
            };
            document.addEventListener("visibilitychange", container._drVisHandler);
          }
        }

        const existingDeadline = Number(lessonState.drafts[deadlineKey]) || 0;
        if (existingDeadline > 0) {
          // Sudah pernah dimulai sebelumnya: lanjutkan hitung mundur (atau kunci langsung jika sudah lewat)
          if (Date.now() >= existingDeadline) {
            commitQuizLock(true);
            return;
          }
          startActiveTimer(existingDeadline);
        } else {
          // Tampilkan gerbang Mulai agar waktu tidak terbuang saat membaca materi / sebelum siap
          listEl.classList.add("hidden");
          if (toolbarEl) toolbarEl.classList.add("hidden");
          const startGate = document.createElement("div");
          startGate.className = "dr-quiz-start-gate";
          const labelMode = mode === "pretest" ? "Pretest" : "Posttest";
          startGate.innerHTML = `
            <p class="dr-quiz-start-title">Siap mengerjakan ${labelMode}?</p>
            <p class="dr-quiz-start-desc">Durasi pengerjaan <strong>${durationMin} menit</strong> untuk <strong>${items.length} soal</strong>. Hitung mundur berjalan segera setelah tombol di bawah diklik, dan jawaban akan <strong>dikunci otomatis</strong> saat waktu habis.</p>
            <button type="button" class="btn dr-btn dr-btn-primary dr-btn-start-quiz">Mulai ${labelMode} (${durationMin} Menit)</button>
          `;
          listEl.parentNode.insertBefore(startGate, listEl);

          startGate.querySelector(".dr-btn-start-quiz").addEventListener("click", () => {
            const now = Date.now();
            const newDeadline = now + durationSecTotal * 1000;
            lessonState.drafts[startedKey] = now;
            lessonState.drafts[deadlineKey] = newDeadline;
            saveState(state);
            startGate.remove();
            startActiveTimer(newDeadline);
          });
        }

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
            commitQuizLock(false);
          });

          reviewEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
        };
      }
      function showScoreBanner(box, mode, rec, shouldFocus) {
        box.classList.remove("hidden");
        const timeoutNote = rec && rec.timedOut ? `<p class="dr-quiz-timeout-note">Waktu pengerjaan habis — jawaban dikunci otomatis.</p>` : "";
        if (mode === "pretest") {
          box.innerHTML = `
            <h3>Nilai Pretest Kamu: ${rec.score}% (${rec.correct}/${rec.total} Benar)</h3>
            ${timeoutNote}
            <p style="margin:0;font-size:0.9rem;">Kunci jawaban masih terkunci supaya kamu nemuin sendiri di materi. <strong>Broty</strong> sudah tandai bagian yang paling perlu kamu cek di bawah.</p>
          `;
        } else {
          const preScore = lessonState.pretest ? lessonState.pretest.score : 0;
          const diff = rec.score - preScore;
          const diffTxt = diff > 0 ? `Naik +${diff}% dari Pretest!` : diff === 0 ? `Sama dengan Pretest (${preScore}%).` : `Turun ${Math.abs(diff)}% dari Pretest (${preScore}%).`;
          const brotyLines = [
            "Nice progress. Poin utamanya sudah masuk—tinggal review sebentar opsi yang masih merah.",
            "Solid. Bagian yang meleset cukup dibaca ulang sekilas di ringkasan.",
            "Sip, progresnya aman! Lihat label ✓ Benar dan ✗ Salah di atas buat evaluasi cepat."
          ];
          const pickLine = brotyLines[hashSeed(slug) % brotyLines.length];
          box.innerHTML = `
            <h3>Nilai Posttest Akhir: ${rec.score}% (${rec.correct}/${rec.total} Benar) — ${diffTxt}</h3>
            ${timeoutNote}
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
            <p>Tetap cek ringkasan dan poin klinis di bawah sebelum kunci skor Posttest.</p>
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
          <p>Baseline sudah terpetakan. Ada <strong>${wrongIndices.length} poin</strong> dari Pretest yang perlu kamu fokuskan saat membaca:</p>
          <ul style="margin:6px 0 10px;padding-left:20px;">${missedListHtml}</ul>
          <p>Broty sudah memberi <strong>sorotan</strong> pada bagian materi yang paling relevan di bawah. Pahami dulu, lalu lanjut ke Posttest.</p>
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
              tag.textContent = `🩺Fokus Broty (Pretest #${idx + 1})`;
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
    // Toggle klik #dr-account-toggle ditangani ACCOUNT TOGGLE RESCUE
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
    thinking: { label: "Broty • Mode Fokus", fallback: "Cek baseline dulu sebelum bedah materi." },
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
    // 1. Pretest dibuat bersih tanpa banner redundan (cukup badge 1x ATTEMPT)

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
            <div class="dr-handle-gate-kicker">Masuk dengan @handle</div>
            <h2>Materi ini memerlukan akun @handle</h2>
          </div>
        </div>
        <p>Simpan progres, skor Pretest–Posttest, dan raport belajarmu lintas perangkat dengan akun <strong>@handle</strong>.</p>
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
          if (!opened) window.location.href = "/auth.html?mode=login&returnTo=%2Fraport.html";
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
      if (!opened) window.location.href = "/auth.html?mode=login&returnTo=%2Fraport.html";
    });

    window.addEventListener("dirumah:auth-changed", applyMaterialAccessGate);
    applyMaterialAccessGate();
  }

  /* === PHASE P3: KAOMOJI & READING PROGRESS === */
  const BROTY_KAOMOJI_POOLS = {
    explaining: [
      "(•̀ᴗ•́)و", "( ˙꒳˙ )", "(・∀・)", "(ง •̀_•́)ง", "( ˘͈ ᵕ ˘͈ )"
    ],
    thinking: [
      "(・_・?)", "(¬‿¬)", "( •_•)>⌐■-■", "( ˘•ω•˘ )"
    ],
    celebrating: [
      "\( ﾟヮﾟ)/", "(ﾉ◕ヮ◕)ﾉ*:･ﾟ✧", "(๑˃ᴗ˂)ﻭ", "٩(ˊᗜˋ*)و"
    ],
    empathy: [
      "(っ´ω`)ﾉ(╥ω╥)", "( •́ _ •̀ )", "(ง •̀_•́)ง", "( ´ ▽ ` )ﾉ"
    ],
    friends: [
      "(•̀ᴗ•́)و", "( ´ ▽ ` )ﾉ", "(๑•̀ㅂ•́)و✧"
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
    const barWrap = document.getElementById("lesson-scroll-bar");
    const fill = document.getElementById("lesson-scroll-fill");
    if (!barWrap || !fill) return;

    let rafId = 0;
    let lastPct = -1;

    const updateBar = () => {
      rafId = 0;
      const docEl = document.documentElement;
      const scrollTop = window.scrollY || docEl.scrollTop || 0;
      const maxScroll = Math.max(1, docEl.scrollHeight - window.innerHeight);
      const pct = Math.min(100, Math.max(0, (scrollTop / maxScroll) * 100));
      const rounded = Math.round(pct * 10) / 10;
      if (rounded === lastPct) return;
      lastPct = rounded;
      fill.style.width = rounded.toFixed(1) + "%";
      barWrap.setAttribute("aria-valuenow", String(Math.round(rounded)));
    };

    const scheduleUpdate = () => {
      if (!rafId) rafId = window.requestAnimationFrame(updateBar);
    };

    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate, { passive: true });
    window.addEventListener("dirumah:auth-changed", scheduleUpdate);
    scheduleUpdate();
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
          node.nodeValue = node.nodeValue.replace(/(Kata Broty)[^\n\r]*/i, "$1");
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


  function getChartPalette() {
    const isDark = document.documentElement.getAttribute("data-theme") === "dark";
    return {
      text: isDark ? "#EAEFEA" : "#292E2B",
      muted: isDark ? "#A9B5AE" : "#5B645F",
      grid: isDark ? "rgba(255, 255, 255, 0.12)" : "#E5E9E2",
      preBar: isDark ? "#88A08E" : "#A7B5A0",
      postBar: isDark ? "#4DB69B" : "#254C43"
    };
  }

  function initRaportPage() {
    const canvas = document.getElementById("raport-chart-canvas");
    if (!canvas) return;

    const titleEl = document.getElementById("raport-title");
    const subEl = document.getElementById("raport-subtitle");
    const sumEl = document.getElementById("raport-summary");
    const tblWrap = document.getElementById("raport-table-wrap");
    const chartSection = canvas.closest("section");

    function esc(s) {
      return String(s == null ? "" : s)
        .replace(/&/g, "&amp;").replace(/</g, "&lt;")
        .replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
    }

    function renderRaport() {
      const activeHandle = getActiveHandle();

      if (!activeHandle) {
        if (titleEl) titleEl.textContent = "Raport Belajar";
        if (subEl) subEl.textContent = "Rekap nilai Pretest, Posttest, dan grafik progres tersedia khusus akun @handle.";
        if (chartSection) chartSection.classList.add("dr-gate-hidden");
        if (tblWrap) tblWrap.innerHTML = "";
        if (sumEl) {
          sumEl.style.display = "block";
          sumEl.innerHTML = `
            <section class="dr-handle-gate" role="region" aria-label="Akun @handle diperlukan untuk Raport">
              <div class="dr-handle-gate-head">
                <img src="/images/Broty.png" alt="Broty" />
                <div>
                  <div class="dr-handle-gate-kicker">Akun @handle Diperlukan</div>
                  <h2>Materi ini memerlukan akun @handle</h2>
                </div>
              </div>
              <p>Raport belajar tersedia setelah kamu masuk dengan akun @handle.</p>
              <ul class="dr-gate-benefits">
                <li>Progres belajar &amp; riwayat submateri tersimpan otomatis.</li>
                <li>Perbandingan nilai Pretest dan Posttest tercatat jelas.</li>
                <li>Progres dapat disinkronkan lintas perangkat.</li>
              </ul>
              <div class="dr-handle-gate-actions">
                <button type="button" class="btn" id="btn-raport-focus-auth">Masuk / Buat @handle di Atas</button>
                <a href="/" class="btn btn-secondary">Kembali ke Beranda</a>
              </div>
            </section>`;
          const focusBtn = sumEl.querySelector("#btn-raport-focus-auth");
          if (focusBtn) {
            focusBtn.addEventListener("click", () => {
              const opened = typeof openAccountPrompt === "function"
                ? openAccountPrompt("Masukkan @handle dan password di atas untuk langsung membuka Raport Belajar.")
                : false;
              if (!opened) window.location.href = "/auth.html?mode=login&returnTo=%2Fraport.html";
            });
          }
        }
        return;
      }

      if (sumEl) sumEl.style.display = "";
      if (titleEl) titleEl.textContent = `Raport ${activeHandle}`;
      if (subEl) subEl.textContent = `Rekapitulasi nilai Pretest, Posttest, dan perkembangan belajar ${activeHandle}.`;

      const state = loadState();
      const lessons = (state && state.lessons && typeof state.lessons === "object") ? state.lessons : {};
      const entries = Object.keys(lessons).map((key) => {
        const item = lessons[key] || {};
        const pre = item.pretest && item.pretest.submitted && typeof item.pretest.score === "number"
          ? Math.round(item.pretest.score) : null;
        const postRaw = typeof getRealPosttestScore === "function" ? getRealPosttestScore(item) : (item.posttest && typeof item.posttest.score === "number" ? item.posttest.score : null);
        const post = postRaw !== null ? Math.round(postRaw) : null;
        const slugTail = key.split("/").pop() || key;
        const label = slugTail.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
        const done = typeof isLessonCompleted === "function" ? isLessonCompleted(item) : Boolean(item.completed || post !== null);
        return { key, label, pre, post, done };
      }).filter((e) => e.pre !== null || e.post !== null || e.done);

      const doneCount = entries.filter((e) => e.done).length;
      const preScores = entries.map((e) => e.pre).filter((v) => v !== null);
      const postScores = entries.map((e) => e.post).filter((v) => v !== null);
      const avgPre = preScores.length ? `${Math.round(preScores.reduce((a, b) => a + b, 0) / preScores.length)}%` : "-";
      const avgPost = postScores.length ? `${Math.round(postScores.reduce((a, b) => a + b, 0) / postScores.length)}%` : "-";

      if (sumEl) {
        sumEl.innerHTML =
          `<div style="padding:14px;border:1px solid var(--dr-border,#d8ddd6);border-radius:10px;background:var(--dr-surface-elevated,#fff);"><div style="font-size:0.78rem;color:var(--dr-ink-muted,#5A645E);">Akun Aktif</div><div style="font-size:1.15rem;font-weight:700;margin-top:4px;">${esc(activeHandle)}</div></div>` +
          `<div style="padding:14px;border:1px solid var(--dr-border,#d8ddd6);border-radius:10px;background:var(--dr-surface-elevated,#fff);"><div style="font-size:0.78rem;color:var(--dr-ink-muted,#5A645E);">Submateri Tercatat</div><div style="font-size:1.15rem;font-weight:700;margin-top:4px;">${entries.length}</div></div>` +
          `<div style="padding:14px;border:1px solid var(--dr-border,#d8ddd6);border-radius:10px;background:var(--dr-surface-elevated,#fff);"><div style="font-size:0.78rem;color:var(--dr-ink-muted,#5A645E);">Tuntas</div><div style="font-size:1.15rem;font-weight:700;margin-top:4px;">${doneCount}</div></div>` +
          `<div style="padding:14px;border:1px solid var(--dr-border,#d8ddd6);border-radius:10px;background:var(--dr-surface-elevated,#fff);"><div style="font-size:0.78rem;color:var(--dr-ink-muted,#5A645E);">Rata-rata Pre / Post</div><div style="font-size:1.15rem;font-weight:700;margin-top:4px;">${avgPre} / ${avgPost}</div></div>`;
      }

      if (entries.length === 0) {
        if (chartSection) chartSection.classList.add("dr-gate-hidden");
        if (tblWrap) {
          tblWrap.innerHTML = `
            <div class="dr-raport-empty-card" role="status">
              <h3>Belum ada hasil belajar yang tercatat.</h3>
              <p>Belum ada progres yang tercatat. Mulai belajar dan selesaikan Pretest untuk membangun raport pertamamu.</p>
              <a href="/#katalog-sistem" class="btn btn-sm">Mulai Jelajahi Materi</a>
            </div>`;
        }
        return;
      }

      if (chartSection) chartSection.classList.remove("dr-gate-hidden");

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const logicalW = Number(canvas.dataset.logicalW || canvas.getAttribute("width") || 900);
      const logicalH = Number(canvas.dataset.logicalH || canvas.getAttribute("height") || 340);
      canvas.dataset.logicalW = String(logicalW);
      canvas.dataset.logicalH = String(logicalH);
      if (canvas.width !== logicalW * dpr || canvas.height !== logicalH * dpr) {
        canvas.width = logicalW * dpr;
        canvas.height = logicalH * dpr;
      }
      const ctx = canvas.getContext("2d");
      if (ctx) {
        const isDark = document.documentElement.getAttribute("data-theme") === "dark";
        const textInk = isDark ? "#ECEFEA" : "#292E2B";
        const gridInk = isDark ? "rgba(236,239,234,0.14)" : "#E5E9E2";
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, logicalW, logicalH);

        ctx.font = "600 12px sans-serif";
        ctx.fillStyle = "#A7B5A0";
        ctx.fillRect(56, 10, 14, 14);
        ctx.fillStyle = textInk;
        ctx.fillText("Pretest", 76, 21);

        ctx.fillStyle = isDark ? "#4DB69B" : "#254C43";
        ctx.fillRect(140, 10, 14, 14);
        ctx.fillStyle = textInk;
        ctx.fillText("Posttest", 160, 21);

        const chartLeft = 56;
        const chartTop = 42;
        const chartH = logicalH - 86;

        ctx.font = "12px sans-serif";
        [0, 50, 100].forEach((pct) => {
          const y = chartTop + chartH - Math.round((pct / 100) * chartH);
          ctx.strokeStyle = gridInk;
          ctx.beginPath();
          ctx.moveTo(chartLeft - 8, y);
          ctx.lineTo(logicalW - 16, y);
          ctx.stroke();
          ctx.fillStyle = isDark ? "#9CA8A1" : "#5A645E";
          ctx.fillText(`${pct}%`, 10, y + 4);
        });

        const visible = entries.slice(0, 12);
        const groupW = Math.max(68, Math.floor((logicalW - chartLeft - 20) / visible.length));
        visible.forEach((en, idx) => {
          const x0 = chartLeft + idx * groupW + 6;
          const barW = Math.max(14, Math.min(24, Math.floor((groupW - 18) / 2)));

          if (en.pre !== null) {
            const hPre = Math.max(2, Math.round((Math.max(0, Math.min(100, en.pre)) / 100) * chartH));
            const yPre = chartTop + chartH - hPre;
            ctx.fillStyle = "#A7B5A0";
            ctx.fillRect(x0, yPre, barW, hPre);
            ctx.fillStyle = textInk;
            ctx.fillText(`${en.pre}%`, x0 - 2, Math.max(chartTop + 10, yPre - 4));
          }

          if (en.post !== null) {
            const hPost = Math.max(2, Math.round((Math.max(0, Math.min(100, en.post)) / 100) * chartH));
            const yPost = chartTop + chartH - hPost;
            ctx.fillStyle = isDark ? "#4DB69B" : "#254C43";
            ctx.fillRect(x0 + barW + 4, yPost, barW, hPost);
            ctx.fillStyle = textInk;
            ctx.fillText(`${en.post}%`, x0 + barW + 2, Math.max(chartTop + 10, yPost - 4));
          }

          ctx.fillStyle = textInk;
          const shortLbl = en.label.length > 12 ? en.label.slice(0, 11) + "…" : en.label;
          ctx.fillText(shortLbl, x0, logicalH - 14);
        });
      }

      if (tblWrap) {
        const rows = entries.map((en) => {
          const diff = (en.pre !== null && en.post !== null)
            ? `${en.post - en.pre >= 0 ? "+" : ""}${en.post - en.pre}%`
            : "-";
          const href = "/" + encodeURI(en.key.replace(/^\/+/, ""));
          return `<tr>` +
            `<td><a href="${href}">${esc(en.label)}</a></td>` +
            `<td>${en.pre !== null ? en.pre + "%" : "-"}</td>` +
            `<td>${en.post !== null ? en.post + "%" : "-"}</td>` +
            `<td>${diff}</td>` +
          `</tr>`;
        }).join("");
        tblWrap.innerHTML =
          `<div class="dr-table-wrap"><table>` +
          `<thead><tr><th>Submateri</th><th>Pretest</th><th>Posttest</th><th>Selisih</th></tr></thead>` +
          `<tbody>${rows}</tbody></table></div>`;
      }
    }

    initAccountBar(renderRaport);
    window.addEventListener("dirumah:auth-changed", renderRaport);
    renderRaport();
  }


  function initDedicatedPosttestFlow() {
    const root = document.getElementById("lesson-app");
    if (!root) return;

    const slug = root.dataset.slug || "";
    const preSection = document.getElementById("stage-pretest");
    const matSection = document.getElementById("stage-material");
    const postSection = document.getElementById("stage-posttest");
    if (!postSection) return;

    const params = new URLSearchParams(window.location.search);
    const isPosttestPage = params.get("mode") === "posttest";

    function drawBeforeAfterChart(canvas, preScore, postScore) {
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const left = 52;
      const top = 28;
      const chartH = canvas.height - 68;
      ctx.font = "12px sans-serif";

      [0, 50, 100].forEach((pct) => {
        const y = top + chartH - Math.round((pct / 100) * chartH);
        ctx.strokeStyle = (typeof getChartPalette === "function" ? getChartPalette().grid : "#e5e9e2");
        ctx.beginPath();
        ctx.moveTo(left - 6, y);
        ctx.lineTo(canvas.width - 20, y);
        ctx.stroke();
        ctx.fillStyle = (typeof getChartPalette === "function" ? getChartPalette().muted : "#666");
        ctx.fillText(pct + "%", 10, y + 4);
      });

      const bars = [
        { label: "Awal (Pretest)", val: preScore, color: getChartPalette().preBar },
        { label: "Akhir (Posttest)", val: postScore, color: getChartPalette().postBar }
      ];
      const barW = 72;
      const gap = 84;
      const startX = left + 56;

      bars.forEach((b, i) => {
        const x = startX + i * (barW + gap);
        const clamped = Math.max(0, Math.min(100, Number(b.val) || 0));
        const h = Math.max(4, Math.round((clamped / 100) * chartH));
        const y = top + chartH - h;
        ctx.fillStyle = b.color;
        ctx.fillRect(x, y, barW, h);
        ctx.fillStyle = (typeof getChartPalette === "function" ? getChartPalette().text : "#292E2B");
        ctx.font = "700 13px sans-serif";
        ctx.fillText(clamped + "%", x + 18, Math.max(top + 12, y - 6));
        ctx.font = "600 12px sans-serif";
        ctx.fillText(b.label, x - 6, logicalH - 14);
      });
    }

    function renderPosttestVisualResult() {
      const state = loadState();
      const rec = state && state.lessons ? state.lessons[slug] : null;
      if (!rec || !rec.posttest || !rec.posttest.submitted) return;
      const banner = postSection.querySelector(".score-result-banner");
      if (!banner) return;

      let card = banner.querySelector(".dr-posttest-result-card");
      if (!card) {
        card = document.createElement("div");
        card.className = "dr-posttest-result-card";
        const preScore = rec.pretest && typeof rec.pretest.score === "number" ? Math.round(rec.pretest.score) : 0;
        const postScore = typeof rec.posttest.score === "number" ? Math.round(rec.posttest.score) : 0;
        const diff = postScore - preScore;
        const diffLabel = diff > 0 ? `+${diff}%` : `${diff}%`;

        card.innerHTML = `
          <p class="dr-posttest-cheer">You are doing a great job! 🎉</p>
          <p style="margin:0 0 12px;font-size:0.9rem;color:var(--muted);">Perbandingan skor Awal (Pretest: <strong>${preScore}%</strong>) vs Akhir (Posttest: <strong>${postScore}%</strong> • Selisih <strong>${diffLabel}</strong>).</p>
          <canvas id="dr-before-after-canvas" width="420" height="220" style="width:100%;max-width:420px;height:auto;display:block;"></canvas>
          <div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:14px;">
            <a href="/raport.html" class="btn btn-sm">Lihat Raport Lengkap</a>
            <a href="/${sanitizeBasicHtml(slug)}" class="btn btn-secondary btn-sm">Kembali ke Materi</a>
          </div>
        `;
        banner.appendChild(card);
        drawBeforeAfterChart(card.querySelector("#dr-before-after-canvas"), preScore, postScore);
      }
    }

    function applyPosttestPageMode() {
      const state = loadState();
      const rec = state && state.lessons ? state.lessons[slug] : null;
      const preDone = Boolean(rec && rec.pretest && rec.pretest.submitted);

      if (isPosttestPage) {
        if (preSection) preSection.style.setProperty("display", "none", "important");
        if (matSection) matSection.style.setProperty("display", "none", "important");
        if (preDone) {
          postSection.classList.remove("hidden");
          postSection.style.removeProperty("display");
          if (!postSection.querySelector(".dr-back-to-mat")) {
            const backBar = document.createElement("div");
            backBar.className = "dr-back-to-mat";
            backBar.style.marginBottom = "14px";
            backBar.innerHTML = `<a href="/${sanitizeBasicHtml(slug)}" class="btn btn-secondary btn-sm">← Kembali ke Materi</a>`;
            postSection.insertBefore(backBar, postSection.firstChild);
          }
          renderPosttestVisualResult();
        } else {
          window.location.replace("/" + slug);
        }
      } else {
        // Sembunyikan Posttest dari halaman baca materi; ganti dengan CTA menuju halaman Posttest terpisah
        postSection.style.setProperty("display", "none", "important");
        if (preDone && matSection) {
          let cta = document.getElementById("dr-posttest-cta-box");
          if (!cta) {
            cta = document.createElement("div");
            cta.id = "dr-posttest-cta-box";
            cta.className = "dr-posttest-cta";
            matSection.appendChild(cta);
          }
          const postDone = Boolean(rec && rec.posttest && rec.posttest.submitted);
          cta.innerHTML = postDone
            ? `<div><strong>Posttest sudah tuntas (${rec.posttest.score}%)</strong><div style="font-size:0.86rem;color:var(--muted);">Buka halaman Posttest untuk melihat grafik perbandingan Awal vs Akhir.</div></div><a href="/${sanitizeBasicHtml(slug)}?mode=posttest" class="btn btn-sm">Lihat Hasil & Grafik →</a>`
            : `<div><strong>Materi sudah kelar?</strong><div style="font-size:0.86rem;color:var(--muted);">Uji pemahamanmu di halaman Posttest terpisah dan cek grafik kenaikan skor.</div></div><a href="/${sanitizeBasicHtml(slug)}?mode=posttest" class="btn btn-sm">Lanjut ke Halaman Posttest →</a>`;
        }
      }
    }

    // Pantau saat Pretest/Posttest baru saja disubmit agar CTA / grafik langsung muncul
    postSection.addEventListener("click", () => setTimeout(renderPosttestVisualResult, 80));
    if (preSection) preSection.addEventListener("click", () => setTimeout(applyPosttestPageMode, 80));
    window.addEventListener("dirumah:auth-changed", () => setTimeout(applyPosttestPageMode, 60));
    applyPosttestPageMode();
  }


  function initCheerWall() {
    const form = document.getElementById("cheer-form");
    const grid = document.getElementById("cheer-wall-grid");
    if (!form || !grid) return;

    const CACHE_KEY = "dirumah_cheers_cache_v1";
    const msgInput = document.getElementById("cheer-message-input");
    const optAnon = document.getElementById("cheer-opt-anon");
    const optHandle = document.getElementById("cheer-opt-handle");
    const optHandleWrap = document.getElementById("cheer-opt-handle-wrap");
    const optHandleLabel = document.getElementById("cheer-opt-handle-label");
    const countEl = document.getElementById("cheer-char-count");
    const statusEl = document.getElementById("cheer-status-msg");
    const submitBtn = document.getElementById("btn-cheer-submit");

    function setCheerStatus(txt, isErr) {
      if (!statusEl) return;
      statusEl.textContent = txt;
      statusEl.style.color = isErr ? "var(--danger, #b91c1c)" : "var(--primary, #254C43)";
    }

    function formatShortDate(iso) {
      if (!iso) return "";
      const d = new Date(iso);
      if (Number.isNaN(d.getTime())) return "";
      return d.toLocaleDateString("id-ID", { day: "numeric", month: "short" });
    }

    function syncIdentityOptions() {
      const active = getActiveHandle();
      if (active) {
        if (optHandle) optHandle.disabled = false;
        if (optHandleWrap) optHandleWrap.classList.remove("is-disabled");
        if (optHandleLabel) optHandleLabel.textContent = `Tampilkan ${active}`;
      } else {
        if (optHandle) {
          optHandle.disabled = true;
          optHandle.checked = false;
        }
        if (optAnon) optAnon.checked = true;
        if (optHandleWrap) optHandleWrap.classList.add("is-disabled");
        if (optHandleLabel) optHandleLabel.textContent = "@handle (masuk dulu)";
      }
    }

    function renderCheers(items) {
      const list = Array.isArray(items) ? items.slice(0, 8) : [];
      if (!list.length) {
        grid.innerHTML = '<div class="dr-cheer-empty">Belum ada pesan semangat. Jadilah yang pertama menitip pesan untuk sejawat.</div>';
        return;
      }
      grid.innerHTML = list.map((it) => {
        const isAnon = Boolean(it.anonymous) || String(it.author || "").toLowerCase() === "anonim";
        const authorTxt = isAnon ? "Anonim" : (it.author || "Anonim");
        const dateTxt = formatShortDate(it.date);
        return `
          <article class="dr-cheer-card">
            <p class="dr-cheer-text">“${sanitizeBasicHtml(it.message || "")}”</p>
            <div class="dr-cheer-meta">
              <span class="dr-cheer-author ${isAnon ? "is-anon" : ""}">${sanitizeBasicHtml(authorTxt)}</span>
              <span>${sanitizeBasicHtml(dateTxt)}</span>
            </div>
          </article>
        `;
      }).join("");
    }

    async function fetchCheers() {
      const cached = safeJsonParse(localStorage.getItem(CACHE_KEY), null);
      if (Array.isArray(cached) && cached.length) renderCheers(cached);
      try {
        const resp = await callGsheetApi({ action: "get_cheers", limit: 8 });
        if (resp && resp.ok && Array.isArray(resp.items)) {
          try { localStorage.setItem(CACHE_KEY, JSON.stringify(resp.items)); } catch (e) {}
          renderCheers(resp.items);
        } else if (!cached) {
          renderCheers([]);
        }
      } catch (err) {
        if (!cached) {
          grid.innerHTML = '<div class="dr-cheer-empty">Belum dapat memuat pesan terbaru saat ini.</div>';
        }
      }
    }

    if (msgInput && countEl) {
      msgInput.addEventListener("input", () => {
        countEl.textContent = `${msgInput.value.length}/240`;
      });
    }

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const rawMsg = (msgInput ? msgInput.value : "").trim();
      if (rawMsg.length < 3) {
        setCheerStatus("Tulis pesan minimal 3 karakter.", true);
        return;
      }
      const active = getActiveHandle();
      const useHandle = Boolean(active && optHandle && optHandle.checked);
      const isAnon = !useHandle;

      if (submitBtn) submitBtn.disabled = true;
      setCheerStatus("Mengirim pesan...", false);

      try {
        const resp = await callGsheetApi({
          action: "submit_cheer",
          message: rawMsg,
          anonymous: isAnon,
          handle: active
        });
        if (!resp || !resp.ok) {
          setCheerStatus((resp && resp.error) || "Gagal mengirim pesan.", true);
          return;
        }
        if (msgInput) msgInput.value = "";
        if (countEl) countEl.textContent = "0/240";
        if (Array.isArray(resp.items)) {
          try { localStorage.setItem(CACHE_KEY, JSON.stringify(resp.items)); } catch (e) {}
          renderCheers(resp.items);
        } else {
          fetchCheers();
        }
        setCheerStatus(isAnon ? "Pesanmu tampil sebagai Anonim." : `Pesanmu tampil sebagai ${active}.`, false);
      } catch (err) {
        setCheerStatus("Tidak dapat terhubung ke server. Coba lagi sebentar.", true);
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    });

    window.addEventListener("dirumah:auth-changed", syncIdentityOptions);
    syncIdentityOptions();
    fetchCheers();
  }


  function initPremiumInteractions() {
    const reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // 1. Scroll-aware translucent header
    const header = document.querySelector(".dr-header, .site-header");
    if (header) {
      let ticking = false;
      const syncHeader = () => {
        ticking = false;
        header.classList.toggle("is-scrolled", (window.scrollY || 0) > 12);
      };
      window.addEventListener("scroll", () => {
        if (!ticking) {
          ticking = true;
          window.requestAnimationFrame(syncHeader);
        }
      }, { passive: true });
      syncHeader();
    }

    // 2. Active-Section Scroll Spy for Navigation Links
    const navLinks = Array.from(document.querySelectorAll('.dr-nav a[href^="#"]'));
    if (navLinks.length && typeof IntersectionObserver !== "undefined") {
      const linkMap = new Map();
      navLinks.forEach((a) => {
        const id = a.getAttribute("href").slice(1);
        const sec = id ? document.getElementById(id) : null;
        if (sec) linkMap.set(sec, a);
      });
      if (linkMap.size) {
        const spy = new IntersectionObserver((entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            navLinks.forEach((a) => a.classList.remove("is-active"));
            const activeLink = linkMap.get(entry.target);
            if (activeLink) activeLink.classList.add("is-active");
          });
        }, { rootMargin: "-28% 0px -58% 0px", threshold: 0.01 });
        linkMap.forEach((_, sec) => spy.observe(sec));
      }
    }

    // 3. Smooth theme transition (prevents abrupt color flash)
    const themeBtn = document.getElementById("theme-toggle");
    if (themeBtn && !themeBtn.dataset.drSmoothBound) {
      themeBtn.dataset.drSmoothBound = "1";
      themeBtn.addEventListener("click", () => {
        if (reducedMotion) return;
        document.documentElement.classList.add("dr-theme-transitioning");
        window.setTimeout(() => {
          document.documentElement.classList.remove("dr-theme-transitioning");
        }, 300);
      }, true);
    }

    // 4. Smooth <details> Accordion Expansion (Web Animations API)
    if (!reducedMotion && typeof Element !== "undefined" && Element.prototype.animate) {
      document.querySelectorAll("details").forEach((det) => {
        const summary = det.querySelector(":scope > summary");
        if (!summary || det.dataset.drAccordionBound) return;
        det.dataset.drAccordionBound = "1";
        summary.addEventListener("click", (ev) => {
          ev.preventDefault();
          const startH = det.offsetHeight;
          if (det.open) {
            const endH = summary.offsetHeight + 2;
            const anim = det.animate(
              [{ height: startH + "px" }, { height: endH + "px" }],
              { duration: 260, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }
            );
            anim.onfinish = () => { det.open = false; det.style.height = ""; };
          } else {
            det.open = true;
            const endH = det.offsetHeight;
            det.animate(
              [{ height: startH + "px" }, { height: endH + "px" }],
              { duration: 300, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }
            );
          }
        });
      });
    }

    // 5. Quiz option active-state fallback
    document.addEventListener("change", (ev) => {
      const target = ev.target;
      if (!target || target.type !== "radio") return;
      const group = target.closest(".q-options, fieldset");
      if (!group) return;
      group.querySelectorAll(".q-option").forEach((opt) => opt.classList.remove("is-checked"));
      const parentOpt = target.closest(".q-option");
      if (parentOpt) parentOpt.classList.add("is-checked");
    });

    // 6. Restrained IntersectionObserver Scroll Reveal (triggers once)
    if (!reducedMotion && typeof IntersectionObserver !== "undefined") {
      const revealTargets = document.querySelectorAll(
        ".dr-overview, .dr-library, .dr-cheers-section, .dr-about, .dr-oath, .system-card, .lesson-card, #raport-summary, .dr-posttest-cta"
      );
      if (revealTargets.length) {
        const io = new IntersectionObserver((entries, obs) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            entry.target.classList.add("is-visible");
            obs.unobserve(entry.target);
          });
        }, { threshold: 0.08, rootMargin: "0px 0px -24px 0px" });

        revealTargets.forEach((el, idx) => {
          const rect = el.getBoundingClientRect();
          if (rect.top < window.innerHeight * 0.92) return;
          el.classList.add("dr-reveal");
          if (el.classList.contains("system-card") || el.classList.contains("lesson-card")) {
            el.style.transitionDelay = `${Math.min(idx % 6, 5) * 45}ms`;
          }
          io.observe(el);
        });
      }
    }
  }


  function initAppleLightbox() {
    const imgs = document.querySelectorAll("#lesson-article-body img, .system-intro img");
    if (!imgs.length) return;

    let overlay = document.getElementById("dr-lightbox-overlay");
    if (!overlay) {
      overlay = document.createElement("div");
      overlay.id = "dr-lightbox-overlay";
      overlay.className = "dr-lightbox-overlay";
      overlay.setAttribute("role", "dialog");
      overlay.setAttribute("aria-modal", "true");
      overlay.setAttribute("aria-label", "Pratinjau gambar medis");
      overlay.innerHTML = `
        <button type="button" class="dr-lightbox-close" aria-label="Tutup gambar">&times;</button>
        <img class="dr-lightbox-img" src="" alt="" />
        <div class="dr-lightbox-caption"></div>
      `;
      document.body.appendChild(overlay);
    }

    const lbImg = overlay.querySelector(".dr-lightbox-img");
    const lbCap = overlay.querySelector(".dr-lightbox-caption");
    const closeBtn = overlay.querySelector(".dr-lightbox-close");
    let lastFocused = null;

    const closeLightbox = () => {
      overlay.classList.remove("is-open");
      document.body.style.overflow = "";
      if (lastFocused && typeof lastFocused.focus === "function") lastFocused.focus();
    };

    const openLightbox = (imgEl) => {
      lastFocused = document.activeElement;
      lbImg.src = imgEl.currentSrc || imgEl.src;
      lbImg.alt = imgEl.alt || "Gambar medis";
      lbCap.textContent = imgEl.alt || "";
      lbCap.style.display = imgEl.alt ? "block" : "none";
      overlay.classList.add("is-open");
      document.body.style.overflow = "hidden";
      if (closeBtn) closeBtn.focus();
    };

    if (!overlay.dataset.drBound) {
      overlay.dataset.drBound = "1";
      closeBtn.addEventListener("click", closeLightbox);
      overlay.addEventListener("click", (e) => {
        if (e.target === overlay) closeLightbox();
      });
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && overlay.classList.contains("is-open")) {
          closeLightbox();
        }
      });
    }

    imgs.forEach((img) => {
      if (img.dataset.drLightboxBound) return;
      img.dataset.drLightboxBound = "1";
      img.setAttribute("tabindex", "0");
      img.addEventListener("click", () => openLightbox(img));
      img.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openLightbox(img);
        }
      });
    });
  }

  function initQuizUnansweredFocus() {
    document.querySelectorAll(".quiz-box").forEach((box) => {
      if (box.dataset.drUnansweredBound) return;
      box.dataset.drUnansweredBound = "1";

      // Hapus sorotan segera setelah peserta memilih opsi
      box.addEventListener("change", (ev) => {
        const card = ev.target && ev.target.closest ? ev.target.closest(".q-card") : null;
        if (card) card.classList.remove("is-unanswered");
      });

      // Saat tombol submit/review diklik, sorot & gulir halus ke soal pertama yang kosong
      box.addEventListener("click", (ev) => {
        const btn = ev.target && ev.target.closest ? ev.target.closest("button") : null;
        if (!btn || btn.disabled) return;
        const label = (btn.textContent || "").toLowerCase();
        if (!label.includes("review") && !label.includes("kunci") && !label.includes("kirim")) return;

        const cards = Array.from(box.querySelectorAll(".q-card"));
        let firstEmpty = null;
        cards.forEach((card) => {
          const checked = card.querySelector('input[type="radio"]:checked');
          const hasRadios = card.querySelector('input[type="radio"]');
          if (hasRadios && !checked) {
            card.classList.add("is-unanswered");
            if (!firstEmpty) firstEmpty = card;
          } else {
            card.classList.remove("is-unanswered");
          }
        });

        if (firstEmpty) {
          firstEmpty.scrollIntoView({ behavior: "smooth", block: "center" });
          const emptyCount = box.querySelectorAll(".q-card.is-unanswered").length;
          if (typeof drNotify === "function") {
            drNotify({
              type: "warning",
              title: "Jawaban belum lengkap",
              message: `Masih ada ${emptyCount} soal yang belum dipilih. Kami arahkan ke soal pertama yang kosong.`
            });
          }
        }
      });
    });
  }


  function initPhase2Microinteractions() {
    const reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // 1. Reading Progress Bar on Long Lesson Pages (GPU scaleX, passive rAF)
    const article = document.getElementById("lesson-article-body");
    if (article && !document.querySelector(".dr-reading-progress")) {
      const track = document.createElement("div");
      track.className = "dr-reading-progress";
      track.setAttribute("aria-hidden", "true");
      const bar = document.createElement("div");
      bar.className = "dr-reading-progress-bar";
      track.appendChild(bar);
      document.body.appendChild(track);

      let rafPending = false;
      const updateReadingBar = () => {
        rafPending = false;
        const rect = article.getBoundingClientRect();
        const viewH = window.innerHeight || document.documentElement.clientHeight || 1;
        const total = Math.max(1, article.offsetHeight - viewH * 0.65);
        const passed = -rect.top + viewH * 0.15;
        const ratio = Math.max(0, Math.min(1, passed / total));
        bar.style.transform = `scaleX(${ratio.toFixed(4)})`;
        bar.classList.toggle("is-active", ratio > 0.01 && ratio < 0.999);
      };

      const onScrollOrResize = () => {
        if (!rafPending) {
          rafPending = true;
          window.requestAnimationFrame(updateReadingBar);
        }
      };

      window.addEventListener("scroll", onScrollOrResize, { passive: true });
      window.addEventListener("resize", onScrollOrResize, { passive: true });
      updateReadingBar();
    }

    // 2. Understated Inline Loading Indicator for Async Buttons (Auth, Request, Cheer)
    const asyncBtnIds = ["btn-auth-login", "btn-auth-register", "btn-cheer-submit"];
    asyncBtnIds.forEach((id) => {
      const btn = document.getElementById(id);
      if (!btn || btn.dataset.drLoadObs) return;
      btn.dataset.drLoadObs = "1";
      const obs = new MutationObserver(() => {
        btn.classList.toggle("is-loading", Boolean(btn.disabled));
      });
      obs.observe(btn, { attributes: true, attributeFilter: ["disabled"] });
    });

    // 3. Gentle One-Time Broty Feedback Reveal
    if (!reducedMotion && typeof IntersectionObserver !== "undefined") {
      const brotyEls = document.querySelectorAll(".broty-card, .broty-state-banner");
      if (brotyEls.length) {
        const bIo = new IntersectionObserver((entries, observer) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            entry.target.classList.add("dr-broty-enter");
            observer.unobserve(entry.target);
          });
        }, { threshold: 0.15 });
        brotyEls.forEach((el) => bIo.observe(el));
      }
    }

    // 4. Mark Quiz Box as Submitted when Inputs Become Disabled
    document.querySelectorAll(".quiz-box").forEach((box) => {
      const syncSubmitted = () => {
        const radios = box.querySelectorAll('input[type="radio"]');
        if (radios.length && Array.from(radios).every((r) => r.disabled)) {
          box.classList.add("is-submitted");
        }
      };
      syncSubmitted();
      const qObs = new MutationObserver(syncSubmitted);
      qObs.observe(box, { attributes: true, subtree: true, attributeFilter: ["disabled"] });
    });
  }


  function showSyncPill(text, isError, autoHideMs) {
    let pill = document.getElementById("dr-sync-pill");
    if (!pill) {
      pill = document.createElement("div");
      pill.id = "dr-sync-pill";
      pill.className = "dr-sync-pill";
      pill.setAttribute("role", "status");
      pill.setAttribute("aria-live", "polite");
      pill.innerHTML = '<span class="dr-sync-dot" aria-hidden="true"></span><span class="dr-sync-text"></span>';
      document.body.appendChild(pill);
    }
    const textEl = pill.querySelector(".dr-sync-text");
    if (textEl) textEl.textContent = text;
    pill.classList.toggle("is-error", Boolean(isError));
    pill.classList.add("is-visible");

    if (pill._hideTimer) window.clearTimeout(pill._hideTimer);
    if (autoHideMs && autoHideMs > 0) {
      pill._hideTimer = window.setTimeout(() => {
        pill.classList.remove("is-visible");
      }, autoHideMs);
    }
  }

  function initPhase2BFeedbackStates() {
    // 1. Live Quiz Question Progress Counter (GPU scaleX, zero layout shift)
    document.querySelectorAll(".quiz-box").forEach((box) => {
      const cards = Array.from(box.querySelectorAll(".q-card"));
      if (!cards.length || box.querySelector(".dr-quiz-progress-bar")) return;

      const bar = document.createElement("div");
      bar.className = "dr-quiz-progress-bar";
      bar.setAttribute("aria-live", "polite");
      bar.innerHTML = `
        <span>Progres jawaban</span>
        <div class="dr-quiz-progress-track" aria-hidden="true">
          <div class="dr-quiz-progress-fill"></div>
        </div>
        <span class="dr-quiz-progress-count">0/${cards.length}</span>
      `;
      const firstCard = cards[0];
      firstCard.parentNode.insertBefore(bar, firstCard);

      const fill = bar.querySelector(".dr-quiz-progress-fill");
      const countEl = bar.querySelector(".dr-quiz-progress-count");

      const updateCount = () => {
        const answered = cards.filter((c) => c.querySelector('input[type="radio"]:checked')).length;
        const ratio = cards.length ? answered / cards.length : 0;
        if (fill) fill.style.transform = `scaleX(${ratio.toFixed(4)})`;
        if (countEl) countEl.textContent = `${answered}/${cards.length}`;
      };

      box.addEventListener("change", updateCount);
      updateCount();
    });

    // 2. Empty Search Result State with Reset Button on Catalog
    const searchInput = document.querySelector('#catalog-search, #system-search, input[type="search"]');
    const catalogGrid = document.querySelector(".dr-catalog-grid, .systems-grid");
    if (searchInput && catalogGrid && !searchInput.dataset.drEmptyBound) {
      searchInput.dataset.drEmptyBound = "1";
      let emptyEl = catalogGrid.querySelector(".dr-empty-search");
      if (!emptyEl) {
        emptyEl = document.createElement("div");
        emptyEl.className = "dr-empty-search hidden";
        emptyEl.setAttribute("role", "status");
        emptyEl.innerHTML = `
          <p>Tidak ditemukan sistem organ yang cocok dengan pencarianmu.</p>
          <button type="button" class="btn btn-secondary btn-sm dr-empty-reset">Reset Pencarian</button>
        `;
        catalogGrid.appendChild(emptyEl);
        emptyEl.querySelector(".dr-empty-reset").addEventListener("click", () => {
          searchInput.value = "";
          searchInput.dispatchEvent(new Event("input", { bubbles: true }));
          searchInput.focus();
        });
      }

      const checkEmpty = () => {
        const cards = Array.from(catalogGrid.querySelectorAll(".system-card"));
        if (!cards.length) return;
        const visibleCount = cards.filter((c) => !c.classList.contains("hidden") && c.style.display !== "none").length;
        emptyEl.classList.toggle("hidden", visibleCount > 0 || !searchInput.value.trim());
      };

      searchInput.addEventListener("input", () => window.requestAnimationFrame(checkEmpty));
    }
  }


  function initEditorialReadingEnhancements() {
    // 1. Bungkus tabel medis dalam .dr-table-wrap agar horizontal scroll & sticky header rapi di mobile
    document.querySelectorAll("#lesson-article-body table, .system-intro table").forEach((tbl) => {
      if (tbl.closest(".dr-table-wrap")) return;
      const wrap = document.createElement("div");
      wrap.className = "dr-table-wrap";
      wrap.setAttribute("tabindex", "0");
      wrap.setAttribute("role", "region");
      wrap.setAttribute("aria-label", "Tabel klinis dapat digeser horizontal");
      tbl.parentNode.insertBefore(wrap, tbl);
      wrap.appendChild(tbl);
    });

    // 2. Rapikan caption gambar medis (pola markdown: gambar diikuti paragraf miring singkat)
    document.querySelectorAll("#lesson-article-body img").forEach((img) => {
      const parentP = img.closest("p");
      if (!parentP) return;
      const next = parentP.nextElementSibling;
      if (next && next.tagName === "P" && next.children.length === 1 && next.firstElementChild.tagName === "EM") {
        next.classList.add("dr-figure-caption");
      }
    });
  }


  function initLessonWayfinding() {
    const article = document.getElementById("lesson-article-body");
    if (!article || document.getElementById("dr-back-top")) return;

    const btn = document.createElement("button");
    btn.id = "dr-back-top";
    btn.type = "button";
    btn.className = "dr-back-top";
    btn.setAttribute("aria-label", "Kembali ke atas halaman");
    btn.innerHTML = "&#8593;";
    document.body.appendChild(btn);

    let raf = false;
    const syncBtn = () => {
      raf = false;
      btn.classList.toggle("is-visible", (window.scrollY || 0) > 480);
    };
    window.addEventListener("scroll", () => {
      if (!raf) {
        raf = true;
        window.requestAnimationFrame(syncBtn);
      }
    }, { passive: true });
    btn.addEventListener("click", () => {
      const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
    });
    syncBtn();
  }


  function initPhase4MobileUX() {
    // 1. Accessible Mobile Navigation (Escape, Outside Click, Link Tap & Focus Return)
    const toggleBtn = document.getElementById("dr-mobile-toggle");
    const mainNav = document.getElementById("dr-main-nav");
    if (toggleBtn && mainNav && !toggleBtn.dataset.drP4NavBound) {
      toggleBtn.dataset.drP4NavBound = "1";

      const isNavOpen = () =>
        mainNav.classList.contains("is-open") || toggleBtn.getAttribute("aria-expanded") === "true";

      const closeNav = (returnFocus) => {
        if (!isNavOpen()) return;
        mainNav.classList.remove("is-open");
        toggleBtn.setAttribute("aria-expanded", "false");
        if (returnFocus && typeof toggleBtn.focus === "function") toggleBtn.focus();
      };

      document.addEventListener("keydown", (ev) => {
        if (ev.key === "Escape" && isNavOpen()) {
          ev.preventDefault();
          closeNav(true);
        }
      });

      document.addEventListener("click", (ev) => {
        if (!isNavOpen()) return;
        const t = ev.target;
        if (t && !mainNav.contains(t) && !toggleBtn.contains(t)) {
          closeNav(false);
        }
      });

      mainNav.querySelectorAll("a").forEach((link) => {
        link.addEventListener("click", () => closeNav(false));
      });
    }

    // 2. Smart Horizontal Scroll Affordance for Wide Medical & Raport Tables
    const syncTableHints = () => {
      document.querySelectorAll(".dr-table-wrap").forEach((wrap) => {
        let hint = wrap.previousElementSibling;
        if (!hint || !hint.classList.contains("dr-table-scroll-hint")) {
          hint = document.createElement("div");
          hint.className = "dr-table-scroll-hint";
          hint.setAttribute("aria-hidden", "true");
          hint.textContent = "Geser tabel →";
          wrap.parentNode.insertBefore(hint, wrap);
        }
        const overflows = wrap.scrollWidth > wrap.clientWidth + 6;
        hint.classList.toggle("is-needed", overflows);
      });
    };

    // Wrap Raport table in .dr-table-wrap once rendered
    const raportTblWrap = document.getElementById("raport-table-wrap");
    if (raportTblWrap) {
      const wrapRaportTable = () => {
        raportTblWrap.querySelectorAll("table").forEach((tbl) => {
          if (tbl.closest(".dr-table-wrap")) return;
          const box = document.createElement("div");
          box.className = "dr-table-wrap";
          box.setAttribute("tabindex", "0");
          box.setAttribute("role", "region");
          box.setAttribute("aria-label", "Tabel riwayat raport dapat digeser horizontal");
          tbl.parentNode.insertBefore(box, tbl);
          box.appendChild(tbl);
        });
        syncTableHints();
      };
      wrapRaportTable();
      const rObs = new MutationObserver(wrapRaportTable);
      rObs.observe(raportTblWrap, { childList: true, subtree: true });
    }

    window.addEventListener("resize", () => window.requestAnimationFrame(syncTableHints), { passive: true });
    window.setTimeout(syncTableHints, 120);

    // 3. Optimize Below-the-Fold Medical Images (Lazy Loading + Async Decoding)
    document.querySelectorAll("#lesson-article-body img, .system-intro img").forEach((img) => {
      if (!img.getAttribute("loading")) img.setAttribute("loading", "lazy");
      if (!img.getAttribute("decoding")) img.setAttribute("decoding", "async");
    });

    // 4. Correct Mobile Keyboard Input Hints for @handle Auth Field
    const handleInput = document.getElementById("auth-handle-input");
    if (handleInput) {
      handleInput.setAttribute("autocapitalize", "none");
      handleInput.setAttribute("autocorrect", "off");
      handleInput.setAttribute("spellcheck", "false");
      handleInput.setAttribute("enterkeyhint", "next");
    }
    const passInput = document.getElementById("auth-password-input");
    if (passInput) {
      passInput.setAttribute("enterkeyhint", "go");
    }
  }


  function initPhase4BMobilePolish() {
    // 1. iOS/Android Virtual Keyboard Detection via visualViewport (prevents button obstruction)
    if (window.visualViewport) {
      const baseHeight = window.innerHeight;
      const syncKeyboardState = () => {
        const vv = window.visualViewport;
        const kbdLikelyOpen = vv && (baseHeight - vv.height > 140);
        document.body.classList.toggle("dr-kbd-open", Boolean(kbdLikelyOpen));
      };
      window.visualViewport.addEventListener("resize", syncKeyboardState, { passive: true });
    }

    // Also smooth-center focused form fields inside mobile viewports
    document.addEventListener("focusin", (ev) => {
      const el = ev.target;
      if (!el || !el.matches || !el.matches("input, textarea, select")) return;
      if ((window.innerWidth || 999) > 768) return;
      window.setTimeout(() => {
        try { el.scrollIntoView({ behavior: "smooth", block: "center" }); } catch (_) {}
      }, 180);
    });

    // 2. Wrap Raport Canvas in .dr-chart-scroll so labels remain legible on 360px-430px phones
    const chartCanvas = document.getElementById("raport-chart-canvas");
    if (chartCanvas && !chartCanvas.closest(".dr-chart-scroll")) {
      const scrollWrap = document.createElement("div");
      scrollWrap.className = "dr-chart-scroll";
      scrollWrap.setAttribute("tabindex", "0");
      scrollWrap.setAttribute("role", "region");
      scrollWrap.setAttribute("aria-label", "Grafik raport dapat digeser horizontal");
      chartCanvas.parentNode.insertBefore(scrollWrap, chartCanvas);
      scrollWrap.appendChild(chartCanvas);

      const hint = document.createElement("div");
      hint.className = "dr-table-scroll-hint";
      hint.setAttribute("aria-hidden", "true");
      hint.textContent = "Geser grafik →";
      scrollWrap.parentNode.insertBefore(hint, scrollWrap);

      const syncChartHint = () => {
        hint.classList.toggle("is-needed", scrollWrap.scrollWidth > scrollWrap.clientWidth + 6);
      };
      window.addEventListener("resize", () => window.requestAnimationFrame(syncChartHint), { passive: true });
      window.setTimeout(syncChartHint, 150);
    }
  }


  const DR_RETURN_KEY = "dirumah_return_to_v1";
  const DR_ONBOARD_DISMISS_KEY = "dirumah_onboard_dismissed_v1";

  function isSafeInternalRoute(path) {
    if (!path || typeof path !== "string") return false;
    const trimmed = path.trim();
    if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.includes("://")) return false;
    if (trimmed === "/" || trimmed === "/index.html") return false;
    return true;
  }

  function saveReturnPath(path) {
    try {
      if (isSafeInternalRoute(path)) sessionStorage.setItem(DR_RETURN_KEY, path);
    } catch (_) {}
  }

  function peekReturnPath() {
    try {
      const p = sessionStorage.getItem(DR_RETURN_KEY);
      return isSafeInternalRoute(p) ? p : "";
    } catch (_) { return ""; }
  }

  function consumeReturnPath() {
    const p = peekReturnPath();
    try { sessionStorage.removeItem(DR_RETURN_KEY); } catch (_) {}
    return p;
  }

  function initPhase6ProductUX() {
    const activeHandle = getActiveHandle();

    const lessonApp = document.getElementById("lesson-app");
    if (lessonApp && activeHandle) {
      const h1 = document.querySelector(".lesson-header h1, main h1");
      const title = h1 ? h1.textContent.trim() : document.title.split("—")[0].trim();
      try {
        localStorage.setItem(`dirumah_last_lesson__${activeHandle}`, JSON.stringify({
          path: window.location.pathname,
          title,
          visitedAt: new Date().toISOString()
        }));
      } catch (_) {}
    }

    const syncGateReturnBehavior = () => {
      const gate = document.getElementById("dirumah-handle-gate");
      if (!gate) return;
      if (!gate.querySelector(".dr-gate-benefits")) {
        const h2 = gate.querySelector("h2");
        if (h2) h2.textContent = "Materi ini memerlukan akun @handle";
        const p = gate.querySelector("p");
        if (p) {
          p.innerHTML = 'Untuk mengakses Pretest, materi pembelajaran, Posttest, dan menyimpan raport belajarmu, silakan masuk atau buat akun <strong>@handle</strong> terlebih dahulu.';
          const ul = document.createElement("ul");
          ul.className = "dr-gate-benefits";
          ul.innerHTML = `
            <li>Progres belajar tersimpan.</li>
            <li>Nilai Pretest dan Posttest tercatat.</li>
            <li>Raport belajar dapat diakses.</li>
            <li>Progres dapat disinkronkan lintas perangkat.</li>`;
          p.insertAdjacentElement("afterend", ul);
        }
      }
      const btnOpen = gate.querySelector("#btn-gate-open-auth");
      if (btnOpen && !btnOpen.dataset.drP6Return) {
        btnOpen.dataset.drP6Return = "1";
        btnOpen.addEventListener("click", () => {
          saveReturnPath(window.location.pathname + window.location.search);
        }, true);
      }
    };
    syncGateReturnBehavior();
    window.addEventListener("dirumah:auth-changed", () => {
      syncGateReturnBehavior();
      if (getActiveHandle()) {
        const dest = consumeReturnPath();
        if (dest && dest !== window.location.pathname + window.location.search) {
          window.location.href = dest;
        }
      }
    });

    document.addEventListener("click", (ev) => {
      if (getActiveHandle()) return;
      const link = ev.target && ev.target.closest ? ev.target.closest("a[data-lesson-slug], a[data-system-slug]") : null;
      if (!link) return;
      const href = link.getAttribute("href");
      if (isSafeInternalRoute(href)) saveReturnPath(href);
    }, true);

    const authBar = document.getElementById("account-auth-bar");
    const pendingDest = peekReturnPath();
    if (authBar && pendingDest && !activeHandle && !document.getElementById("dr-return-banner")) {
      const b = document.createElement("div");
      b.id = "dr-return-banner";
      b.className = "dr-return-banner";
      b.setAttribute("role", "status");
      const label = pendingDest.split("/").filter(Boolean).pop() || pendingDest;
      b.innerHTML = `<span>Masuk atau buat <strong>@handle</strong> untuk langsung kembali ke materi <strong>${label.replace(/-/g, " ")}</strong>.</span><button type="button" class="btn btn-secondary btn-sm" id="dr-clear-return">Batal</button>`;
      authBar.insertAdjacentElement("afterend", b);
      b.querySelector("#dr-clear-return").addEventListener("click", () => {
        consumeReturnPath();
        b.remove();
      });
    }

    const searchInput = document.querySelector('#catalog-search, #system-search, input[type="search"]');
    if (searchInput && !searchInput.closest(".dr-search-wrap")) {
      const sw = document.createElement("span");
      sw.className = "dr-search-wrap";
      searchInput.parentNode.insertBefore(sw, searchInput);
      sw.appendChild(searchInput);
      const clr = document.createElement("button");
      clr.type = "button";
      clr.className = "dr-search-clear";
      clr.setAttribute("aria-label", "Hapus pencarian");
      clr.innerHTML = "&times;";
      const syncClr = () => clr.classList.toggle("is-visible", Boolean(searchInput.value.trim()));
      searchInput.addEventListener("input", syncClr);
      clr.addEventListener("click", () => {
        searchInput.value = "";
        syncClr();
        searchInput.dispatchEvent(new Event("input", { bubbles: true }));
        searchInput.focus();
      });
      sw.appendChild(clr);
      syncClr();
    }

    const catalogAnchor = document.getElementById("katalog-sistem");
    if (catalogAnchor) {
      if (activeHandle && !document.getElementById("dr-continue-card")) {
        let last = null;
        try { last = JSON.parse(localStorage.getItem(`dirumah_last_lesson__${activeHandle}`) || "null"); } catch (_) {}
        if (last && isSafeInternalRoute(last.path)) {
          const card = document.createElement("section");
          card.id = "dr-continue-card";
          card.className = "dr-continue-card";
          card.setAttribute("aria-label", "Lanjutkan belajar terakhir");
          card.innerHTML = `
            <div>
              <div class="dr-continue-kicker">Lanjutkan Belajar</div>
              <div class="dr-continue-title">${last.title.replace(/</g, "&lt;")}</div>
              <div class="dr-continue-meta">Akun aktif ${activeHandle.replace(/</g, "&lt;")} • Kembali tepat ke materi terakhirmu</div>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <a href="${last.path}" class="btn btn-sm">Lanjutkan Materi →</a>
              <a href="/raport" class="btn btn-secondary btn-sm">Buka Raport</a>
            </div>`;
          catalogAnchor.parentNode.insertBefore(card, catalogAnchor);
        }
      }

      let dismissed = false;
      try { dismissed = localStorage.getItem(DR_ONBOARD_DISMISS_KEY) === "1"; } catch (_) {}
      if (!dismissed && !document.getElementById("dr-onboard-strip")) {
        const strip = document.createElement("section");
        strip.id = "dr-onboard-strip";
        strip.className = "dr-onboard-strip";
        strip.setAttribute("aria-label", "Cara belajar di-rumah");
        strip.innerHTML = `
          <div class="dr-onboard-head">
            <div>
              <div class="dr-continue-kicker">Alur Belajar di-rumah</div>
              <strong style="font-size:0.96rem;">3 langkah singkat untuk mulai belajar</strong>
            </div>
            <button type="button" class="btn btn-secondary btn-sm" id="dr-dismiss-onboard">Mengerti, tutup</button>
          </div>
          <div class="dr-onboard-steps">
            <div class="dr-onboard-step"><strong>1. Buat atau Masuk @handle</strong>Progres, nilai Pretest/Posttest, dan Raport tersimpan per akun.</div>
            <div class="dr-onboard-step"><strong>2. Pretest → Materi + Broty</strong>Uji pemahaman awal 1x kesempatan, lalu pelajari rangkuman klinis.</div>
            <div class="dr-onboard-step"><strong>3. Posttest &amp; Raport</strong>Kunci skor akhir dan pantau grafik perkembanganmu di halaman Raport.</div>
          </div>`;
        catalogAnchor.parentNode.insertBefore(strip, catalogAnchor);
        strip.querySelector("#dr-dismiss-onboard").addEventListener("click", () => {
          try { localStorage.setItem(DR_ONBOARD_DISMISS_KEY, "1"); } catch (_) {}
          strip.remove();
        });
      }
    }

    const footer = document.querySelector("footer.dr-footer, footer.site-footer, body > footer");
    if (footer && !document.getElementById("dr-ux-feedback")) {
      const fb = document.createElement("section");
      fb.id = "dr-ux-feedback";
      fb.className = "dr-container dr-ux-feedback";
      fb.setAttribute("aria-label", "Umpan balik pengalaman belajar");
      fb.innerHTML = `
        <strong style="font-size:0.9rem;">Bagaimana pengalaman belajarmu di-rumah?</strong>
        <div class="dr-ux-fb-pills" role="group" aria-label="Pilihan pengalaman belajar">
          <button type="button" class="dr-ux-fb-pill" data-rating="Sangat mudah">Sangat mudah</button>
          <button type="button" class="dr-ux-fb-pill" data-rating="Cukup mudah">Cukup mudah</button>
          <button type="button" class="dr-ux-fb-pill" data-rating="Membingungkan">Membingungkan</button>
          <button type="button" class="dr-ux-fb-pill" data-rating="Mengalami kendala">Mengalami kendala</button>
        </div>
        <div id="dr-ux-fb-detail" class="hidden" style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px;">
          <input id="dr-ux-fb-note" type="text" class="auth-input" placeholder="Opsional: apa yang menurutmu perlu diperbaiki?" style="flex:1 1 240px;" />
          <button type="button" class="btn btn-sm" id="dr-ux-fb-send">Kirim Masukan</button>
        </div>
        <div id="dr-ux-fb-msg" style="font-size:0.82rem;margin-top:6px;color:var(--dr-forest,#254C43);" aria-live="polite"></div>`;
      footer.parentNode.insertBefore(fb, footer);

      let chosen = "";
      const detail = fb.querySelector("#dr-ux-fb-detail");
      const noteEl = fb.querySelector("#dr-ux-fb-note");
      const msgEl = fb.querySelector("#dr-ux-fb-msg");
      fb.querySelectorAll(".dr-ux-fb-pill").forEach((pill) => {
        pill.addEventListener("click", () => {
          chosen = pill.dataset.rating || "";
          fb.querySelectorAll(".dr-ux-fb-pill").forEach((p) => p.classList.toggle("is-selected", p === pill));
          detail.classList.remove("hidden");
        });
      });
      fb.querySelector("#dr-ux-fb-send").addEventListener("click", () => {
        if (!chosen) return;
        const note = (noteEl.value || "").trim().slice(0, 300);
        try {
          const hist = JSON.parse(localStorage.getItem("dirumah_ux_feedback_v1") || "[]");
          hist.push({ rating: chosen, note, page: window.location.pathname, at: new Date().toISOString() });
          localStorage.setItem("dirumah_ux_feedback_v1", JSON.stringify(hist.slice(-20)));
        } catch (_) {}
        if (typeof callGsheetApi === "function" && GSHEET_API_URL) {
          callGsheetApi({ action: "material_request", module: "UX Feedback", topic: `[${chosen}] ${window.location.pathname}`, note }).catch(() => {});
        }
        detail.classList.add("hidden");
        msgEl.textContent = "Terima kasih atas masukanmu — sangat membantu kami menyempurnakan di-rumah.";
          if (typeof drNotify === "function") {
            drNotify({ type: "success", title: "Masukan terkirim", message: "Terima kasih! Umpan balikmu sudah dicatat." });
          }
      });
    }
  }


  let _drLastFailedSync = null;

  function showSyncRetryOption(handle, state) {
    _drLastFailedSync = { handle, state };
    const pill = document.getElementById("dr-sync-pill");
    if (!pill) return;
    pill.classList.add("has-retry");
    let btn = pill.querySelector(".dr-sync-retry");
    if (!btn) {
      btn = document.createElement("button");
      btn.type = "button";
      btn.className = "dr-sync-retry";
      btn.textContent = "Coba lagi";
      btn.addEventListener("click", () => {
        if (!_drLastFailedSync) return;
        const payload = _drLastFailedSync;
        _drLastFailedSync = null;
        pill.classList.remove("has-retry");
        btn.remove();
        syncProgressToGsheet(payload.handle, payload.state);
      });
      pill.appendChild(btn);
    }
  }

  function mountInlineGateAuth() {
    const gate = document.getElementById("dirumah-handle-gate");
    if (!gate || getActiveHandle() || gate.querySelector(".dr-gate-inline-form")) return;

    const actions = gate.querySelector(".dr-handle-gate-actions");
    if (!actions) return;

    const form = document.createElement("div");
    form.className = "dr-gate-inline-form";
    form.innerHTML = `
      <div class="dr-gate-fields">
        <input id="gate-handle-input" class="auth-input" type="text" placeholder="@username" aria-label="Username @handle" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" />
        <input id="gate-password-input" class="auth-input" type="password" placeholder="Password (min. 8 karakter)" aria-label="Password akun" autocomplete="current-password" />
      </div>
      <div class="dr-handle-gate-actions">
        <button type="button" class="btn" id="btn-gate-inline-login">Masuk ke Akun</button>
        <button type="button" class="btn btn-secondary" id="btn-gate-inline-register">Buat Akun Baru</button>
        <a href="/" class="btn btn-secondary">Kembali ke Beranda</a>
      </div>
      <div id="gate-inline-msg" class="dr-gate-inline-msg" role="status" aria-live="polite"></div>
    `;

    actions.replaceWith(form);

    const hIn = form.querySelector("#gate-handle-input");
    const pIn = form.querySelector("#gate-password-input");
    const loginBtn = form.querySelector("#btn-gate-inline-login");
    const regBtn = form.querySelector("#btn-gate-inline-register");
    const msgEl = form.querySelector("#gate-inline-msg");

    const setGateMsg = (txt, isErr) => {
      if (!msgEl) return;
      msgEl.textContent = txt;
      msgEl.style.color = isErr ? "var(--dr-danger, #B43C3C)" : "var(--dr-forest, #254C43)";
    };

    async function runInlineAuth(mode) {
      const h = normalizeHandle(hIn ? hIn.value : "");
      const pw = pIn ? pIn.value : "";
      if (!h || h.length < 2) {
        setGateMsg("Masukkan @handle minimal 2 karakter terlebih dahulu.", true);
        if (hIn) hIn.focus();
        return;
      }
      if (!pw || (mode === "register" && pw.length < 8)) {
        setGateMsg(mode === "register" ? "Password minimal 8 karakter (boleh memakai frasa panjang)." : "Masukkan password akunmu terlebih dahulu.", true);
        if (pIn) pIn.focus();
        return;
      }

      loginBtn.disabled = true;
      regBtn.disabled = true;
      setGateMsg(mode === "register" ? "Mendaftarkan akun @handle..." : "Memverifikasi akun...", false);

      try {
        const initProg = { schemaVersion: 2, lessons: {} };
        const payload = mode === "register"
          ? { action: "register", handle: h, password: pw, progress: initProg }
          : { action: "login", handle: h, password: pw };
        const resp = await callGsheetApi(payload);
        if (!resp || !resp.ok) {
          setGateMsg((resp && resp.error) || (mode === "register" ? "Gagal membuat akun. Coba @handle lain." : "Username atau password belum cocok. Periksa kembali."), true);
          return;
        }

        const acc = loadAccounts();
        acc[h] = { handle: h, createdAt: new Date().toISOString() };
        saveAccounts(acc);
        setActiveToken(resp.token || "");
        setActiveHandle(h); if (typeof resp !== "undefined" && resp && resp.recoveryCode && typeof showRecoveryCodeModal === "function") { showRecoveryCodeModal(h, resp.recoveryCode); }
        const remoteProg = resp.progress && resp.progress.lessons ? resp.progress : initProg;
        remoteProg.schemaVersion = 2;
        localStorage.setItem(`${STORAGE_KEY}__${h}`, JSON.stringify(remoteProg));

        setGateMsg(`Berhasil masuk sebagai ${h}. Membuka materi...`, false);
        window.dispatchEvent(new CustomEvent("dirumah:auth-changed"));
      } catch (_) {
        setGateMsg("Koneksi ke server sedang terganggu. Periksa internetmu lalu coba lagi.", true);
      } finally {
        loginBtn.disabled = false;
        regBtn.disabled = false;
      }
    }

    loginBtn.addEventListener("click", () => runInlineAuth("login"));
    regBtn.addEventListener("click", () => runInlineAuth("register"));
    pIn.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter") {
        ev.preventDefault();
        runInlineAuth("login");
      }
    });
  }

  function initPhase6BRecoveryAndInlineGate() {
    mountInlineGateAuth();
    window.addEventListener("dirumah:auth-changed", mountInlineGateAuth);
  }



  /* === PHASE 6E: GLOBAL NOTIFICATION, MODAL, ERROR MAPPING & RECOVERY ENGINE === */
  let _drLastToastKey = "";
  let _drLastToastAt = 0;

  function ensureToastRegion() {
    let region = document.getElementById("dr-toast-region");
    if (!region) {
      region = document.createElement("div");
      region.id = "dr-toast-region";
      region.className = "dr-toast-region";
      document.body.appendChild(region);
    }
    return region;
  }

  function drNotify(opts) {
    const cfg = opts || {};
    const type = ["success", "error", "warning", "info"].includes(cfg.type) ? cfg.type : "info";
    const title = String(cfg.title || "").trim();
    const message = String(cfg.message || "").trim();
    if (!title && !message) return null;

    const key = `${type}|${title}|${message}`;
    const now = Date.now();
    if (key === _drLastToastKey && now - _drLastToastAt < 1500) return null;
    _drLastToastKey = key;
    _drLastToastAt = now;

    const region = ensureToastRegion();
    while (region.children.length >= 3) {
      region.firstElementChild.remove();
    }

    const toast = document.createElement("div");
    toast.className = `dr-toast dr-toast--${type}`;
    const isUrgent = type === "error";
    toast.setAttribute("role", isUrgent ? "alert" : "status");
    toast.setAttribute("aria-live", isUrgent ? "assertive" : "polite");

    const body = document.createElement("div");
    body.className = "dr-toast-body";
    if (title) {
      const strong = document.createElement("strong");
      strong.className = "dr-toast-title";
      strong.textContent = title;
      body.appendChild(strong);
    }
    if (message) {
      const p = document.createElement("p");
      p.className = "dr-toast-msg";
      p.textContent = message;
      body.appendChild(p);
    }

    const dismiss = () => {
      toast.classList.remove("is-open");
      window.setTimeout(() => toast.remove(), 210);
    };

    if (cfg.actionLabel && typeof cfg.onAction === "function") {
      const actWrap = document.createElement("div");
      actWrap.className = "dr-toast-actions";
      const actBtn = document.createElement("button");
      actBtn.type = "button";
      actBtn.className = "dr-toast-action-btn";
      actBtn.textContent = cfg.actionLabel;
      actBtn.addEventListener("click", () => {
        dismiss();
        cfg.onAction();
      });
      actWrap.appendChild(actBtn);
      body.appendChild(actWrap);
    }

    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "dr-toast-close";
    closeBtn.setAttribute("aria-label", "Tutup notifikasi");
    closeBtn.innerHTML = "&times;";
    closeBtn.addEventListener("click", dismiss);

    toast.appendChild(body);
    toast.appendChild(closeBtn);
    region.appendChild(toast);

    window.requestAnimationFrame(() => toast.classList.add("is-open"));

    const autoMs = cfg.persist ? 0 : (typeof cfg.duration === "number" ? cfg.duration : (type === "error" ? 7500 : 4200));
    if (autoMs > 0) {
      window.setTimeout(dismiss, autoMs);
    }
    return { el: toast, dismiss };
  }

  function drConfirmModal(opts) {
    const cfg = opts || {};
    return new Promise((resolve) => {
      const prevFocus = document.activeElement;
      const backdrop = document.createElement("div");
      backdrop.className = "dr-modal-backdrop";
      backdrop.innerHTML = `
        <div class="dr-modal-card" role="dialog" aria-modal="true" aria-labelledby="dr-modal-title">
          <h3 id="dr-modal-title"></h3>
          <p id="dr-modal-desc"></p>
          <div class="dr-modal-actions">
            <button type="button" class="btn btn-secondary btn-sm" id="dr-modal-cancel"></button>
            <button type="button" class="btn btn-sm" id="dr-modal-confirm"></button>
          </div>
        </div>
      `;
      backdrop.querySelector("#dr-modal-title").textContent = cfg.title || "Konfirmasi Tindakan";
      backdrop.querySelector("#dr-modal-desc").textContent = cfg.message || "";
      const cancelBtn = backdrop.querySelector("#dr-modal-cancel");
      const okBtn = backdrop.querySelector("#dr-modal-confirm");
      cancelBtn.textContent = cfg.cancelLabel || "Batal";
      okBtn.textContent = cfg.confirmLabel || "Lanjutkan";

      const close = (result) => {
        document.removeEventListener("keydown", onKey);
        backdrop.remove();
        if (prevFocus && typeof prevFocus.focus === "function") prevFocus.focus();
        resolve(result);
      };
      const onKey = (ev) => {
        if (ev.key === "Escape") {
          ev.preventDefault();
          close(false);
        }
      };

      cancelBtn.addEventListener("click", () => close(false));
      okBtn.addEventListener("click", () => close(true));
      backdrop.addEventListener("click", (ev) => {
        if (ev.target === backdrop) close(false);
      });
      document.addEventListener("keydown", onKey);

      document.body.appendChild(backdrop);
      okBtn.focus();
    });
  }

  window.drNotify = drNotify;
  window.drConfirmModal = drConfirmModal;

  function mapBackendError(rawErr, context) {
    const raw = String(rawErr || "").toLowerCase();
    if (!navigator.onLine || raw.includes("failed to fetch") || raw.includes("network") || raw.includes("timeout")) {
      if (context === "register") {
        return { type: "error", title: "Koneksi gagal", message: "Tidak dapat terhubung ke server. Data belum berhasil dikirim." };
      }
      if (context === "sync") {
        return { type: "error", title: "Sinkronisasi tertunda", message: "Progresmu belum berhasil disinkronkan. Data tetap tersimpan lokal—periksa koneksi lalu coba lagi." };
      }
      return { type: "error", title: "Koneksi terputus", message: "Tidak dapat terhubung ke server. Periksa koneksi internetmu." };
    }
    if (raw.includes("token") || raw.includes("sesi") || raw.includes("expired") || raw.includes("unauth")) {
      return {
        type: "warning",
        title: "Sesi akun berakhir",
        message: "Sesi akunmu telah berakhir. Silakan masuk kembali.",
        sessionExpired: true
      };
    }
    if (context === "login") {
      if (raw.includes("terlalu banyak") || raw.includes("rate") || raw.includes("too many")) {
        return { type: "warning", title: "Terlalu banyak percobaan", message: "Terlalu banyak percobaan. Silakan coba kembali sesuai waktu yang ditentukan." };
      }
      // Keamanan: jangan ungkap apakah akun ada/tidak pada percobaan login publik
      if (raw.includes("tidak ditemukan") || raw.includes("salah") || raw.includes("password") || raw.includes("invalid") || raw.includes("belum terdaftar")) {
        return { type: "error", title: "Login gagal", message: "Akun atau password tidak sesuai. Periksa kembali informasi loginmu." };
      }
      return { type: "error", title: "Kendala server", message: "Terjadi kendala pada server. Silakan coba kembali." };
    }
    if (context === "register") {
      if (raw.includes("sudah terdaftar") || raw.includes("exists") || raw.includes("duplikat")) {
        return { type: "warning", title: "Handle sudah terdaftar", message: "@handle sudah terdaftar. Silakan masuk atau gunakan handle lain." };
      }
      if (raw.includes("format") || raw.includes("handle")) {
        return { type: "warning", title: "Format @handle belum sesuai", message: "Format @handle belum sesuai. Periksa kembali." };
      }
      if (raw.includes("password") || raw.includes("pendek") || raw.includes("short")) {
        return { type: "warning", title: "Password belum memenuhi syarat", message: "Password belum memenuhi persyaratan." };
      }
      return { type: "error", title: "Registrasi gagal", message: "Pembuatan akun belum berhasil. Silakan coba kembali." };
    }
    return { type: "error", title: "Kendala server", message: "Terjadi kendala pada server. Silakan coba kembali." };
  }

  function showInlineFieldError(inputEl, message) {
    if (!inputEl) return;
    inputEl.classList.add("dr-field-invalid");
    inputEl.setAttribute("aria-invalid", "true");
    const host = inputEl.parentElement || inputEl;
    let hint = host.querySelector(`.dr-inline-field-msg[data-for="${inputEl.id || "field"}"]`);
    if (!hint) {
      hint = document.createElement("span");
      hint.className = "dr-inline-field-msg";
      hint.dataset.for = inputEl.id || "field";
      hint.setAttribute("role", "alert");
      inputEl.insertAdjacentElement("afterend", hint);
    }
    hint.textContent = message;

    const clear = () => {
      inputEl.classList.remove("dr-field-invalid");
      inputEl.removeAttribute("aria-invalid");
      if (hint) hint.remove();
    };
    inputEl.addEventListener("input", clear, { once: true });
    inputEl.focus();
  }

  function initPhase6ENotifications() {
    // 1. Tutup notifikasi terakhir dengan tombol Escape
    document.addEventListener("keydown", (ev) => {
      if (ev.key !== "Escape") return;
      const region = document.getElementById("dr-toast-region");
      if (region && region.lastElementChild) {
        const closeBtn = region.lastElementChild.querySelector(".dr-toast-close");
        if (closeBtn) closeBtn.click();
      }
    });

    // 2. Banner Offline / Online Persisten
    const syncNetworkBanner = () => {
      let banner = document.getElementById("dr-net-banner");
      if (!navigator.onLine) {
        if (!banner) {
          banner = document.createElement("div");
          banner.id = "dr-net-banner";
          banner.className = "dr-net-banner";
          banner.setAttribute("role", "alert");
          banner.textContent = "Koneksi internet terputus. Progres belajarmu tetap tersimpan lokal dan akan disinkronkan saat kembali online.";
          document.body.insertBefore(banner, document.body.firstChild);
        }
      } else if (banner) {
        banner.remove();
        drNotify({ type: "success", title: "Koneksi kembali aktif", message: "Kamu sudah terhubung kembali ke internet." });
      }
    };
    window.addEventListener("offline", syncNetworkBanner);
    window.addEventListener("online", syncNetworkBanner);
    syncNetworkBanner();

    // 3. Sambutan halus sekali per sesi di beranda (Information notification)
    try {
      if (document.getElementById("katalog-sistem") && !sessionStorage.getItem("dirumah_welcomed_v1")) {
        sessionStorage.setItem("dirumah_welcomed_v1", "1");
        const active = getActiveHandle();
        drNotify({
          type: "info",
          title: active ? `Selamat datang kembali, ${active}` : "Selamat datang di-rumah",
          message: active
            ? "Sesi akunmu aktif. Progres belajar dan raport tersinkronisasi otomatis."
            : "Mode tamu aktif. Masuk atau buat @handle untuk membuka materi dan menyimpan raport.",
          duration: 3800
        });
      }
    } catch (_) {}

    // 4. Sinkronkan seluruh pesan #auth-msg & #gate-inline-msg ke validasi inline + drNotify
    const observeStatusBox = (elId) => {
      const el = document.getElementById(elId);
      if (!el || el.dataset.drNotifObs) return;
      el.dataset.drNotifObs = "1";
      const isGate = elId === "gate-inline-msg";
      const obs = new MutationObserver(() => {
        const txt = (el.textContent || "").trim();
        if (!txt) return;
        const low = txt.toLowerCase();
        if (low.includes("memverifikasi") || low.includes("mendaftarkan")) return;

        if (low.includes("berhasil dibuat")) {
          const h = getActiveHandle() || "@handle";
          const nice = `Akun ${h} berhasil dibuat! Selamat datang di-rumah.`;
          if (el.textContent !== nice) el.textContent = nice;
          drNotify({ type: "success", title: "Akun berhasil dibuat", message: nice });
        } else if (low.includes("berhasil masuk")) {
          drNotify({ type: "success", title: "Login berhasil", message: txt });
        } else if (low.includes("masukkan handle") || low.includes("masukkan @handle")) {
          const inp = document.getElementById(isGate ? "gate-handle-input" : "auth-handle-input");
          showInlineFieldError(inp, "Masukkan @handle terlebih dahulu.");
        } else if (low.includes("password minimal")) {
          const inp = document.getElementById(isGate ? "gate-password-input" : "auth-password-input");
          showInlineFieldError(inp, "Password belum memenuhi persyaratan.");
        } else if (low.includes("masukkan password")) {
          const inp = document.getElementById(isGate ? "gate-password-input" : "auth-password-input");
          showInlineFieldError(inp, "Masukkan password terlebih dahulu.");
        } else if (low.includes("salah") || low.includes("tidak sesuai") || low.includes("belum cocok") || low.includes("belum terdaftar")) {
          const mapped = mapBackendError(txt, "login");
          if (el.textContent !== mapped.message) el.textContent = mapped.message;
          drNotify({
            type: mapped.type,
            title: mapped.title,
            message: mapped.message,
            actionLabel: "Coba lagi",
            onAction: () => {
              const inp = document.getElementById(isGate ? "gate-password-input" : "auth-password-input");
              if (inp) { inp.value = ""; inp.focus(); }
            }
          });
        } else if (low.includes("sudah terdaftar")) {
          const mapped = mapBackendError(txt, "register");
          if (el.textContent !== mapped.message) el.textContent = mapped.message;
          drNotify({ type: mapped.type, title: mapped.title, message: mapped.message });
        } else if (low.includes("gagal") || low.includes("tidak dapat terhubung") || low.includes("terganggu")) {
          const mapped = mapBackendError(txt, low.includes("buat akun") ? "register" : "login");
          if (el.textContent !== mapped.message) el.textContent = mapped.message;
          drNotify({ type: mapped.type, title: mapped.title, message: mapped.message });
        }
      });
      obs.observe(el, { childList: true, characterData: true, subtree: true });
    };
    observeStatusBox("auth-msg");
    observeStatusBox("gate-inline-msg");
    window.addEventListener("dirumah:auth-changed", () => observeStatusBox("gate-inline-msg"));

    // 5. Notifikasi Logout eksplisit
    const logoutBtn = document.getElementById("btn-auth-logout");
    if (logoutBtn && !logoutBtn.dataset.drLogoutNotif) {
      logoutBtn.dataset.drLogoutNotif = "1";
      logoutBtn.addEventListener("click", () => {
        window.setTimeout(() => {
          if (!getActiveHandle()) {
            drNotify({ type: "info", title: "Logout berhasil", message: "Sesi akun telah ditutup. Masuk kembali kapan saja untuk melanjutkan belajarmu." });
          }
        }, 60);
      });
    }

    // 6. Notifikasi Pengiriman Request Materi (#req-status-msg)
    const reqMsg = document.getElementById("req-status-msg");
    if (reqMsg && !reqMsg.dataset.drNotifObs) {
      reqMsg.dataset.drNotifObs = "1";
      const rObs = new MutationObserver(() => {
        const txt = (reqMsg.textContent || "").trim();
        if (!txt) return;
        const low = txt.toLowerCase();
        if (low.includes("terkirim") || low.includes("tersimpan") || low.includes("berhasil")) {
          drNotify({ type: "success", title: "Usulan materi terkirim", message: txt });
        } else if (low.includes("gagal") || low.includes("isi") || low.includes("wajib")) {
          const topicIn = document.getElementById("req-topic");
          if (topicIn && !topicIn.value.trim()) showInlineFieldError(topicIn, "Lengkapi informasi yang diperlukan terlebih dahulu.");
          drNotify({ type: "warning", title: "Lengkapi usulan materi", message: txt });
        }
      });
      rObs.observe(reqMsg, { childList: true, characterData: true, subtree: true });
    }

    // 7. Notifikasi Kuis (Sukses submit, gagal/kosong, + penjaga Unsaved Changes sebelum meninggalkan halaman)
    let hasUnsavedQuizWork = false;
    document.querySelectorAll(".quiz-box").forEach((box) => {
      if (box.dataset.drQuizNotif) return;
      box.dataset.drQuizNotif = "1";
      const isPre = Boolean(box.closest("#stage-pretest"));
      const stageLabel = isPre ? "Pretest" : "Posttest";

      box.addEventListener("change", () => {
        const radios = Array.from(box.querySelectorAll('input[type="radio"]'));
        const isLocked = radios.length > 0 && radios.every((r) => r.disabled);
        const anyChecked = radios.some((r) => r.checked);
        if (!isLocked && anyChecked) hasUnsavedQuizWork = true;
      });

      const scoreEl = box.querySelector(".score-banner, #pretest-result, #posttest-result");
      if (scoreEl) {
        const sObs = new MutationObserver(() => {
          const txt = (scoreEl.textContent || "").trim();
          if (!txt) return;
          if (txt.includes("%") || txt.toLowerCase().includes("skor") || txt.toLowerCase().includes("nilai")) {
            hasUnsavedQuizWork = false;
            drNotify({
              type: "success",
              title: `${stageLabel} berhasil dikirim`,
              message: isPre
                ? "Skor Pretest tercatat. Materi pembelajaran & catatan Broty sekarang terbuka."
                : "Skor Posttest tercatat. Pantau perkembanganmu di halaman Raport.",
              actionLabel: isPre ? "" : "Buka Raport",
              onAction: isPre ? null : () => { window.location.href = "/raport"; }
            });
          }
        });
        sObs.observe(scoreEl, { childList: true, subtree: true, characterData: true });
      }
    });

    window.addEventListener("beforeunload", (ev) => {
      if (!hasUnsavedQuizWork) return;
      ev.preventDefault();
      ev.returnValue = "";
    });
  }

  function initPhase6ERaportSyncStatus() {
    const main = document.getElementById("raport-main");
    const sumEl = document.getElementById("raport-summary");
    if (!main || !sumEl) return;

    const mountBar = () => {
      const handle = getActiveHandle();
      let bar = document.getElementById("dr-raport-sync-bar");
      if (!handle) {
        if (bar) bar.remove();
        return;
      }
      if (!bar) {
        bar = document.createElement("div");
        bar.id = "dr-raport-sync-bar";
        bar.setAttribute("role", "status");
        bar.setAttribute("aria-live", "polite");
        bar.style.cssText = "display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;margin:12px 0 16px;padding:10px 14px;border-radius:10px;border:1px solid var(--dr-border,#d8ddd6);background:var(--dr-surface,#FAF8F3);font-size:0.84rem;";
        bar.innerHTML = `
          <span id="dr-raport-sync-text">Memverifikasi sesi akun <strong>${handle.replace(/</g, "&lt;")}</strong>...</span>
          <button type="button" class="btn btn-secondary btn-sm" id="btn-raport-resync">Sinkronkan Ulang</button>
        `;
        sumEl.parentNode.insertBefore(bar, sumEl);

        const resyncBtn = bar.querySelector("#btn-raport-resync");
        const statusTxt = bar.querySelector("#dr-raport-sync-text");

        window.setTimeout(() => {
          if (statusTxt && statusTxt.textContent.includes("Memverifikasi")) {
            statusTxt.innerHTML = `Akun aktif: <strong>${handle.replace(/</g, "&lt;")}</strong> • Data raport siap.`;
          }
        }, 250);

        resyncBtn.addEventListener("click", async () => {
          const active = getActiveHandle();
          const tok = getActiveToken();
          if (!active || !tok) {
            statusTxt.textContent = "Sesi akunmu telah berakhir. Silakan masuk kembali untuk mengakses raport.";
            drNotify({
              type: "warning",
              title: "Sesi akun berakhir",
              message: statusTxt.textContent,
              persist: true,
              actionLabel: "Masuk kembali",
              onAction: () => {
                const hIn = document.getElementById("auth-handle-input");
                if (hIn) hIn.focus();
                else window.location.href = "/auth.html?mode=login&returnTo=%2Fraport.html";
              }
            });
            return;
          }

          resyncBtn.disabled = true;
          statusTxt.textContent = "Memuat dan menyinkronkan raport belajarmu...";
          try {
            const state = loadState();
            const resp = await callGsheetApi({ action: "save_progress", handle: active, token: tok, progress: state });
            if (!resp || !resp.ok) {
              const mapped = mapBackendError(resp && resp.error, "sync");
              statusTxt.textContent = mapped.sessionExpired
                ? "Sesi akunmu telah berakhir. Silakan masuk kembali untuk mengakses raport."
                : "Raport belum berhasil diperbarui. Periksa koneksi dan coba lagi.";
              drNotify({
                type: mapped.type,
                title: mapped.title,
                message: statusTxt.textContent,
                actionLabel: mapped.sessionExpired ? "Masuk kembali" : "Coba lagi",
                onAction: () => {
                  if (mapped.sessionExpired) window.location.href = "/auth.html?mode=login&returnTo=%2Fraport.html";
                  else resyncBtn.click();
                }
              });
              return;
            }
            statusTxt.textContent = `Raport ${active} berhasil disinkronkan.`;
            drNotify({ type: "success", title: "Raport tersinkronisasi", message: `Data belajar ${active} sudah terbaru.` });
          } catch (_) {
            statusTxt.textContent = "Raport belum berhasil diperbarui. Periksa koneksi dan coba lagi.";
            drNotify({
              type: "error",
              title: "Sinkronisasi gagal",
              message: statusTxt.textContent,
              actionLabel: "Coba lagi",
              onAction: () => resyncBtn.click()
            });
          } finally {
            resyncBtn.disabled = false;
          }
        });
      }
    };

    mountBar();
    window.addEventListener("dirumah:auth-changed", mountBar);
  }


  /* === PHASE 6F: EDGE-CASE RECOVERY, DOUBLE-SUBMIT LOCK & VISUAL TEST HARNESS === */
  function initPhase6FEdgeGuards() {
    // 1. Cegah double-submit pada form Request Materi & jaga input tetap utuh bila gagal
    const reqForm = document.getElementById("material-request-form");
    if (reqForm && !reqForm.dataset.drDoubleGuard) {
      reqForm.dataset.drDoubleGuard = "1";
      reqForm.addEventListener("submit", () => {
        const btn = reqForm.querySelector('button[type="submit"]');
        if (!btn || btn.disabled) return;
        btn.disabled = true;
        btn.classList.add("is-loading");
        window.setTimeout(() => {
          btn.disabled = false;
          btn.classList.remove("is-loading");
        }, 1200);
      }, true);
    }

    // 2. Cegah double-submit pada tombol UX Feedback
    const fbBtn = document.getElementById("dr-ux-fb-send");
    if (fbBtn && !fbBtn.dataset.drDoubleGuard) {
      fbBtn.dataset.drDoubleGuard = "1";
      fbBtn.addEventListener("click", () => {
        if (fbBtn.disabled) return;
        fbBtn.disabled = true;
        window.setTimeout(() => { fbBtn.disabled = false; }, 1200);
      }, true);
    }

    // 3. Error boundary untuk kegagalan submit kuis atau storage browser penuh (Safari Private Mode)
    window.addEventListener("error", (ev) => {
      const msg = String((ev && ev.message) || "").toLowerCase();
      if (msg.includes("quota") || msg.includes("storage")) {
        if (typeof drNotify === "function") {
          drNotify({
            type: "error",
            title: "Penyimpanan browser penuh",
            message: "Progres belum berhasil disimpan di perangkat ini. Kosongkan sebagian cache browser atau masuk akun @handle untuk sinkronisasi."
          });
        }
      }
    });

    // 4. Deteksi data #quiz-json rusak agar tidak gagal diam-diam di halaman submateri
    const quizEl = document.getElementById("quiz-json");
    if (quizEl) {
      try {
        JSON.parse(quizEl.textContent || "[]");
      } catch (_) {
        if (typeof drNotify === "function") {
          drNotify({
            type: "error",
            title: "Soal kuis belum dapat dimuat",
            message: "Terjadi kendala saat membaca data kuis di halaman ini. Muat ulang halaman atau kembali ke katalog materi.",
            persist: true,
            actionLabel: "Muat ulang",
            onAction: () => window.location.reload()
          });
        }
      }
    }
  }

  // Helper pengujian visual untuk QA Desktop/Mobile & Light/Dark Mode (panggil di DevTools Console)
  window.drRunNotificationAudit = function () {
    if (typeof drNotify !== "function") return "drNotify belum aktif.";
    drNotify({ type: "success", title: "Login berhasil", message: "Selamat datang kembali di-rumah." });
    window.setTimeout(() => {
      drNotify({ type: "warning", title: "Jawaban belum lengkap", message: "Masih ada 2 soal yang belum dijawab." });
    }, 350);
    window.setTimeout(() => {
      drNotify({
        type: "error",
        title: "Sinkronisasi tertunda",
        message: "Progres tetap tersimpan lokal. Periksa koneksi lalu coba lagi.",
        actionLabel: "Coba lagi",
        onAction: () => drNotify({ type: "info", title: "Menyinkronkan...", message: "Memuat dan menyinkronkan progres belajarmu." })
      });
    }, 700);
    return "Audit notifikasi ditampilkan (Success, Warning, Error + Recovery Action).";
  };


  function syncHeaderAuthBarDOM() {
    const active = getActiveHandle();
    const statusEl = document.getElementById("auth-status-label");
    const handleInput = document.getElementById("auth-handle-input");
    const pwInput = document.getElementById("auth-password-input");
    const loginBtn = document.getElementById("btn-auth-login");
    const registerBtn = document.getElementById("btn-auth-register");
    const logoutBtn = document.getElementById("btn-auth-logout");

    if (active) {
      if (statusEl) {
        statusEl.textContent = active;
        statusEl.classList.remove("hidden");
        if (statusEl.tagName === "A") statusEl.setAttribute("href", "/raport");
      }
      if (handleInput) handleInput.classList.add("hidden");
      if (pwInput) pwInput.classList.add("hidden");
      if (loginBtn) loginBtn.classList.add("hidden");
      if (registerBtn) registerBtn.classList.add("hidden");
      if (logoutBtn) logoutBtn.classList.remove("hidden");
    } else {
      if (statusEl) {
        statusEl.textContent = "";
        statusEl.classList.add("hidden");
      }
      if (handleInput) handleInput.classList.remove("hidden");
      if (pwInput) pwInput.classList.remove("hidden");
      if (loginBtn) loginBtn.classList.remove("hidden");
      if (registerBtn) registerBtn.classList.remove("hidden");
      if (logoutBtn) logoutBtn.classList.add("hidden");
    }
  }


  /* === PHASE 7: AUTH v2 HARDENING, RECOVERY CODE & SESSION VALIDATION === */
  function validateHandleStrict(raw) {
    const trimmed = String(raw || "").trim();
    if (!trimmed) return { ok: false, error: "Masukkan @handle terlebih dahulu." };
    const body = trimmed.startsWith("@") ? trimmed.slice(1) : trimmed;
    if (body.length < 2 || body.length > 32) {
      return { ok: false, error: "Panjang @handle harus 2 sampai 32 karakter." };
    }
    if (!/^[a-zA-Z0-9_.-]+$/.test(body)) {
      return { ok: false, error: "Format @handle hanya boleh huruf, angka, titik (.), underscore (_), atau hubung (-)." };
    }
    return { ok: true, handle: "@" + body.toLowerCase() };
  }

  function showRecoveryCodeModal(handle, code) {
    if (!code) return Promise.resolve();
    return new Promise((resolve) => {
      const backdrop = document.createElement("div");
      backdrop.className = "dr-modal-backdrop";
      backdrop.innerHTML = `
        <div class="dr-modal-card" role="dialog" aria-modal="true" aria-labelledby="dr-rec-title">
          <h3 id="dr-rec-title">Simpan Kode Pemulihan Akun ${handle.replace(/</g, "&lt;")}</h3>
          <p>Kode ini hanya ditampilkan <strong>satu kali</strong> dan digunakan jika suatu saat kamu lupa password. Simpan di catatan pribadi yang aman.</p>
          <div class="dr-recovery-code-box" id="dr-rec-code-text"></div>
          <div class="dr-modal-actions">
            <button type="button" class="btn btn-secondary btn-sm" id="dr-rec-copy">Salin Kode</button>
            <button type="button" class="btn btn-sm" id="dr-rec-done">Sudah Saya Simpan</button>
          </div>
        </div>
      `;
      backdrop.querySelector("#dr-rec-code-text").textContent = code;
      const copyBtn = backdrop.querySelector("#dr-rec-copy");
      const doneBtn = backdrop.querySelector("#dr-rec-done");
      copyBtn.addEventListener("click", () => {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(code).then(() => {
            copyBtn.textContent = "Tersalin";
            if (typeof drNotify === "function") drNotify({ type: "success", title: "Kode disalin", message: "Simpan kode pemulihan di tempat aman." });
          }).catch(() => {});
        }
      });
      doneBtn.addEventListener("click", () => {
        backdrop.remove();
        resolve();
      });
      document.body.appendChild(backdrop);
      doneBtn.focus();
    });
  }

  function openForgotPasswordModal() {
    if (document.getElementById("dr-forgot-modal")) return;
    const backdrop = document.createElement("div");
    backdrop.id = "dr-forgot-modal";
    backdrop.className = "dr-modal-backdrop";
    backdrop.innerHTML = `
      <div class="dr-modal-card" role="dialog" aria-modal="true" aria-labelledby="dr-fp-title">
        <h3 id="dr-fp-title">Atur Ulang Password</h3>
        <p>Masukkan @handle dan kode pemulihan yang kamu simpan saat mendaftar. Password baru minimal 8 karakter (boleh memakai frasa panjang).</p>
        <div class="dr-modal-field">
          <label for="dr-fp-handle">@handle</label>
          <input id="dr-fp-handle" class="auth-input" type="text" placeholder="@username" autocomplete="username" autocapitalize="none" spellcheck="false" />
        </div>
        <div class="dr-modal-field">
          <label for="dr-fp-code">Kode Pemulihan</label>
          <input id="dr-fp-code" class="auth-input" type="text" placeholder="DR-XXXX-XXXX-XXXX" autocomplete="off" spellcheck="false" />
        </div>
        <div class="dr-modal-field">
          <label for="dr-fp-pw">Password Baru (min. 8 karakter)</label>
          <input id="dr-fp-pw" class="auth-input" type="password" placeholder="Buat frasa sandi minimal 8 karakter" autocomplete="new-password" />
          <div id="dr-fp-caps" class="dr-caps-hint" aria-live="polite"></div>
        </div>
        <div class="dr-modal-field">
          <label for="dr-fp-pw2">Konfirmasi Password Baru</label>
          <input id="dr-fp-pw2" class="auth-input" type="password" placeholder="Ulangi password baru" autocomplete="new-password" />
        </div>
        <div style="display:flex;align-items:center;gap:6px;margin-bottom:10px;font-size:0.82rem;">
          <input id="dr-fp-show" type="checkbox" />
          <label for="dr-fp-show">Tampilkan password</label>
        </div>
        <div id="dr-fp-msg" style="font-size:0.82rem;margin-bottom:10px;min-height:1.2em;" role="status" aria-live="polite"></div>
        <div class="dr-modal-actions">
          <button type="button" class="btn btn-secondary btn-sm" id="dr-fp-cancel">Batal</button>
          <button type="button" class="btn btn-sm" id="dr-fp-submit">Perbarui Password</button>
        </div>
      </div>
    `;
    document.body.appendChild(backdrop);

    const hIn = backdrop.querySelector("#dr-fp-handle");
    const cIn = backdrop.querySelector("#dr-fp-code");
    const p1 = backdrop.querySelector("#dr-fp-pw");
    const p2 = backdrop.querySelector("#dr-fp-pw2");
    const showCb = backdrop.querySelector("#dr-fp-show");
    const capsEl = backdrop.querySelector("#dr-fp-caps");
    const msgEl = backdrop.querySelector("#dr-fp-msg");
    const cancelBtn = backdrop.querySelector("#dr-fp-cancel");
    const subBtn = backdrop.querySelector("#dr-fp-submit");

    const close = () => backdrop.remove();
    cancelBtn.addEventListener("click", close);
    backdrop.addEventListener("click", (ev) => { if (ev.target === backdrop) close(); });
    showCb.addEventListener("change", () => {
      const t = showCb.checked ? "text" : "password";
      p1.type = t;
      p2.type = t;
    });
    const checkCaps = (ev) => {
      if (ev.getModifierState && ev.getModifierState("CapsLock")) {
        capsEl.textContent = "Perhatian: Caps Lock sedang aktif.";
      } else {
        capsEl.textContent = "";
      }
    };
    p1.addEventListener("keyup", checkCaps);
    p2.addEventListener("keyup", checkCaps);

    subBtn.addEventListener("click", async () => {
      const vh = validateHandleStrict(hIn.value);
      if (!vh.ok) { msgEl.style.color = "#B43C3C"; msgEl.textContent = vh.error; hIn.focus(); return; }
      const code = (cIn.value || "").trim().toUpperCase();
      if (code.length < 8) { msgEl.style.color = "#B43C3C"; msgEl.textContent = "Masukkan kode pemulihan akunmu."; cIn.focus(); return; }
      if (p1.value.length < 8) { msgEl.style.color = "#B43C3C"; msgEl.textContent = "Password baru minimal 8 karakter."; p1.focus(); return; }
      if (p1.value !== p2.value) { msgEl.style.color = "#B43C3C"; msgEl.textContent = "Konfirmasi password tidak cocok."; p2.focus(); return; }

      subBtn.disabled = true;
      msgEl.style.color = "var(--dr-forest, #254C43)";
      msgEl.textContent = "Memverifikasi kode pemulihan...";
      try {
        const resp = await callGsheetApi({
          action: "reset_password",
          handle: vh.handle,
          recoveryCode: code,
          newPassword: p1.value
        });
        if (!resp || !resp.ok) {
          msgEl.style.color = "#B43C3C";
          msgEl.textContent = (resp && resp.error) || "Akun atau kode pemulihan tidak cocok.";
          return;
        }
        close();
        if (resp.recoveryCode) {
          await showRecoveryCodeModal(vh.handle, resp.recoveryCode);
        }
        if (typeof drNotify === "function") {
          drNotify({ type: "success", title: "Password diperbarui", message: "Silakan masuk kembali menggunakan password barumu." });
        }
      } catch (_) {
        msgEl.style.color = "#B43C3C";
        msgEl.textContent = "Tidak dapat terhubung ke server. Periksa koneksi internetmu.";
      } finally {
        subBtn.disabled = false;
      }
    });
    hIn.focus();
  }

  function initPhase7AuthHardening() {
    // 1. Bersihkan jejak pwHash lokal lama agar tidak tersisa di localStorage
    try {
      const raw = localStorage.getItem("dirumah_accounts_v1");
      if (raw && raw.includes("pwHash")) {
        const obj = JSON.parse(raw);
        Object.keys(obj || {}).forEach((k) => {
          if (obj[k] && typeof obj[k] === "object") delete obj[k].pwHash;
        });
        localStorage.setItem("dirumah_accounts_v1", JSON.stringify(obj));
      }
    } catch (_) {}

    // 2. Dukungan tombol Enter pada kolom password header & tautan Lupa Password di Access Gate
    const headerPw = document.getElementById("auth-password-input");
    const headerLoginBtn = document.getElementById("btn-auth-login");
    if (headerPw && headerLoginBtn && !headerPw.dataset.drEnterBound) {
      headerPw.dataset.drEnterBound = "1";
      headerPw.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter") {
          ev.preventDefault();
          headerLoginBtn.click();
        }
      });
    }

    const injectForgotLink = () => {
      const gateForm = document.querySelector(".dr-gate-inline-form");
      if (gateForm && !gateForm.querySelector(".dr-forgot-link")) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "dr-forgot-link";
        btn.textContent = "Lupa password? Pulihkan dengan kode pemulihan";
        btn.addEventListener("click", openForgotPasswordModal);
        gateForm.appendChild(btn);
      }
    };
    injectForgotLink();
    window.addEventListener("dirumah:auth-changed", injectForgotLink);

    // 3. Cabut sesi di server secara halus saat user klik Keluar
    const logoutBtn = document.getElementById("btn-auth-logout");
    if (logoutBtn && !logoutBtn.dataset.drServerLogout) {
      logoutBtn.dataset.drServerLogout = "1";
      logoutBtn.addEventListener("click", () => {
        const tok = getActiveToken();
        if (tok && typeof callGsheetApi === "function" && GSHEET_API_URL) {
          callGsheetApi({ action: "logout", token: tok }).catch(() => {});
        }
      }, true);
    }

    // 4. Validasi sesi ke server sekali per sesi browser agar token kedaluwarsa/dicabut langsung tertangani
    const active = getActiveHandle();
    const tok = getActiveToken();
    if (active && tok && typeof callGsheetApi === "function" && GSHEET_API_URL) {
      try {
        const lastCheck = Number(sessionStorage.getItem("dirumah_sess_checked_at") || "0");
        if (Date.now() - lastCheck > 5 * 60 * 1000) {
          sessionStorage.setItem("dirumah_sess_checked_at", String(Date.now()));
          callGsheetApi({ action: "validate_session", token: tok }).then((res) => {
            if (!res) return;
            if (res.ok && res.handle) {
              // Sinkronkan progres terbaru dari server bila akun cocok
              if (res.progress && res.progress.lessons) {
                try {
                  localStorage.setItem(`${STORAGE_KEY}__${res.handle}`, JSON.stringify(res.progress));
                  if (res.updatedAt) localStorage.setItem(`dirumah_prog_ts__${res.handle}`, res.updatedAt);
                } catch (_) {}
              }
            } else if (res.errorCode === "SESSION_EXPIRED" || res.errorCode === "SESSION_REVOKED" || res.errorCode === "SESSION_INVALID") {
              setActiveToken("");
              setActiveHandle("");
              window.dispatchEvent(new CustomEvent("dirumah:auth-changed"));
              if (typeof drNotify === "function") {
                drNotify({
                  type: "warning",
                  title: "Sesi akun berakhir",
                  message: "Sesi akunmu telah berakhir. Silakan masuk kembali untuk melanjutkan.",
                  persist: true,
                  actionLabel: "Masuk kembali",
                  onAction: () => {
                    if (typeof saveReturnPath === "function") saveReturnPath(window.location.pathname + window.location.search);
                    window.location.href = "/auth.html?mode=login&returnTo=%2Fraport.html";
                  }
                });
              }
            }
          }).catch(() => {});
        }
      } catch (_) {}
    }
  }


  /* === PHASE 8: DEDICATED AUTH PAGE & ACCOUNT MENU === */
  function getSafeReturnTo(raw) {
    const candidate = String(raw || "").trim();
    if (!candidate) return "";
    if (!candidate.startsWith("/") || candidate.startsWith("//")) return "";
    if (/^\/[a-z]+:/i.test(candidate) || candidate.includes("\\")) return "";
    if (candidate.startsWith("/auth.html")) return "/";
    return candidate;
  }

  function buildAuthUrl(mode, returnTo) {
    const m = (mode === "register" || mode === "recovery") ? mode : "login";
    const safeRet = getSafeReturnTo(returnTo);
    const params = new URLSearchParams({ mode: m });
    if (safeRet && safeRet !== "/") params.set("returnTo", safeRet);
    return "/auth.html?" + params.toString();
  }

  function renderHeaderAuthEntry() {
    const bar = document.getElementById("account-auth-bar");
    if (!bar) return;

    // Sembunyikan form login lama di header agar hanya ada satu alur autentikasi
    ["auth-handle-input", "auth-password-input", "btn-auth-login", "btn-auth-register", "btn-auth-logout", "auth-status-label", "auth-msg"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) {
        el.classList.add("hidden");
        el.style.setProperty("display", "none", "important");
      }
    });
    // Bersihkan jika ada mount .dr-header-auth-entry lebih dari satu
    const mounts = bar.querySelectorAll(".dr-header-auth-entry");
    for (let i = 1; i < mounts.length; i++) mounts[i].remove();

    let mount = bar.querySelector(".dr-header-auth-entry");
    if (!mount) {
      mount = document.createElement("div");
      mount.className = "dr-header-auth-entry";
      bar.appendChild(mount);
    }

    const active = getActiveHandle();
    const currentPath = window.location.pathname + window.location.search;

    if (!active) {
      mount.innerHTML = "";
      bar.classList.add("hidden");
      return;
    }
    bar.classList.remove("hidden");

    const safeHandle = active.replace(/</g, "&lt;");
    mount.innerHTML = `
      <div class="dr-account-menu-wrap">
        <button type="button" class="dr-account-trigger" aria-haspopup="menu" aria-expanded="false">
          <span>${safeHandle}</span>
          <span aria-hidden="true">&#9662;</span>
        </button>
        <div class="dr-account-dropdown hidden" role="menu">
          <a href="/raport.html" role="menuitem">Raport Belajar</a>
          <a href="/auth.html?mode=login" role="menuitem">Akun Saya</a>
          <button type="button" class="is-danger" data-dr-logout role="menuitem">Keluar</button>
        </div>
      </div>
    `;

    const trigger = mount.querySelector(".dr-account-trigger");
    const menu = mount.querySelector(".dr-account-dropdown");
    const logoutBtn = mount.querySelector("[data-dr-logout]");

    trigger.addEventListener("click", (ev) => {
      ev.stopPropagation();
      const willOpen = menu.classList.contains("hidden");
      menu.classList.toggle("hidden", !willOpen);
      trigger.setAttribute("aria-expanded", String(willOpen));
    });

    document.addEventListener("click", (ev) => {
      if (!mount.contains(ev.target)) {
        menu.classList.add("hidden");
        trigger.setAttribute("aria-expanded", "false");
      }
    });

    logoutBtn.addEventListener("click", () => {
      const tok = getActiveToken();
      if (tok && typeof callGsheetApi === "function" && GSHEET_API_URL) {
        callGsheetApi({ action: "logout", token: tok }).catch(() => {});
      }
      setActiveToken("");
      setActiveHandle("");
      window.dispatchEvent(new CustomEvent("dirumah:auth-changed"));
      if (typeof drNotify === "function") {
        drNotify({ type: "info", title: "Berhasil keluar", message: "Kamu sekarang berada dalam mode tamu." });
      }
    });
  }

  function upgradeAccessGateLinks() {
    const currentPath = window.location.pathname + window.location.search;
    document.querySelectorAll("#btn-gate-open-auth, [data-open-auth]").forEach((btn) => {
      if (btn.dataset.p8Bound) return;
      btn.dataset.p8Bound = "1";
      btn.addEventListener("click", (ev) => {
        ev.preventDefault();
        window.location.href = buildAuthUrl("login", currentPath);
      });
    });
  }

  function initDedicatedAuthPage() {
    if (!document.body.classList.contains("dr-auth-page")) return;

    const params = new URLSearchParams(window.location.search);
    const returnTo = getSafeReturnTo(params.get("returnTo")) || (typeof peekReturnPath === "function" ? getSafeReturnTo(peekReturnPath()) : "") || "/";

    const returnNote = document.getElementById("dr-auth-return-note");
    if (returnNote && returnTo && returnTo !== "/") {
      const label = returnTo.split("/").filter(Boolean).pop() || returnTo;
      returnNote.textContent = "Setelah berhasil masuk atau mendaftar, kamu akan langsung kembali ke " + label.replace(/\.html$/i, "").replace(/-/g, " ") + ".";
      returnNote.classList.remove("hidden");
    }

    const panels = {
      login: document.getElementById("auth-panel-login"),
      register: document.getElementById("auth-panel-register"),
      recovery: document.getElementById("auth-panel-recovery"),
      signedin: document.getElementById("auth-panel-signedin"),
      welcome: document.getElementById("auth-panel-welcome")
    };

    const setMode = (mode, pushUrl) => {
      const active = getActiveHandle();
      Object.values(panels).forEach((p) => p && p.classList.add("hidden"));

      if (mode === "welcome") {
        if (panels.welcome) panels.welcome.classList.remove("hidden");
        return;
      }

      if (active && mode !== "recovery") {
        if (panels.signedin) {
          panels.signedin.classList.remove("hidden");
          const hEl = document.getElementById("dr-auth-current-handle");
          if (hEl) hEl.textContent = active;
          const cont = document.getElementById("dr-auth-continue-btn");
          if (cont && returnTo && returnTo !== "/") {
            cont.setAttribute("href", returnTo);
            cont.textContent = "Lanjutkan ke Tujuan Sebelumnya";
          }
        }
        return;
      }

      const target = panels[mode] ? mode : "login";
      panels[target].classList.remove("hidden");

      if (pushUrl) {
        const nextUrl = buildAuthUrl(target, returnTo);
        window.history.pushState({ mode: target }, "", nextUrl);
      }
    };

    const initialMode = params.get("mode") || "login";
    setMode(initialMode, false);

    window.addEventListener("popstate", () => {
      const p = new URLSearchParams(window.location.search);
      setMode(p.get("mode") || "login", false);
    });

    document.querySelectorAll("[data-switch-mode]").forEach((btn) => {
      btn.addEventListener("click", () => setMode(btn.getAttribute("data-switch-mode"), true));
    });

    // Password visibility toggles
    document.querySelectorAll("[data-toggle-pw]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const input = document.getElementById(btn.getAttribute("data-toggle-pw"));
        if (!input) return;
        const show = input.type === "password";
        input.type = show ? "text" : "password";
        btn.textContent = show ? "Tutup" : "Lihat";
        btn.setAttribute("aria-pressed", String(show));
      });
    });

    // Caps Lock warnings
    const bindCaps = (inputId, hintId) => {
      const inp = document.getElementById(inputId);
      const hint = document.getElementById(hintId);
      if (!inp || !hint) return;
      inp.addEventListener("keyup", (ev) => {
        hint.textContent = (ev.getModifierState && ev.getModifierState("CapsLock")) ? "Perhatian: Caps Lock sedang aktif." : "";
      });
    };
    bindCaps("dr-login-password", "dr-login-caps");
    bindCaps("dr-reg-password", "dr-reg-caps");
    bindCaps("dr-reg-password2", "dr-reg-caps");

    // Switch account / logout from signed-in panel
    const swLogout = document.getElementById("dr-auth-switch-logout");
    if (swLogout) {
      swLogout.addEventListener("click", () => {
        const tok = getActiveToken();
        if (tok && typeof callGsheetApi === "function" && GSHEET_API_URL) {
          callGsheetApi({ action: "logout", token: tok }).catch(() => {});
        }
        setActiveToken("");
        setActiveHandle("");
        window.dispatchEvent(new CustomEvent("dirumah:auth-changed"));
        setMode("login", true);
      });
    }

    const setFeedback = (el, msg, isErr) => {
      if (!el) return;
      el.textContent = msg || "";
      el.classList.toggle("is-error", Boolean(isErr));
      el.classList.toggle("is-success", !isErr && Boolean(msg));
    };

    const persistSessionAndProgress = (handle, resp) => {
      if (resp.token) setActiveToken(resp.token);
      setActiveHandle(handle);
      if (resp.progress && resp.progress.lessons) {
        try {
          localStorage.setItem(`${STORAGE_KEY}__${handle}`, JSON.stringify(resp.progress));
          if (resp.updatedAt) localStorage.setItem(`dirumah_prog_ts__${handle}`, resp.updatedAt);
        } catch (_) {}
      }
      if (typeof consumeReturnPath === "function") consumeReturnPath();
      window.dispatchEvent(new CustomEvent("dirumah:auth-changed"));
    };

    // LOGIN SUBMIT
    const loginForm = document.getElementById("dr-login-form");
    if (loginForm) {
      loginForm.addEventListener("submit", async (ev) => {
        ev.preventDefault();
        const hIn = document.getElementById("dr-login-handle");
        const pIn = document.getElementById("dr-login-password");
        const msgEl = document.getElementById("dr-login-msg");
        const subBtn = document.getElementById("dr-login-submit");

        const vh = validateHandleStrict(hIn.value);
        if (!vh.ok) { setFeedback(msgEl, vh.error, true); hIn.focus(); return; }
        if (!pIn.value) { setFeedback(msgEl, "Masukkan password terlebih dahulu.", true); pIn.focus(); return; }

        subBtn.disabled = true;
        subBtn.textContent = "Memeriksa akun...";
        setFeedback(msgEl, "", false);

        try {
          const resp = await callGsheetApi({ action: "login", handle: vh.handle, password: pIn.value });
          if (!resp || !resp.ok) {
            const errText = (resp && resp.error) || "Akun atau password tidak sesuai. Periksa kembali informasi loginmu.";
            setFeedback(msgEl, errText, true);
            if (typeof drNotify === "function") drNotify({ type: "error", title: "Gagal masuk", message: errText });
            return;
          }
          persistSessionAndProgress(resp.handle || vh.handle, resp);
          setFeedback(msgEl, "Berhasil masuk. Mengarahkan...", false);
          if (typeof drNotify === "function") drNotify({ type: "success", title: "Selamat datang kembali", message: "Masuk sebagai " + (resp.handle || vh.handle) + "." });
          window.location.href = returnTo || "/";
        } catch (_) {
          setFeedback(msgEl, "Tidak dapat terhubung ke server. Periksa koneksi internetmu.", true);
        } finally {
          subBtn.disabled = false;
          subBtn.textContent = "Masuk";
        }
      });
    }

    // REGISTER SUBMIT
    const regForm = document.getElementById("dr-register-form");
    if (regForm) {
      regForm.addEventListener("submit", async (ev) => {
        ev.preventDefault();
        const hIn = document.getElementById("dr-reg-handle");
        const p1 = document.getElementById("dr-reg-password");
        const p2 = document.getElementById("dr-reg-password2");
        const msgEl = document.getElementById("dr-reg-msg");
        const subBtn = document.getElementById("dr-reg-submit");

        const vh = validateHandleStrict(hIn.value);
        if (!vh.ok) { setFeedback(msgEl, vh.error, true); hIn.focus(); return; }
        if (p1.value.length < 8) { setFeedback(msgEl, "Password minimal 8 karakter (boleh memakai frasa panjang).", true); p1.focus(); return; }
        if (p1.value.length > 128) { setFeedback(msgEl, "Password maksimal 128 karakter.", true); p1.focus(); return; }
        if (p1.value !== p2.value) { setFeedback(msgEl, "Konfirmasi password tidak cocok.", true); p2.focus(); return; }

        subBtn.disabled = true;
        subBtn.textContent = "Membuat akun...";
        setFeedback(msgEl, "", false);

        try {
          const resp = await callGsheetApi({ action: "register", handle: vh.handle, password: p1.value });
          if (!resp || !resp.ok) {
            const errText = (resp && resp.error) || "Gagal membuat akun. Silakan coba lagi.";
            setFeedback(msgEl, errText, true);
            if (typeof drNotify === "function") drNotify({ type: "error", title: "Pendaftaran gagal", message: errText });
            return;
          }
          persistSessionAndProgress(resp.handle || vh.handle, resp);
          if (typeof drNotify === "function") drNotify({ type: "success", title: "Akun berhasil dibuat", message: "Selamat datang di-rumah, " + (resp.handle || vh.handle) + "." });

          // Tampilkan panel welcome + kode pemulihan dengan tombol lanjut ke tujuan awal
          const recWrap = document.getElementById("dr-welcome-rec-wrap");
          const recCodeEl = document.getElementById("dr-welcome-rec-code");
          const copyBtn = document.getElementById("dr-welcome-copy-code");
          const nextBtn = document.getElementById("dr-welcome-next-btn");
          if (resp.recoveryCode && recWrap && recCodeEl) {
            recCodeEl.textContent = resp.recoveryCode;
            recWrap.classList.remove("hidden");
            if (copyBtn) {
              copyBtn.onclick = () => {
                if (navigator.clipboard && navigator.clipboard.writeText) {
                  navigator.clipboard.writeText(resp.recoveryCode).then(() => { copyBtn.textContent = "Kode Tersalin"; }).catch(() => {});
                }
              };
            }
          }
          if (nextBtn) {
            nextBtn.setAttribute("href", returnTo || "/");
            nextBtn.textContent = (returnTo && returnTo !== "/") ? "Lanjutkan ke Materi" : "Mulai Belajar";
          }
          setMode("welcome", false);
        } catch (_) {
          setFeedback(msgEl, "Tidak dapat terhubung ke server. Periksa koneksi internetmu.", true);
        } finally {
          subBtn.disabled = false;
          subBtn.textContent = "Buat Akun";
        }
      });
    }

    // RECOVERY SUBMIT
    const recForm = document.getElementById("dr-recovery-form");
    if (recForm) {
      recForm.addEventListener("submit", async (ev) => {
        ev.preventDefault();
        const hIn = document.getElementById("dr-rec-handle");
        const cIn = document.getElementById("dr-rec-code");
        const p1 = document.getElementById("dr-rec-pw");
        const p2 = document.getElementById("dr-rec-pw2");
        const msgEl = document.getElementById("dr-rec-msg");
        const subBtn = document.getElementById("dr-rec-submit");

        const vh = validateHandleStrict(hIn.value);
        if (!vh.ok) { setFeedback(msgEl, vh.error, true); hIn.focus(); return; }
        const code = (cIn.value || "").trim().toUpperCase();
        if (code.length < 8) { setFeedback(msgEl, "Masukkan kode pemulihan akunmu.", true); cIn.focus(); return; }
        if (p1.value.length < 8) { setFeedback(msgEl, "Password baru minimal 8 karakter.", true); p1.focus(); return; }
        if (p1.value !== p2.value) { setFeedback(msgEl, "Konfirmasi password baru tidak cocok.", true); p2.focus(); return; }

        subBtn.disabled = true;
        subBtn.textContent = "Memverifikasi...";
        setFeedback(msgEl, "", false);

        try {
          const resp = await callGsheetApi({ action: "reset_password", handle: vh.handle, recoveryCode: code, newPassword: p1.value });
          if (!resp || !resp.ok) {
            setFeedback(msgEl, (resp && resp.error) || "Akun atau kode pemulihan tidak cocok.", true);
            return;
          }
          setFeedback(msgEl, "Password diperbarui. Simpan kode pemulihan barumu lalu masuk kembali.", false);
          if (resp.recoveryCode && typeof showRecoveryCodeModal === "function") {
            await showRecoveryCodeModal(vh.handle, resp.recoveryCode);
          }
          setMode("login", true);
        } catch (_) {
          setFeedback(msgEl, "Tidak dapat terhubung ke server. Periksa koneksi internetmu.", true);
        } finally {
          subBtn.disabled = false;
          subBtn.textContent = "Perbarui Password";
        }
      });
    }
  }

  function initPhase8AuthExperience() {
    renderHeaderAuthEntry();
    upgradeAccessGateLinks();
    initDedicatedAuthPage();
    window.addEventListener("dirumah:auth-changed", renderHeaderAuthEntry);
  }


  /* === PHASE 8: HERO LAST SEEN CTA === */
  function getLastSeenStorageKey(handle) {
    return "dirumah_last_seen_v1__" + String(handle || "").toLowerCase();
  }

  function trackLastSeenLesson() {
    const active = typeof getActiveHandle === "function" ? getActiveHandle() : "";
    if (!active) return;

    const isLesson = Boolean(
      document.getElementById("quiz-json") ||
      document.getElementById("lesson-article-body")
    );
    if (!isLesson) return;

    const path = window.location.pathname || "";
    if (!path || path === "/" || path.endsWith("/index.html") || path.endsWith("/raport.html") || path.endsWith("/auth.html")) {
      return;
    }

    const h1 = document.querySelector("h1");
    const rawTitle = (h1 && h1.textContent ? h1.textContent : document.title || "")
      .replace(/\s*[—–|-]\s*di-rumah.*$/i, "")
      .trim();
    const fallbackTitle = path.split("/").filter(Boolean).pop().replace(/\.html$/i, "").replace(/-/g, " ");
    const title = rawTitle || fallbackTitle || "Materi Terakhir";

    try {
      localStorage.setItem(
        getLastSeenStorageKey(active),
        JSON.stringify({ path: path, title: title, ts: Date.now() })
      );
    } catch (_) {}
  }

  function getLastSeenForAccount(handle) {
    if (!handle) return null;
    try {
      const raw = localStorage.getItem(getLastSeenStorageKey(handle));
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed.path === "string" && parsed.path.startsWith("/")) {
          return parsed;
        }
      }
    } catch (_) {}

    // Fallback: ambil materi terakhir dari riwayat progres akun bila ada
    try {
      const prefix = (typeof STORAGE_KEY === "string" && STORAGE_KEY) ? STORAGE_KEY : "dirumah_progress_v2";
      const progRaw = localStorage.getItem(prefix + "__" + handle);
      if (!progRaw) return null;
      const prog = JSON.parse(progRaw);
      const lessons = prog && prog.lessons && typeof prog.lessons === "object" ? prog.lessons : {};
      const entries = Object.entries(lessons);
      if (!entries.length) return null;

      entries.sort((a, b) => {
        const ta = new Date((a[1] && (a[1].updatedAt || a[1].completedAt)) || 0).getTime();
        const tb = new Date((b[1] && (b[1].updatedAt || b[1].completedAt)) || 0).getTime();
        return tb - ta;
      });
      const [slug] = entries[0];
      const cleanSlug = String(slug || "").replace(/^\/+/, "");
      if (!cleanSlug) return null;
      const pretty = cleanSlug.split("/").pop().replace(/\.html$/i, "").replace(/-/g, " ");
      const title = pretty.replace(/\b\w/g, (c) => c.toUpperCase());
      const href = "/" + (cleanSlug.endsWith(".html") ? cleanSlug : cleanSlug + ".html");
      return { path: href, title: title, ts: 0 };
    } catch (_) {
      return null;
    }
  }

  function syncHeroPrimaryCta() {
    const heroActions = document.querySelector(".dr-hero-actions");
    if (!heroActions) return;

    let primaryBtn = heroActions.querySelector('[data-dr-hero-primary="1"]');
    if (!primaryBtn) {
      const links = Array.from(heroActions.querySelectorAll("a"));
      primaryBtn = links.find((a) =>
        /mulai belajar/i.test(a.textContent || "") ||
        (a.getAttribute("href") || "").includes("/auth.html")
      );
      if (!primaryBtn) return;
      primaryBtn.dataset.drHeroPrimary = "1";
      primaryBtn.dataset.drOrigText = primaryBtn.textContent.trim();
      primaryBtn.dataset.drOrigHref = primaryBtn.getAttribute("href") || "/auth.html?mode=register";
    }

    const active = typeof getActiveHandle === "function" ? getActiveHandle() : "";
    if (!active) {
      primaryBtn.classList.remove("hidden");
      primaryBtn.textContent = primaryBtn.dataset.drOrigText || "Mulai Belajar";
      primaryBtn.setAttribute("href", primaryBtn.dataset.drOrigHref || "/auth.html?mode=register");
      return;
    }

    const lastSeen = getLastSeenForAccount(active);
    if (lastSeen && lastSeen.path) {
      const shortTitle = lastSeen.title.length > 32 ? lastSeen.title.slice(0, 31).trim() + "…" : lastSeen.title;
      primaryBtn.classList.remove("hidden");
      primaryBtn.textContent = "Last Seen: " + shortTitle;
      primaryBtn.setAttribute("href", lastSeen.path);
    } else {
      // Sudah login tapi belum pernah membuka materi -> hapus tombol Mulai Belajar
      primaryBtn.classList.add("hidden");
    }
  }

  function initHeroLastSeenCta() {
    trackLastSeenLesson();
    syncHeroPrimaryCta();
    window.addEventListener("dirumah:auth-changed", () => {
      trackLastSeenLesson();
      syncHeroPrimaryCta();
    });
  }


  /* === PHASE 8: STRIP LEADING @ ON HANDLE INPUT === */
  function initPermanentAtHandleInputs() {
    ["dr-login-handle", "dr-reg-handle", "dr-rec-handle"].forEach((id) => {
      const el = document.getElementById(id);
      if (!el || el.dataset.atBound) return;
      el.dataset.atBound = "1";
      el.addEventListener("input", () => {
        if (el.value.startsWith("@")) {
          el.value = el.value.replace(/^@+/, "");
        }
      });
    });
  }


  /* === CONTRAST FIX: EXPLICIT THEME & COLOR-SCHEME SYNC === */
  function syncExplicitColorScheme() {
    const root = document.documentElement;
    const isDark = root.getAttribute("data-theme") === "dark";
    root.style.colorScheme = isDark ? "dark" : "light";
    let meta = document.querySelector('meta[name="color-scheme"]');
    if (!meta) {
      meta = document.createElement("meta");
      meta.setAttribute("name", "color-scheme");
      document.head.appendChild(meta);
    }
    meta.setAttribute("content", isDark ? "dark" : "light");
  }

  function initExplicitThemeGuard() {
    var saved = "";
    try {
      saved = localStorage.getItem("dirumah_theme_v1") || localStorage.getItem("theme") || "";
    } catch (_) {}
    var mq = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;
    var resolved = (saved === "dark" || saved === "light")
      ? saved
      : (mq && mq.matches ? "dark" : "light");
    document.documentElement.setAttribute("data-theme", resolved);
    syncExplicitColorScheme();
    var obs = new MutationObserver(syncExplicitColorScheme);
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  }

  document.addEventListener("DOMContentLoaded", () => {
    initExplicitThemeGuard();
    initPermanentAtHandleInputs();
    initHeroLastSeenCta();
    initPhase8AuthExperience();
    initPhase7AuthHardening();
    window.addEventListener("dirumah:auth-changed", syncHeaderAuthBarDOM);
    syncHeaderAuthBarDOM();
    initBrotyContextualStates();
    initEditorialHomepageInteractions();
    ensureEditorialFonts();
    initImageLightbox();
    initTheme();
    initBackToTop();
    injectBrotyAvatars();
    initHomePage();
    initPremiumInteractions();
    initAppleLightbox();
    initQuizUnansweredFocus();
    initPhase2Microinteractions();
    initPhase2BFeedbackStates();
    initEditorialReadingEnhancements();
    initLessonWayfinding();
    initPhase4MobileUX();
    initPhase4BMobilePolish();
    initPhase6ProductUX();
    initPhase6BRecoveryAndInlineGate();
    initPhase6ENotifications();
    initPhase6ERaportSyncStatus();
    initPhase6FEdgeGuards();
    initCheerWall();
    initSystemPage();
    initLessonPage();
    initDedicatedPosttestFlow();
    initRaportPage();
    initMaterialAccessGate();
    initSubmateriEditorialPolish();
  });
})();


/* === PRE-PUBLISH AUDIT FIX: RAPORT DARK MODE & KELOLA AKUN === */
(function () {
  if (window.__drAuditFixInstalled) return;
  window.__drAuditFixInstalled = true;

  // Route any leftover "Kelola akun" inline button to /auth.html
  document.addEventListener("click", function (ev) {
    var btn = ev.target && ev.target.closest ? ev.target.closest("button.dr-inline-link, #dr-account-toggle") : null;
    if (!btn) return;
    ev.preventDefault();
    var ret = encodeURIComponent(window.location.pathname + window.location.search);
    window.location.href = "/auth.html?mode=login&returnTo=" + ret;
  }, true);

  // Theme-aware Raport chart + table sync
  function applyRaportThemeStyles() {
    var canvas = document.getElementById("raport-chart-canvas");
    if (!canvas) return;
    var isDark = document.documentElement.getAttribute("data-theme") === "dark";
    var tblWrap = document.getElementById("raport-table-wrap");
    if (tblWrap) {
      tblWrap.querySelectorAll("thead tr").forEach(function (tr) {
        tr.style.background = isDark ? "#242E2A" : "#F4F1EA";
        tr.style.color = isDark ? "#ECEFEA" : "#292E2B";
      });
      tblWrap.querySelectorAll("td, th").forEach(function (cell) {
        cell.style.borderBottomColor = isDark ? "rgba(236, 239, 234, 0.14)" : "#E5E9E2";
        cell.style.color = isDark ? "#ECEFEA" : "#292E2B";
      });
    }
    // Invert-free clean canvas redraw trigger if global renderer exists
    if (typeof window.__drRedrawRaportCanvas === "function") {
      window.__drRedrawRaportCanvas(isDark);
    }
  }

  document.addEventListener("DOMContentLoaded", function () {
    applyRaportThemeStyles();
    var obs = new MutationObserver(applyRaportThemeStyles);
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  });
})();


/* === PHASE 8.1: CONTINUE-LEARNING CARD VISUAL ENHANCER === */
(function () {
  if (window.__drContinueEnhancerInstalled) return;
  window.__drContinueEnhancerInstalled = true;

  var SYSTEM_LABELS = {
    endokrin: "Endokrin",
    gastrointestinal: "Gastrointestinal",
    hematoimmuno: "Hematoimmuno",
    intergumen: "Integumen",
    kardiovaskular: "Kardiovaskular",
    nefro: "Nefro",
    neuro: "Neuro",
    obsgyn: "ObsGyn",
    pulmo: "Pulmo"
  };

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function enhanceContinueCard() {
    var links = Array.prototype.slice.call(document.querySelectorAll("a"));
    var resumeLink = links.find(function (a) {
      return /Lanjutkan Materi/i.test((a.textContent || "").trim());
    });
    if (!resumeLink) return;

    var card = resumeLink.closest("section, article, div[id*='continue'], div[class*='continue'], div[class*='resume'], div[class*='last-seen']") || resumeLink.parentElement.parentElement;
    if (!card || card.dataset.drEnhanced === "1") return;

    var href = resumeLink.getAttribute("href") || "/";
    var parts = href.replace(/^\/+|\/+$/g, "").split("/");
    var sysSlug = (parts[0] || "").toLowerCase();
    var sysLabel = SYSTEM_LABELS[sysSlug] || (sysSlug ? sysSlug.charAt(0).toUpperCase() + sysSlug.slice(1) : "Materi Klinis");

    var titleNode = card.querySelector("h2, h3, strong, .dr-continue-title, .dr-last-seen-title");
    var titleText = titleNode ? titleNode.textContent.trim() : "Lanjutkan Submateri Terakhir";

    var rawText = card.textContent || "";
    var handleMatch = rawText.match(/@[a-zA-Z0-9._-]+/);
    var handleText = handleMatch ? handleMatch[0] : "";

    var raportLink = Array.prototype.slice.call(card.querySelectorAll("a")).find(function (a) {
      return /Raport/i.test(a.textContent || "");
    });
    var raportHref = raportLink ? raportLink.getAttribute("href") : "/raport.html";

    // Baca progres aktual dari badge statistik halaman jika ada (tanpa mengarang angka)
    var pctEl = document.querySelector("#dr-stat-progress, .dr-stat-progress, [data-stat-progress]");
    var pctNum = 0;
    if (pctEl) {
      var mPct = (pctEl.textContent || "").match(/(\d+)\s*%/);
      if (mPct) pctNum = Math.max(0, Math.min(100, parseInt(mPct[1], 10)));
    }

    var statusLabel = pctNum > 0 ? ("Progres keseluruhan " + pctNum + "%") : "Siap dilanjutkan";

    card.dataset.drEnhanced = "1";
    card.className = "dr-continue-enhanced-wrap";
    card.removeAttribute("style");
    card.innerHTML =
      '<div class="dr-continue-enhanced-card" role="region" aria-label="Lanjutkan Belajar">' +
        '<div class="dr-ce-body">' +
          '<div class="dr-ce-toprow">' +
            '<span class="dr-ce-kicker"><span class="dr-ce-dot" aria-hidden="true"></span>Lanjutkan Belajar</span>' +
            '<span class="dr-ce-pill">' + esc(sysLabel) + '</span>' +
            '<span class="dr-ce-pill dr-ce-pill--status">' + esc(statusLabel) + '</span>' +
          '</div>' +
          '<h3 class="dr-ce-title">' + esc(titleText) + '</h3>' +
          '<div class="dr-ce-meta">' +
            (handleText ? '<span class="dr-ce-handle">' + esc(handleText) + '</span><span class="dr-ce-sep" aria-hidden="true">•</span>' : '') +
            '<span>Kembali tepat ke materi terakhirmu</span>' +
          '</div>' +
          '<div class="dr-ce-progress-row" aria-label="Ringkasan progres">' +
            '<div class="dr-ce-progress-track"><div class="dr-ce-progress-fill" style="width:' + pctNum + '%"></div></div>' +
            '<span class="dr-ce-progress-pct">' + pctNum + '% selesai</span>' +
          '</div>' +
        '</div>' +
        '<div class="dr-ce-actions">' +
          '<a class="btn dr-btn dr-btn-primary" href="' + esc(href) + '">Lanjutkan Materi &rarr;</a>' +
          '<a class="btn btn-secondary dr-btn dr-btn-secondary" href="' + esc(raportHref) + '">Buka Raport</a>' +
        '</div>' +
      '</div>';
  }

  document.addEventListener("DOMContentLoaded", function () {
    enhanceContinueCard();
    setTimeout(enhanceContinueCard, 250);
    setTimeout(enhanceContinueCard, 900);
  });
})();


/* === PHASE 8.4: UNIFIED MOBILE & ACCOUNT DROPDOWN CONTROLLER === */
(function () {
  if (window.__drDropdownFixInstalled) return;
  window.__drDropdownFixInstalled = true;

  function closeAllMenus(except) {
    var nav = document.getElementById("dr-main-nav");
    var toggle = document.getElementById("dr-mobile-toggle");
    if (except !== "nav" && nav && nav.classList.contains("is-open")) {
      nav.classList.remove("is-open");
      if (toggle) toggle.setAttribute("aria-expanded", "false");
    }
    if (except !== "account") {
      document.querySelectorAll(".dr-account-dropdown").forEach(function (m) {
        m.classList.add("hidden");
      });
      document.querySelectorAll(".dr-account-trigger").forEach(function (t) {
        t.setAttribute("aria-expanded", "false");
      });
    }
  }

  function syncHeroGuestStatus() {
    var handle = "";
    try {
      handle = localStorage.getItem("dirumah_active_handle_v1") || localStorage.getItem("medbroty_active_handle") || "";
    } catch (_) {}
    if (!handle) {
      var trig = document.querySelector(".dr-account-trigger span");
      if (trig && /^@/.test((trig.textContent || "").trim())) {
        handle = trig.textContent.trim();
      }
    }
    var heroMeta = document.querySelector(".dr-hero-account-note, .dr-hero-meta, .dr-hero-status");
    if (!heroMeta) {
      var inlineBtn = document.querySelector(".dr-hero button.dr-inline-link, .dr-hero a.dr-inline-link");
      if (inlineBtn) heroMeta = inlineBtn.parentElement;
    }
    if (!heroMeta) return;

    if (handle) {
      heroMeta.innerHTML =
        'Masuk sebagai <strong>' + handle.replace(/</g, "&lt;") + '</strong>. ' +
        '<a href="/raport.html" class="dr-inline-link">Buka Raport</a>';
    }
  }

  document.addEventListener("DOMContentLoaded", function () {
    // Pastikan menu mobile selalu tertutup saat halaman pertama kali dimuat
    closeAllMenus("");
    syncHeroGuestStatus();
    setTimeout(syncHeroGuestStatus, 300);

    // Ambil alih klik #dr-mobile-toggle secara bersih (capture phase) agar tidak double-toggle
    var toggle = document.getElementById("dr-mobile-toggle");
    var nav = document.getElementById("dr-main-nav");
    if (toggle && nav) {
      toggle.addEventListener("click", function (ev) {
        ev.preventDefault();
        ev.stopImmediatePropagation();
        var willOpen = !nav.classList.contains("is-open");
        closeAllMenus(willOpen ? "nav" : "");
        nav.classList.toggle("is-open", willOpen);
        toggle.setAttribute("aria-expanded", String(willOpen));
      }, true);

      nav.addEventListener("click", function (ev) {
        if (ev.target && ev.target.closest("a")) {
          closeAllMenus("");
        }
      });
    }

    // Tutup nav mobile saat akun dropdown dibuka
    document.addEventListener("click", function (ev) {
      var accTrig = ev.target && ev.target.closest ? ev.target.closest(".dr-account-trigger") : null;
      if (accTrig) {
        closeAllMenus("account");
        return;
      }
      var inNav = nav && nav.contains(ev.target);
      var inToggle = toggle && toggle.contains(ev.target);
      var inAcc = ev.target && ev.target.closest ? ev.target.closest(".dr-account-menu-wrap") : null;
      if (!inNav && !inToggle && !inAcc) {
        closeAllMenus("");
      }
    });

    // Tutup semua dropdown saat tekan Escape atau resize ke desktop (> 860px)
    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape") closeAllMenus("");
    });

    window.addEventListener("resize", function () {
      if (window.innerWidth > 860) closeAllMenus("");
    }, { passive: true });

    window.addEventListener("dirumah:auth-changed", function () {
      closeAllMenus("");
      syncHeroGuestStatus();
    });
  });
})();


/* === PHASE 8.6: APPLE DARK APPEARANCE (iOS / iPadOS / macOS) === */
(function () {
  if (window.__drAppleDarkInstalled) return;
  window.__drAppleDarkInstalled = true;

  var LIGHT_BG = "#F4F1EA";
  var DARK_BG = "#121715";

  function getSavedManualTheme() {
    try {
      var v = localStorage.getItem("dirumah_theme_v1") || localStorage.getItem("theme") || "";
      return (v === "dark" || v === "light") ? v : "";
    } catch (_) {
      return "";
    }
  }

  function syncSafariChrome() {
    var root = document.documentElement;
    var isDark = root.getAttribute("data-theme") === "dark";
    var bg = isDark ? DARK_BG : LIGHT_BG;

    root.style.colorScheme = isDark ? "dark" : "light";
    root.style.backgroundColor = bg;

    var csMeta = document.querySelector('meta[name="color-scheme"]');
    if (!csMeta) {
      csMeta = document.createElement("meta");
      csMeta.setAttribute("name", "color-scheme");
      document.head.appendChild(csMeta);
    }
    csMeta.setAttribute("content", isDark ? "dark" : "light");

    // Sinkronkan status bar iPhone/iPad & toolbar Safari Mac
    var dynamicThemeMeta = document.querySelector('meta[name="theme-color"][data-dr-dynamic="1"]');
    if (!dynamicThemeMeta) {
      document.querySelectorAll('meta[name="theme-color"]').forEach(function (m) { m.remove(); });
      dynamicThemeMeta = document.createElement("meta");
      dynamicThemeMeta.setAttribute("name", "theme-color");
      dynamicThemeMeta.setAttribute("data-dr-dynamic", "1");
      document.head.appendChild(dynamicThemeMeta);
    }
    dynamicThemeMeta.setAttribute("content", bg);
  }

  function applyResolvedTheme() {
    var manual = getSavedManualTheme();
    var mq = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;
    var target = manual || (mq && mq.matches ? "dark" : "light");
    if (document.documentElement.getAttribute("data-theme") !== target) {
      document.documentElement.setAttribute("data-theme", target);
    }
    syncSafariChrome();
  }

  document.addEventListener("DOMContentLoaded", function () {
    applyResolvedTheme();

    // Pantau perubahan data-theme dari tombol toggle manual
    var obs = new MutationObserver(syncSafariChrome);
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

    // Pantau perubahan Dark Appearance OS real-time (mis. jadwal Sunset to Sunrise di iPhone/iPad/Mac)
    if (window.matchMedia) {
      var mq = window.matchMedia("(prefers-color-scheme: dark)");
      var onOsChange = function (e) {
        if (getSavedManualTheme()) return; // Hormati pilihan manual pengguna
        document.documentElement.setAttribute("data-theme", e.matches ? "dark" : "light");
        syncSafariChrome();
      };
      if (typeof mq.addEventListener === "function") {
        mq.addEventListener("change", onOsChange);
      } else if (typeof mq.addListener === "function") {
        mq.addListener(onOsChange);
      }
    }
  });
})();
