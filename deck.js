(function () {
  "use strict";

  var slides = Array.prototype.slice.call(document.querySelectorAll(".slide"));
  if (!slides.length) return;

  var current = 0;
  var total = slides.length;

  var counterEl = document.getElementById("slideCounter");
  var progressFill = document.getElementById("progressFill");
  var progressTrack = document.getElementById("progressTrack");
  var notesPanel = document.getElementById("notesPanel");
  var notesText = document.getElementById("notesText");
  var notesBtn = document.getElementById("notesBtn");
  var overviewModal = document.getElementById("overviewModal");
  var overviewGrid = document.getElementById("overviewGrid");
  var overviewBtn = document.getElementById("overviewBtn");
  var closeOverviewBtn = document.getElementById("closeOverviewBtn");
  var prevBtn = document.getElementById("prevBtn");
  var nextBtn = document.getElementById("nextBtn");
  var fsBtn = document.getElementById("fsBtn");
  var timerBtn = document.getElementById("timerBtn");

  // 10-minute presentation timer (7m talk + 3m Q&A)
  var timerRunning = false;
  var timerSeconds = 0;
  var timerHandle = null;

  function pad2(n) {
    return n < 10 ? "0" + n : String(n);
  }

  function renderTimer() {
    if (!timerBtn) return;
    var mins = Math.floor(timerSeconds / 60);
    var secs = timerSeconds % 60;
    timerBtn.textContent = (timerRunning ? "⏸ " : "⏱ ") + pad2(mins) + ":" + pad2(secs) + " / 10:00";
    timerBtn.classList.remove("warn", "over");
    if (timerSeconds >= 600) {
      timerBtn.classList.add("over");
    } else if (timerSeconds >= 420) {
      timerBtn.classList.add("warn");
    }
  }

  function toggleTimer() {
    if (timerRunning) {
      clearInterval(timerHandle);
      timerHandle = null;
      timerRunning = false;
    } else {
      timerRunning = true;
      timerHandle = setInterval(function () {
        timerSeconds += 1;
        renderTimer();
      }, 1000);
    }
    renderTimer();
  }

  function resetTimer() {
    if (timerHandle) clearInterval(timerHandle);
    timerHandle = null;
    timerRunning = false;
    timerSeconds = 0;
    renderTimer();
  }

  function getSlideTitle(slide, idx) {
    var h = slide.querySelector("h1, h2");
    return h ? h.textContent.trim() : "슬라이드 " + (idx + 1);
  }

  function getSlideTime(slide) {
    var chip = slide.querySelector(".time-chip");
    return chip ? chip.textContent.trim() : "";
  }

  function updateNotes() {
    if (!notesText) return;
    var noteEl = slides[current].querySelector(".speaker-note");
    notesText.textContent = noteEl
      ? noteEl.textContent.trim()
      : "이 슬라이드에 등록된 발표 대본이 없습니다.";
  }

  function buildOverview() {
    if (!overviewGrid) return;
    while (overviewGrid.firstChild) {
      overviewGrid.removeChild(overviewGrid.firstChild);
    }
    slides.forEach(function (slide, idx) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "overview-item" + (idx === current ? " current" : "");

      var numDiv = document.createElement("div");
      numDiv.className = "ov-num";
      numDiv.textContent = "SLIDE " + pad2(idx + 1);

      var titleDiv = document.createElement("div");
      titleDiv.className = "ov-title";
      titleDiv.textContent = getSlideTitle(slide, idx);

      var timeText = getSlideTime(slide);
      btn.appendChild(numDiv);
      btn.appendChild(titleDiv);
      if (timeText) {
        var timeDiv = document.createElement("div");
        timeDiv.className = "ov-time";
        timeDiv.textContent = timeText;
        btn.appendChild(timeDiv);
      }

      btn.addEventListener("click", function () {
        goTo(idx);
        toggleOverview(false);
      });
      overviewGrid.appendChild(btn);
    });
  }

  function goTo(index) {
    if (index < 0) index = 0;
    if (index >= total) index = total - 1;
    slides[current].classList.remove("active");
    current = index;
    slides[current].classList.add("active");
    slides[current].scrollTop = 0;

    if (counterEl) {
      counterEl.textContent = pad2(current + 1) + " / " + pad2(total);
    }
    if (progressFill) {
      progressFill.style.width = (((current + 1) / total) * 100).toFixed(2) + "%";
    }
    if (prevBtn) prevBtn.disabled = current === 0;
    if (nextBtn) nextBtn.disabled = current === total - 1;

    updateNotes();
    if (overviewModal && overviewModal.classList.contains("open")) {
      buildOverview();
    }

    try {
      history.replaceState(null, "", "#slide-" + (current + 1));
    } catch (e) {
      // Ignore history errors on restricted origins
    }
  }

  function toggleNotes(force) {
    if (!notesPanel || !notesBtn) return;
    var open = typeof force === "boolean" ? force : !notesPanel.classList.contains("open");
    notesPanel.classList.toggle("open", open);
    notesBtn.classList.toggle("active", open);
  }

  function toggleOverview(force) {
    if (!overviewModal || !overviewBtn) return;
    var open = typeof force === "boolean" ? force : !overviewModal.classList.contains("open");
    if (open) buildOverview();
    overviewModal.classList.toggle("open", open);
    overviewBtn.classList.toggle("active", open);
  }

  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      if (document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen().catch(function () {});
      }
    } else if (document.exitFullscreen) {
      document.exitFullscreen().catch(function () {});
    }
  }

  // Event bindings
  if (prevBtn) prevBtn.addEventListener("click", function () { goTo(current - 1); });
  if (nextBtn) nextBtn.addEventListener("click", function () { goTo(current + 1); });
  if (notesBtn) notesBtn.addEventListener("click", function () { toggleNotes(); });
  if (overviewBtn) overviewBtn.addEventListener("click", function () { toggleOverview(); });
  if (closeOverviewBtn) closeOverviewBtn.addEventListener("click", function () { toggleOverview(false); });
  if (fsBtn) fsBtn.addEventListener("click", toggleFullscreen);

  if (timerBtn) {
    timerBtn.addEventListener("click", toggleTimer);
    timerBtn.addEventListener("dblclick", function (e) {
      e.preventDefault();
      resetTimer();
    });
    renderTimer();
  }

  if (progressTrack) {
    progressTrack.addEventListener("click", function (e) {
      var rect = progressTrack.getBoundingClientRect();
      var ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      goTo(Math.min(total - 1, Math.floor(ratio * total)));
    });
  }

  document.addEventListener("keydown", function (e) {
    if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    var key = e.key;
    if (key === "Escape") {
      if (overviewModal && overviewModal.classList.contains("open")) {
        toggleOverview(false);
      } else if (notesPanel && notesPanel.classList.contains("open")) {
        toggleNotes(false);
      }
      return;
    }
    if (overviewModal && overviewModal.classList.contains("open")) return;

    if (key === "ArrowRight" || key === "PageDown" || key === " ") {
      e.preventDefault();
      goTo(current + 1);
    } else if (key === "ArrowLeft" || key === "PageUp") {
      e.preventDefault();
      goTo(current - 1);
    } else if (key === "Home") {
      e.preventDefault();
      goTo(0);
    } else if (key === "End") {
      e.preventDefault();
      goTo(total - 1);
    } else if (key === "n" || key === "N") {
      toggleNotes();
    } else if (key === "g" || key === "G") {
      toggleOverview();
    } else if (key === "f" || key === "F") {
      toggleFullscreen();
    } else if (key === "t" || key === "T") {
      toggleTimer();
    }
  });

  // Touch swipe navigation
  var touchStartX = null;
  document.addEventListener("touchstart", function (e) {
    if (e.touches && e.touches.length === 1) {
      touchStartX = e.touches[0].clientX;
    }
  }, { passive: true });
  document.addEventListener("touchend", function (e) {
    if (touchStartX === null || !e.changedTouches || !e.changedTouches.length) return;
    var dx = e.changedTouches[0].clientX - touchStartX;
    touchStartX = null;
    if (Math.abs(dx) > 55) {
      if (dx < 0) goTo(current + 1);
      else goTo(current - 1);
    }
  }, { passive: true });

  // Initial slide from hash
  var initial = 0;
  var m = /^#slide-(\d+)$/.exec(window.location.hash || "");
  if (m) {
    var parsed = parseInt(m[1], 10) - 1;
    if (parsed >= 0 && parsed < total) initial = parsed;
  }
  goTo(initial);
})();
