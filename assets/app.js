(function () {
  const STORAGE_KEY = "medbroty_progress_v1";

  function loadState() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY)) || { lessons: {} };
    } catch (e) {
      return { lessons: {} };
    }
  }

  function saveState(state) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  const BROTY_SVG = `
    <svg width="36" height="36" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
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
      const slugs = JSON.parse(card.dataset.lessonSlugs || "[]");
      const total = slugs.length;
      let done = 0;
      let scoreSum = 0;
      let scoredCount = 0;

      slugs.forEach((slug) => {
        const rec = state.lessons[slug];
        if (rec && rec.posttest && rec.posttest.submitted) {
          done++;
          if (typeof rec.posttest.score === "number") {
            scoreSum += rec.posttest.score;
            scoredCount++;
          }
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
        avg.textContent = scoredCount > 0 ? `Rata-rata Post: ${Math.round(scoreSum / scoredCount)}%` : "Belum ada nilai";
      }
    });

    const elTotalDone = document.getElementById("hero-total-done");
    const elAvgScore = document.getElementById("hero-avg-score");
    if (elTotalDone) elTotalDone.textContent = `${doneAll}/${totalAll}`;
    if (elAvgScore) {
      elAvgScore.textContent = scoredCountAll > 0 ? `${Math.round(scoreSumAll / scoredCountAll)}%` : "-";
    }
  }

  // 2. Update Subject Landing Page Badges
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

      if (rec && rec.posttest && rec.posttest.submitted) {
        done++;
        badge.className = "score-pill done";
        const preTxt = rec.pretest ? `Pre ${rec.pretest.score}% → ` : "";
        badge.textContent = `${preTxt}Posttest: ${rec.posttest.score}%`;
        if (statusText) statusText.textContent = "Selesai & Terkunci";
      } else if (rec && rec.pretest && rec.pretest.submitted) {
        badge.className = "score-pill in-progress";
        badge.textContent = `Pretest: ${rec.pretest.score}%`;
        if (statusText) statusText.textContent = "Lanjut Baca & Posttest →";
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

  // 3. Deterministic shuffle for Posttest so question order differs from Pretest
  function seededShuffle(arr, seedStr) {
    const copy = arr.map((item, idx) => ({ item, origIdx: idx }));
    let seed = 0;
    for (let i = 0; i < seedStr.length; i++) {
      seed = (seed * 31 + seedStr.charCodeAt(i)) >>> 0;
    }
    for (let i = copy.length - 1; i > 0; i--) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const j = seed % (i + 1);
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function extractKeywords(text) {
    const stop = new Set([
      "yang", "adalah", "berikut", "pada", "dengan", "kecuali", "pernyataan",
      "benar", "salah", "untuk", "dalam", "dari", "atau", "dan", "terutama",
      "disebabkan", "oleh", "menunjukkan", "paling", "tepat", "satu", "pilih",
      "jawaban", "sebagai", "memiliki", "terjadi", "akibat", "karena", "dapat"
    ]);
    return text
      .toLowerCase()
      .replace(/[^a-z0-9\u00C0-\u024F\s-]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length >= 4 && !stop.has(w));
  }

  // 4. Subtopic Page Engine
  function initLessonPage() {
    const root = document.getElementById("lesson-app");
    if (!root) return;

    const slug = root.dataset.slug;
    const quizData = JSON.parse(document.getElementById("quiz-json").textContent || "[]");
    const state = loadState();
    if (!state.lessons[slug]) state.lessons[slug] = {};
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
        s1.textContent = "1. Pretest (Belum ada soal)";
        s2.className = "stage-step active";
        if (lessonState.posttest && lessonState.posttest.submitted) {
          s3.className = "stage-step completed";
        }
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

    // If no quiz exists for this subtopic yet
    if (quizData.length === 0) {
      if (preSection) preSection.classList.add("hidden");
      if (matSection) matSection.classList.remove("hidden");
      const noQuizPost = document.getElementById("no-quiz-complete-wrap");
      if (noQuizPost) {
        noQuizPost.classList.remove("hidden");
        const btnDone = document.getElementById("btn-mark-read");
        if (lessonState.posttest && lessonState.posttest.submitted) {
          btnDone.textContent = "Sudah Ditandai Selesai Belajar ✓";
          btnDone.disabled = true;
        } else {
          btnDone.addEventListener("click", () => {
            lessonState.posttest = { submitted: true, score: 100, manual: true };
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

    // Render Quiz Helper
    function renderQuiz(container, items, mode, savedRecord) {
      const listEl = container.querySelector(".q-list");
      const submitBtn = container.querySelector(".btn-submit-quiz");
      const lockBadge = container.querySelector(".lock-badge");
      const resultBox = container.querySelector(".score-result-banner");

      listEl.innerHTML = "";
      items.forEach((entry, displayIdx) => {
        const q = entry.item;
        const origIdx = entry.origIdx;
        const qDiv = document.createElement("div");
        qDiv.className = "q-item";

        const stem = document.createElement("div");
        stem.className = "q-stem";
        stem.innerHTML = `${displayIdx + 1}. ${q.question}`;
        qDiv.appendChild(stem);

        const optsDiv = document.createElement("div");
        optsDiv.className = "q-options";

        Object.entries(q.options).forEach(([letter, optText]) => {
          const label = document.createElement("label");
          label.className = "q-opt";

          const input = document.createElement("input");
          input.type = "radio";
          input.name = `${mode}_q_${origIdx}`;
          input.value = letter;

          if (savedRecord && savedRecord.submitted) {
            input.disabled = true;
            if (savedRecord.answers[origIdx] === letter) {
              input.checked = true;
            }
            // Only reveal right/wrong in POSTTEST! Pretest stays hidden so student must study.
            if (mode === "posttest") {
              if (letter === q.answer) {
                label.classList.add("correct-ans");
              } else if (savedRecord.answers[origIdx] === letter && letter !== q.answer) {
                label.classList.add("wrong-ans");
              }
            }
          }

          const span = document.createElement("span");
          span.innerHTML = `<strong>${letter}.</strong> ${optText}`;
          label.appendChild(input);
          label.appendChild(span);
          optsDiv.appendChild(label);
        });

        qDiv.appendChild(optsDiv);
        listEl.appendChild(qDiv);
      });

      if (savedRecord && savedRecord.submitted) {
        submitBtn.disabled = true;
        submitBtn.textContent = mode === "pretest" ? "Pretest Terkunci (1x Kesempatan)" : "Posttest Terkunci (Selesai)";
        lockBadge.className = "lock-badge";
        lockBadge.textContent = "TERKUNCI • TIDAK BISA RETAKE";
        showScoreBanner(resultBox, mode, savedRecord);
      } else {
        submitBtn.addEventListener("click", () => {
          const answers = {};
          let unanswered = 0;
          items.forEach((entry) => {
            const origIdx = entry.origIdx;
            const checked = container.querySelector(`input[name="${mode}_q_${origIdx}"]:checked`);
            if (!checked) unanswered++;
            else answers[origIdx] = checked.value;
          });

          if (unanswered > 0) {
            alert(`Masih ada ${unanswered} soal yang belum diisi, Dok! Isi semua dulu karena cuma bisa 1x submit.`);
            return;
          }

          if (!confirm("Yakin mau kunci jawaban sekarang? Setelah submit, tes ini tidak bisa diulang (retake).")) {
            return;
          }

          let correct = 0;
          const wrongIndices = [];
          items.forEach((entry) => {
            const origIdx = entry.origIdx;
            const q = entry.item;
            if (answers[origIdx] === q.answer) {
              correct++;
            } else {
              wrongIndices.push(origIdx);
            }
          });

          const score = Math.round((correct / items.length) * 100);
          const record = {
            submitted: true,
            score,
            correct,
            total: items.length,
            answers,
            wrongIndices
          };

          lessonState[mode] = record;
          saveState(state);

          // Re-render locked state
          renderQuiz(container, items, mode, record);
          if (mode === "pretest") {
            unlockMaterialAndBroty(record);
          }
          updateStageBar();
        });
      }
    }

    function showScoreBanner(box, mode, rec) {
      box.classList.remove("hidden");
      if (mode === "pretest") {
        box.innerHTML = `
          <h3>Nilai Pretest Kamu: ${rec.score}% (${rec.correct}/${rec.total} Benar)</h3>
          <p style="margin:0;font-size:0.9rem;">Kunci jawaban masih disembunyikan biar kamu penasaran nyari di materi. <strong>Broty</strong> udah nyatet nomor-nomor yang tadi kepleset dan bakal nemenin kamu di bacaan bawah ini!</p>
        `;
      } else {
        const preScore = lessonState.pretest ? lessonState.pretest.score : 0;
        const diff = rec.score - preScore;
        const diffTxt = diff > 0 ? `Naik +${diff}% dari Pretest!` : diff === 0 ? `Sama dengan Pretest (${preScore}%).` : `Turun ${diff}% dari Pretest (${preScore}%).`;
        const brotyReact = rec.score >= 80
          ? "Gokil Dok! Otak klinisnya udah nyala banget, siap jaga bangsal!"
          : "Lumayan Dok, cek lagi yang warna merah di atas biar makin nempel di memori jangka panjang!";
        box.innerHTML = `
          <h3>Nilai Posttest Final: ${rec.score}% (${rec.correct}/${rec.total} Benar) — ${diffTxt}</h3>
          <p style="margin:4px 0 0;font-size:0.9rem;"><strong>Kata Broty:</strong> ${brotyReact} Pembahasan benar/salah sudah terbuka di tiap nomor di atas, dan nilai ini otomatis tercatat di halaman depan.</p>
        `;
      }
    }

    // Broty Adaptive Remediation inside Reading Material
    function unlockMaterialAndBroty(preRecord) {
      matSection.classList.remove("hidden");
      postSection.classList.remove("hidden");

      const debriefBox = document.getElementById("broty-pretest-debrief");
      const debriefText = document.getElementById("broty-debrief-content");
      const wrongIndices = preRecord.wrongIndices || [];

      if (wrongIndices.length === 0) {
        debriefBox.classList.remove("remediation");
        debriefText.innerHTML = `
          <p><strong>Wih, ngeri banget Dok! Pretest kamu 100% bener semua!</strong> 🎉</p>
          <p>Tetep baca santai catatan di bawah ini buat ngunci konsep dan jembatan keledainya sebelum ngerjain Posttest ya.</p>
        `;
        injectBrotyAvatars();
        return;
      }

      debriefBox.classList.add("remediation");
      const missedListHtml = wrongIndices.map((idx) => {
        const q = quizData[idx];
        const cleanStem = q.question.replace(/<[^>]+>/g, "");
        return `<li><strong>Soal #${idx + 1}:</strong> ${cleanStem}</li>`;
      }).join("");

      debriefText.innerHTML = `
        <p>Santai Dok, namanya juga pemanasan! Tadi di Pretest kamu sempat kepleset di <strong>${wrongIndices.length} konsep</strong> ini:</p>
        <ul style="margin:6px 0 10px;padding-left:20px;">${missedListHtml}</ul>
        <p>Aku udah kasih tanda <strong>Sorotan Broty (kuning)</strong> di paragraf materi di bawah yang ngebahas soal-soal tadi. Baca pelan-pelan ya, nanti pas Posttest pasti auto-bener!</p>
      `;

      // Highlight matching paragraphs/blocks in the article based on missed question keywords
      const articleEl = document.getElementById("lesson-article-body");
      if (articleEl) {
        const blocks = articleEl.querySelectorAll("p, li, .table-wrap");
        wrongIndices.forEach((idx) => {
          const q = quizData[idx];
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
            tag.textContent = `🩺 Broty Ngingetin (Terkait Pretest #${idx + 1} yang tadi salah): Fokus di bagian ini Dok!`;
            bestBlock.parentNode.insertBefore(wrapper, bestBlock);
            wrapper.appendChild(tag);
            wrapper.appendChild(bestBlock);
          }
        });
      }

      injectBrotyAvatars();
    }

    // Initialize Pretest (original order) and Posttest (shuffled order)
    const preItems = quizData.map((q, idx) => ({ item: q, origIdx: idx }));
    const postItems = seededShuffle(quizData, slug + "_post");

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
