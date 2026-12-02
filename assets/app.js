(function () {
  const STORAGE_KEY = "medbroty_progress_v2";
  const LEGACY_KEY = "medbroty_progress_v1";

  function safeJsonParse(raw, fallback) {
    if (!raw || typeof raw !== "string") return fallback;
    try {
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" ? parsed : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function loadState() {
    const current = safeJsonParse(localStorage.getItem(STORAGE_KEY), null);
    if (current && current.schemaVersion === 2 && current.lessons) {
      return current;
    }
    // Migrasi otomatis dari v1 jika ada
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

  function saveState(state) {
    try {
      state.schemaVersion = 2;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      // Abaikan jika storage penuh/private mode ketat
    }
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
      if (!el.innerHTML.trim()) el.innerHTML = BROTY_SVG;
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

  // 1. Update Home Page Progress Bars
  function initHomePage() {
    const cards = document.querySelectorAll("[data-system-slug]");
    if (!cards.length) return;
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
      let scoreSum = 0;
      let scoredCount = 0;

      slugs.forEach((slug) => {
        const rec = state.lessons[slug];
        if (isLessonCompleted(rec)) done++;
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

      const pct = total > 0 ? Math.round((done / total) * 100) : 0;
      const fill = card.querySelector(".progress-fill");
      const text = card.querySelector(".progress-text");
      const avg = card.querySelector(".progress-avg");
      if (fill) fill.style.width = pct + "%";
      if (text) text.textContent = `${done}/${total} Submateri (${pct}%)`;
      if (avg) {
        avg.textContent = scoredCount > 0 ? `Rata-rata Post: ${Math.round(scoreSum / scoredCount)}%` : (done > 0 ? "Selesai dibaca" : "Mulai belajar →");
      }
    });

    const elTotalDone = document.getElementById("hero-total-done");
    const elAvgScore = document.getElementById("hero-avg-score");
    if (elTotalDone) elTotalDone.textContent = `${doneAll}/${totalAll}`;
    if (elAvgScore) {
      elAvgScore.textContent = scoredCountAll > 0 ? `${Math.round(scoreSumAll / scoredCountAll)}%` : "-";
    }
  }

  // 2. Update System Landing Page Badges
  function initSystemPage() {
    const cards = document.querySelectorAll("[data-lesson-slug]");
    if (!cards.length) return;
    const state = loadState();
    let done = 0;

    cards.forEach((card) => {
      const slug = card.dataset.lessonSlug;
      const rec = state.lessons[slug];
      const badge = card.querySelector(".score-pill");
      const statusText = card.querySelector(".lesson-status-text");
      if (!badge) return;

      const realScore = getRealPosttestScore(rec);
      if (realScore !== null) {
        done++;
        badge.className = "score-pill done";
        const preTxt = rec.pretest ? `Pre ${rec.pretest.score}% → ` : "";
        badge.textContent = `${preTxt}Posttest: ${realScore}%`;
        if (statusText) statusText.textContent = "Lihat Pembahasan →";
      } else if (rec && rec.completed) {
        done++;
        badge.className = "score-pill done";
        badge.textContent = "Selesai Dibaca ✓";
        if (statusText) statusText.textContent = "Baca Ulang →";
      } else if (rec && rec.pretest && rec.pretest.submitted) {
        badge.className = "score-pill in-progress";
        badge.textContent = `Pretest: ${rec.pretest.score}%`;
        if (statusText) statusText.textContent = "Lanjutkan ke Materi →";
      } else {
        badge.className = "score-pill todo";
        badge.textContent = "Belum Dikerjakan";
        if (statusText) statusText.textContent = "Mulai Pretest →";
      }
    });

    const sysProg = document.getElementById("system-progress-summary");
    if (sysProg) {
      sysProg.textContent = `${done}/${cards.length} Submateri Tuntas`;
    }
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

  // 3. Subtopic Page Engine
  function initLessonPage() {
    const root = document.getElementById("lesson-app");
    if (!root) return;

    const slug = root.dataset.slug || "unknown";
    const quizScript = document.getElementById("quiz-json");
    const rawQuiz = safeJsonParse(quizScript ? quizScript.textContent : "[]", []);
    const quizData = Array.isArray(rawQuiz)
      ? rawQuiz.filter((q) => q && typeof q.question === "string" && q.options && typeof q.options === "object" && q.answer)
      : [];

    const state = loadState();
    if (!state.lessons[slug]) state.lessons[slug] = { drafts: {} };
    if (!state.lessons[slug].drafts) state.lessons[slug].drafts = {};
    const lessonState = state.lessons[slug];

    const preSection = document.getElementById("stage-pretest");
    const matSection = document.getElementById("stage-material");
    const postSection = document.getElementById("stage-posttest");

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
      }

      if (lessonState.posttest && lessonState.posttest.submitted) {
        s2.className = "stage-step completed";
        s3.className = "stage-step completed";
        s3.textContent = `3. Posttest (${lessonState.posttest.score}% • Terkunci)`;
      } else if (lessonState.pretest && lessonState.pretest.submitted) {
        s3.className = "stage-step active";
      }
    }

    // Materi tanpa bank soal -> pisahkan completed: true dari score (score tetap null!)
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
          btnDone.addEventListener("click", () => {
            lessonState.completed = true;
            lessonState.completedAt = new Date().toISOString();
            saveState(state);
            btnDone.textContent = "Sudah Ditandai Selesai Belajar ✓";
            btnDone.disabled = true;
            updateStageBar();
          });
        }
      }
      updateStageBar();
      injectBrotyAvatars();
      return;
    }

    function buildQuizItems(mode) {
      const base = quizData.map((q, idx) => ({ item: q, origIdx: idx }));
      const ordered = mode === "posttest" ? seededShuffle(base, `${slug}_post_order`) : base;
      const letters = ["A", "B", "C", "D", "E"];

      return ordered.map((entry) => {
        const rawEntries = Object.entries(entry.item.options).map(([origKey, text]) => ({
          origKey,
          text
        }));
        // Acak urutan opsi A-E secara deterministik agar kunci tidak pernah menumpuk di satu huruf
        const shuffledOpts = seededShuffle(rawEntries, `${slug}_${mode}_opt_${entry.origIdx}`);
        const mappedOpts = shuffledOpts.map((opt, i) => ({
          displayLetter: letters[i] || opt.origKey,
          origKey: opt.origKey,
          text: opt.text
        }));
        return {
          ...entry,
          mappedOpts
        };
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
        submitBtn.onclick = () => {
          const missingNums = [];
          items.forEach((entry, displayIdx) => {
            if (!draftAnswers[entry.origIdx]) missingNums.push(displayIdx + 1);
          });

          if (missingNums.length > 0) {
            alertEl.classList.remove("hidden");
            alertEl.innerHTML = `<strong>Belum lengkap:</strong> Masih ada <strong>${missingNums.length} soal</strong> yang belum diisi (Nomor: ${missingNums.join(", ")}). Klik nomor di bawah atau lengkapi dulu sebelum mengunci jawaban.`;
            alertEl.focus();
            const firstMissing = document.getElementById(`${mode}_card_${missingNums[0]}`);
            if (firstMissing) firstMissing.scrollIntoView({ behavior: "smooth", block: "center" });
            return;
          }

          // Tampilkan panel review inline (tanpa dialog bawaan browser)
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
            <p style="margin:0;font-size:0.86rem;color:var(--muted);">Periksa lagi pilihan kamu di bawah. Setelah dikunci, hasil tes ini bersifat permanen (tidak bisa diulang).</p>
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
          <p style="margin:0;font-size:0.9rem;">Kunci jawaban sengaja disembunyikan agar kamu aktif menemukannya di materi. <strong>Broty</strong> sudah menandai bagian bacaan yang perlu fokus ekstra di bawah ini.</p>
        `;
      } else {
        const preScore = lessonState.pretest ? lessonState.pretest.score : 0;
        const diff = rec.score - preScore;
        const diffTxt = diff > 0 ? `Naik +${diff}% dari Pretest!` : diff === 0 ? `Sama dengan Pretest (${preScore}%).` : `Turun ${Math.abs(diff)}% dari Pretest (${preScore}%).`;
        const brotyReact = rec.score >= 80
          ? "Mantap! Konsep utamanya sudah kuat—cek lagi satu-dua detail yang masih merah kalau ada."
          : "Progress yang bagus! Tinjau lagi opsi bertanda ✗ Salah dan ✓ Benar di atas supaya makin nempel.";
        box.innerHTML = `
          <h3>Nilai Posttest Akhir: ${rec.score}% (${rec.correct}/${rec.total} Benar) — ${diffTxt}</h3>
          <p style="margin:4px 0 0;font-size:0.9rem;"><strong>Kata Broty:</strong> ${brotyReact}</p>
        `;
      }
      if (shouldFocus) {
        box.focus();
      }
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
          <p><strong>Keren banget! Pretest kamu 100% benar semua!</strong> 🎉</p>
          <p>Tetap baca ringkasan klinis dan jembatan keledai di bawah ini sebelum mengunci nilai Posttest ya.</p>
        `;
        injectBrotyAvatars();
        return;
      }

      debriefBox.classList.add("remediation");
      const missedListHtml = wrongIndices.map((idx) => {
        const q = quizData[idx];
        if (!q) return "";
        const cleanStem = q.question.replace(/<[^>]+>/g, "");
        return `<li><strong>Konsep #${idx + 1}:</strong> ${sanitizeBasicHtml(cleanStem)}</li>`;
      }).join("");

      debriefText.innerHTML = `
        <p>Santai, pemanasan itu memang buat nyari celah! Di Pretest tadi kamu sempat kepleset di <strong>${wrongIndices.length} poin</strong> ini:</p>
        <ul style="margin:6px 0 10px;padding-left:20px;">${missedListHtml}</ul>
        <p>Broty sudah memberi tanda <strong>Sorotan Kuning</strong> pada paragraf materi yang paling relevan di bawah. Fokus di situ biar Posttest nanti melesat!</p>
      `;

      const articleEl = document.getElementById("lesson-article-body");
      if (articleEl) {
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
            tag.textContent = `🩺 Sorotan Broty (Terkait Pretest #${idx + 1} yang sempat salah): Fokus di bagian ini!`;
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

  document.addEventListener("DOMContentLoaded", () => {
    injectBrotyAvatars();
    initHomePage();
    initSystemPage();
    initLessonPage();
  });
})();
