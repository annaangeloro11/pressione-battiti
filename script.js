(() => {
  "use strict";

  /* ============ Storage ============ */
  const STORAGE_KEY = "ha_readings_v1";

  function loadReadings() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      console.error("Errore lettura dati salvati:", e);
      return [];
    }
  }

  function saveReadings(list) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  }

  let readings = loadReadings();

  function addReading(entry) {
    readings.push(entry);
    saveReadings(readings);
  }

  function deleteReading(id) {
    readings = readings.filter(r => r.id !== id);
    saveReadings(readings);
  }

  function sortedDesc() {
    return [...readings].sort((a, b) => new Date(b.dt) - new Date(a.dt));
  }

  function sortedAsc() {
    return [...readings].sort((a, b) => new Date(a.dt) - new Date(b.dt));
  }

  /* ============ Clinical status helpers (indicative ranges only) ============ */
  const STATUS_COLORS = {
    green: "#34D399",
    amber: "#FBBF24",
    red: "#FB6161",
    blue: "#60A5FA"
  };

  function getBPStatus(sys, dia) {
    if (sys > 180 || dia > 120) return { key: "red", label: "Crisi ipertensiva" };
    if (sys < 90 || dia < 60) return { key: "blue", label: "Bassa (ipotensione)" };
    if (sys >= 140 || dia >= 90) return { key: "red", label: "Ipertensione stadio 2" };
    if (sys >= 130 || dia >= 80) return { key: "amber", label: "Ipertensione stadio 1" };
    if (sys >= 120) return { key: "amber", label: "Elevata" };
    return { key: "green", label: "Normale" };
  }

  function getHRStatus(hr) {
    if (hr < 50) return { key: "blue", label: "Bassa" };
    if (hr <= 100) return { key: "green", label: "Normale" };
    if (hr <= 120) return { key: "amber", label: "Elevata" };
    return { key: "red", label: "Molto elevata" };
  }

  function worstStatusKey(keys) {
    const priority = ["red", "amber", "blue", "green"];
    for (const p of priority) if (keys.includes(p)) return p;
    return "green";
  }

  /* ============ Date formatting (it-IT) ============ */
  const MONTHS_IT = ["gennaio","febbraio","marzo","aprile","maggio","giugno",
                      "luglio","agosto","settembre","ottobre","novembre","dicembre"];

  function fmtDate(d) {
    return d.toLocaleDateString("it-IT", { day: "2-digit", month: "2-digit", year: "numeric" });
  }
  function fmtTime(d) {
    return d.toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" });
  }
  function fmtShort(d) {
    return d.toLocaleDateString("it-IT", { day: "2-digit", month: "2-digit" });
  }
  function dateKey(d) {
    return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
  }
  function toDatetimeLocalValue(d) {
    const pad = n => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  /* ============ Navigation ============ */
  const views = document.querySelectorAll(".view[data-view]");
  const navButtons = document.querySelectorAll(".bottomnav__btn");

  function showView(name) {
    views.forEach(v => v.hidden = v.id !== `view-${name}`);
    navButtons.forEach(b => b.classList.toggle("is-active", b.dataset.target === name));
    if (name === "calendar") renderCalendar();
    if (name === "charts") renderCharts();
  }

  navButtons.forEach(btn => {
    btn.addEventListener("click", () => showView(btn.dataset.target));
  });

  /* ============ Dashboard ============ */
  function renderDashboard() {
    const list = sortedDesc();
    const latest = list[0];

    if (latest) {
      document.getElementById("dash-sys").textContent = latest.sys;
      document.getElementById("dash-dia").textContent = latest.dia;
      document.getElementById("dash-hr").textContent = latest.hr;

      const bp = getBPStatus(latest.sys, latest.dia);
      const hr = getHRStatus(latest.hr);
      setStatusPill("dash-bp-status", bp);
      setStatusPill("dash-hr-status", hr);
    } else {
      document.getElementById("dash-sys").textContent = "--";
      document.getElementById("dash-dia").textContent = "--";
      document.getElementById("dash-hr").textContent = "--";
      setStatusPill("dash-bp-status", null);
      setStatusPill("dash-hr-status", null);
    }

    // 7-day averages
    const now = new Date();
    const weekAgo = new Date(now.getTime() - 7 * 24 * 3600 * 1000);
    const last7 = readings.filter(r => new Date(r.dt) >= weekAgo);

    if (last7.length) {
      const avgSys = Math.round(last7.reduce((s, r) => s + Number(r.sys), 0) / last7.length);
      const avgDia = Math.round(last7.reduce((s, r) => s + Number(r.dia), 0) / last7.length);
      const avgHr = Math.round(last7.reduce((s, r) => s + Number(r.hr), 0) / last7.length);
      document.getElementById("avg-bp").textContent = `${avgSys}/${avgDia}`;
      document.getElementById("avg-hr").textContent = `${avgHr}`;
      document.getElementById("dash-count-hint").textContent =
        `${last7.length} misurazion${last7.length === 1 ? "e" : "i"} negli ultimi 7 giorni.`;
    } else {
      document.getElementById("avg-bp").textContent = "--/--";
      document.getElementById("avg-hr").textContent = "--";
      document.getElementById("dash-count-hint").textContent = "Ancora nessuna misurazione negli ultimi 7 giorni.";
    }

    renderEntryList(document.getElementById("recent-list"), list.slice(0, 5), true);
  }

  function setStatusPill(elId, status) {
    const el = document.getElementById(elId);
    el.className = "vital-card__status";
    if (!status) {
      el.textContent = "Nessun dato ancora";
      return;
    }
    el.textContent = status.label;
    el.classList.add(`status-pill--${status.key}`);
  }

  function renderEntryList(ul, items, deletable) {
    ul.innerHTML = "";
    items.forEach(r => {
      const d = new Date(r.dt);
      const bp = getBPStatus(r.sys, r.dia);
      const hr = getHRStatus(r.hr);
      const dotKey = worstStatusKey([bp.key, hr.key]);

      const li = document.createElement("li");
      li.className = "entry-item";
      li.innerHTML = `
        <span class="entry-item__dot" style="background:${STATUS_COLORS[dotKey]}"></span>
        <span class="entry-item__body">
          <span class="entry-item__values">${r.sys}/${r.dia} mmHg · ${r.hr} bpm</span>
          <span class="entry-item__meta">${r.notes ? r.notes : "&nbsp;"}</span>
        </span>
        <span class="entry-item__when">${fmtDate(d)}<br>${fmtTime(d)}</span>
        ${deletable ? `<button class="entry-item__del" data-del="${r.id}" aria-label="Elimina">
          <svg viewBox="0 0 24 24" fill="none"><path d="M4 6h16M9 6V4h6v2m-8 0l1 14h10l1-14" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
        </button>` : ""}
      `;
      ul.appendChild(li);
    });

    ul.querySelectorAll("[data-del]").forEach(btn => {
      btn.addEventListener("click", () => {
        if (confirm("Eliminare questa misurazione?")) {
          deleteReading(btn.dataset.del);
          renderAll();
        }
      });
    });
  }

  /* ============ Calendar ============ */
  let calYear, calMonth; // calMonth: 0-11
  (function initCalDate() {
    const now = new Date();
    calYear = now.getFullYear();
    calMonth = now.getMonth();
  })();

  function renderCalendar() {
    document.getElementById("cal-label").textContent = `${MONTHS_IT[calMonth]} ${calYear}`;

    // map dateKey -> array of readings that day
    const byDay = {};
    readings.forEach(r => {
      const d = new Date(r.dt);
      const k = dateKey(d);
      (byDay[k] = byDay[k] || []).push(r);
    });

    const grid = document.getElementById("cal-grid");
    grid.innerHTML = "";

    const firstOfMonth = new Date(calYear, calMonth, 1);
    const startOffset = (firstOfMonth.getDay() + 6) % 7; // Monday-first
    const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
    const today = new Date();

    for (let i = 0; i < startOffset; i++) {
      const empty = document.createElement("div");
      empty.className = "cal-day cal-day--empty";
      grid.appendChild(empty);
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const cellDate = new Date(calYear, calMonth, day);
      const k = dateKey(cellDate);
      const dayReadings = byDay[k];
      const cell = document.createElement("div");
      cell.className = "cal-day";
      if (dayReadings) cell.classList.add("cal-day--has-data");
      if (dateKey(today) === k) cell.classList.add("cal-day--today");

      let dotHtml = "";
      if (dayReadings) {
        const keys = dayReadings.map(r => worstStatusKey([
          getBPStatus(r.sys, r.dia).key, getHRStatus(r.hr).key
        ]));
        const worst = worstStatusKey(keys);
        dotHtml = `<span class="cal-day__dot" style="background:${STATUS_COLORS[worst]}"></span>`;
      }
      cell.innerHTML = `<span>${day}</span>${dotHtml}`;

      if (dayReadings) {
        cell.addEventListener("click", () => showDayPanel(cellDate, dayReadings));
      }
      grid.appendChild(cell);
    }

    document.getElementById("cal-day-panel").hidden = true;
  }

  function showDayPanel(date, dayReadings) {
    const panel = document.getElementById("cal-day-panel");
    document.getElementById("cal-day-title").textContent = fmtDate(date);
    renderEntryList(document.getElementById("cal-day-list"),
      dayReadings.sort((a, b) => new Date(b.dt) - new Date(a.dt)), true);
    panel.hidden = false;
  }

  document.getElementById("cal-prev").addEventListener("click", () => {
    calMonth--; if (calMonth < 0) { calMonth = 11; calYear--; }
    renderCalendar();
  });
  document.getElementById("cal-next").addEventListener("click", () => {
    calMonth++; if (calMonth > 11) { calMonth = 0; calYear++; }
    renderCalendar();
  });

  /* ============ Heart rate view ============ */
  function renderHeartView() {
    const list = sortedDesc();
    if (list.length) {
      const latest = list[0];
      document.getElementById("heart-latest").textContent = latest.hr;
      setStatusPill("heart-latest-status", getHRStatus(latest.hr));
    } else {
      document.getElementById("heart-latest").textContent = "--";
      setStatusPill("heart-latest-status", null);
    }

    const ul = document.getElementById("heart-list");
    ul.innerHTML = "";
    list.forEach(r => {
      const d = new Date(r.dt);
      const hr = getHRStatus(r.hr);
      const li = document.createElement("li");
      li.className = "entry-item";
      li.innerHTML = `
        <span class="entry-item__dot" style="background:${STATUS_COLORS[hr.key]}"></span>
        <span class="entry-item__body">
          <span class="entry-item__values">${r.hr} bpm</span>
          <span class="entry-item__meta">${hr.label}</span>
        </span>
        <span class="entry-item__when">${fmtDate(d)}<br>${fmtTime(d)}</span>
      `;
      ul.appendChild(li);
    });
  }

  /* ============ Charts ============ */
  let chartBP = null;
  let chartHR = null;
  let currentRange = "7";

  function filterByRange(range) {
    const asc = sortedAsc();
    if (range === "all") return asc;
    const days = Number(range);
    const cutoff = new Date(Date.now() - days * 24 * 3600 * 1000);
    return asc.filter(r => new Date(r.dt) >= cutoff);
  }

  function chartBaseOptions() {
    return {
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      plugins: {
        legend: { labels: { color: "#9AA1C7", boxWidth: 12, font: { family: "Inter", size: 11 } } }
      },
      scales: {
        x: { ticks: { color: "#6B7099", font: { size: 10 } }, grid: { color: "#2A2F5C" } },
        y: { ticks: { color: "#6B7099", font: { size: 10 } }, grid: { color: "#2A2F5C" } }
      }
    };
  }

  function renderCharts() {
    const data = filterByRange(currentRange);
    const labels = data.map(r => fmtShort(new Date(r.dt)));

    if (chartBP) chartBP.destroy();
    if (chartHR) chartHR.destroy();

    const ctxBP = document.getElementById("chart-bp").getContext("2d");
    chartBP = new Chart(ctxBP, {
      type: "line",
      data: {
        labels,
        datasets: [
          { label: "Sistolica", data: data.map(r => r.sys), borderColor: "#FF4D6D", backgroundColor: "#FF4D6D", tension: 0.35, pointRadius: 3 },
          { label: "Diastolica", data: data.map(r => r.dia), borderColor: "#7C5CFF", backgroundColor: "#7C5CFF", tension: 0.35, pointRadius: 3 }
        ]
      },
      options: chartBaseOptions()
    });

    const ctxHR = document.getElementById("chart-hr").getContext("2d");
    chartHR = new Chart(ctxHR, {
      type: "line",
      data: {
        labels,
        datasets: [
          { label: "Battiti (bpm)", data: data.map(r => r.hr), borderColor: "#34D399", backgroundColor: "#34D399", tension: 0.35, pointRadius: 3 }
        ]
      },
      options: chartBaseOptions()
    });
  }

  document.getElementById("range-toggle").addEventListener("click", e => {
    const btn = e.target.closest(".segmented__btn");
    if (!btn) return;
    document.querySelectorAll("#range-toggle .segmented__btn").forEach(b => b.classList.remove("is-active"));
    btn.classList.add("is-active");
    currentRange = btn.dataset.range;
    renderCharts();
  });

  /* ============ Add reading modal ============ */
  const modalAdd = document.getElementById("modal-add");
  const formAdd = document.getElementById("form-add");

  function openAddModal() {
    document.getElementById("input-datetime").value = toDatetimeLocalValue(new Date());
    modalAdd.hidden = false;
  }
  function closeAddModal() {
    modalAdd.hidden = true;
    formAdd.reset();
  }

  document.getElementById("fab-add").addEventListener("click", openAddModal);
  document.getElementById("modal-add-close").addEventListener("click", closeAddModal);
  modalAdd.addEventListener("click", e => { if (e.target === modalAdd) closeAddModal(); });

  formAdd.addEventListener("submit", e => {
    e.preventDefault();
    const sys = Number(document.getElementById("input-sys").value);
    const dia = Number(document.getElementById("input-dia").value);
    const hr = Number(document.getElementById("input-hr").value);
    const dtVal = document.getElementById("input-datetime").value;
    const notes = document.getElementById("input-notes").value.trim();

    const entry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      dt: new Date(dtVal).toISOString(),
      sys, dia, hr, notes
    };
    addReading(entry);
    closeAddModal();
    renderAll();
    showToast("Misurazione salvata");
  });

  /* ============ Export PDF modal ============ */
  const modalExport = document.getElementById("modal-export");
  let exportRange = "30";

  document.getElementById("btn-export").addEventListener("click", () => { modalExport.hidden = false; });
  document.getElementById("modal-export-close").addEventListener("click", () => { modalExport.hidden = true; });
  modalExport.addEventListener("click", e => { if (e.target === modalExport) modalExport.hidden = true; });

  document.getElementById("export-range-toggle").addEventListener("click", e => {
    const btn = e.target.closest(".segmented__btn");
    if (!btn) return;
    document.querySelectorAll("#export-range-toggle .segmented__btn").forEach(b => b.classList.remove("is-active"));
    btn.classList.add("is-active");
    exportRange = btn.dataset.range;
  });

  document.getElementById("btn-generate-pdf").addEventListener("click", () => {
    generatePDF(exportRange);
  });

  function buildOffscreenChart(labels, datasets, w, h) {
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const chart = new Chart(canvas.getContext("2d"), {
      type: "line",
      data: { labels, datasets },
      options: {
        responsive: false,
        animation: false,
        devicePixelRatio: 2,
        plugins: { legend: { labels: { color: "#333", font: { size: 11 } } } },
        scales: {
          x: { ticks: { color: "#333", font: { size: 9 } }, grid: { color: "#ddd" } },
          y: { ticks: { color: "#333", font: { size: 9 } }, grid: { color: "#ddd" } }
        }
      }
    });
    const img = chart.toBase64Image();
    chart.destroy();
    return img;
  }

  function generatePDF(range) {
    const data = filterByRange(range);
    if (!data.length) {
      showToast("Nessun dato nel periodo selezionato");
      return;
    }

    const rangeLabel = range === "all" ? "storico completo" :
      range === "90" ? "ultimi 3 mesi" : "ultimo mese";

    const avg = arr => Math.round(arr.reduce((a, b) => a + b, 0) / arr.length);
    const sysArr = data.map(r => r.sys), diaArr = data.map(r => r.dia), hrArr = data.map(r => r.hr);
    const stats = {
      avgSys: avg(sysArr), minSys: Math.min(...sysArr), maxSys: Math.max(...sysArr),
      avgDia: avg(diaArr), minDia: Math.min(...diaArr), maxDia: Math.max(...diaArr),
      avgHr: avg(hrArr), minHr: Math.min(...hrArr), maxHr: Math.max(...hrArr)
    };

    const labels = data.map(r => fmtShort(new Date(r.dt)));
    const bpImg = buildOffscreenChart(labels, [
      { label: "Sistolica", data: sysArr, borderColor: "#D6336C", backgroundColor: "#D6336C", pointRadius: 2, tension: 0.3 },
      { label: "Diastolica", data: diaArr, borderColor: "#6741D9", backgroundColor: "#6741D9", pointRadius: 2, tension: 0.3 }
    ], 700, 300);
    const hrImg = buildOffscreenChart(labels, [
      { label: "Battiti (bpm)", data: hrArr, borderColor: "#0CA678", backgroundColor: "#0CA678", pointRadius: 2, tension: 0.3 }
    ], 700, 300);

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ unit: "mm", format: "a4" });
    const pageWidth = doc.internal.pageSize.getWidth();
    const margin = 14;
    let y = 18;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(17);
    doc.text("Report Pressione Arteriosa e Battiti Cardiaci", margin, y);
    y += 7;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(90);
    doc.text(`Periodo: ${rangeLabel}  ·  Generato il ${fmtDate(new Date())}`, margin, y);
    y += 9;

    doc.setTextColor(20);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.text("Riepilogo del periodo", margin, y);
    y += 6;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    const summaryLines = [
      `Pressione sistolica: media ${stats.avgSys} mmHg (min ${stats.minSys} - max ${stats.maxSys})`,
      `Pressione diastolica: media ${stats.avgDia} mmHg (min ${stats.minDia} - max ${stats.maxDia})`,
      `Battiti cardiaci: media ${stats.avgHr} bpm (min ${stats.minHr} - max ${stats.maxHr})`,
      `Numero misurazioni: ${data.length}`
    ];
    summaryLines.forEach(line => { doc.text(line, margin, y); y += 5; });
    y += 3;

    const imgW = pageWidth - margin * 2;
    const imgH = imgW * (300 / 700);
    doc.addImage(bpImg, "PNG", margin, y, imgW, imgH);
    y += imgH + 6;
    doc.addImage(hrImg, "PNG", margin, y, imgW, imgH);
    y += imgH + 8;

    const tableBody = sortedAsc()
      .filter(r => data.includes(r))
      .map(r => {
        const d = new Date(r.dt);
        return [fmtDate(d), fmtTime(d), `${r.sys}`, `${r.dia}`, `${r.hr}`, r.notes || ""];
      });

    doc.autoTable({
      startY: y,
      head: [["Data", "Ora", "Sistolica", "Diastolica", "Battiti", "Note"]],
      body: tableBody,
      styles: { fontSize: 8.5, cellPadding: 2.2 },
      headStyles: { fillColor: [23, 27, 58] },
      margin: { left: margin, right: margin }
    });

    doc.setFontSize(8);
    doc.setTextColor(140);
    doc.text("Valori indicativi basati su range generali di riferimento. Non sostituiscono una valutazione medica.",
      margin, doc.internal.pageSize.getHeight() - 8);

    const fname = `report-pressione-battiti-${new Date().toISOString().slice(0,10)}.pdf`;
    doc.save(fname);
    modalExport.hidden = true;
    showToast("PDF scaricato");
  }

  /* ============ Toast ============ */
  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById("toast");
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, 2200);
  }

  /* ============ Render everything ============ */
  function renderAll() {
    renderDashboard();
    renderHeartView();
    const calVisible = !document.getElementById("view-calendar").hidden;
    const chartsVisible = !document.getElementById("view-charts").hidden;
    if (calVisible) renderCalendar();
    if (chartsVisible) renderCharts();
  }

  renderAll();
})();
