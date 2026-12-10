(function () {
  var MONTHS = ["january","february","march","april","may","june","july","august","september","october","november","december"];
  var COLORS = ["#2563eb", "#f59e0b", "#16a34a", "#dc2626"];
  var section = document.getElementById("analytics");
  var navBtn = document.getElementById("nav-analytics");
  var active = false;
  var statusChart = null;
  var monthChart = null;

  function parts() {
    return [
      document.getElementById("stats"),
      document.getElementById("add-form"),
      document.querySelector(".toolbar"),
      document.querySelector(".board"),
    ];
  }

  function enter() {
    active = true;
    parts().forEach(function (el) { el.style.display = "none"; });
    section.style.display = "block";
    document.querySelectorAll(".nav button").forEach(function (b) {
      b.classList.remove("active");
    });
    navBtn.classList.add("active");
    document.getElementById("page-title").textContent = "Analytics";
    draw();
  }

  function leave() {
    if (!active) return;
    active = false;
    parts().forEach(function (el) { el.style.display = ""; });
    section.style.display = "none";
    navBtn.classList.remove("active");
  }

  function monthIndex(dateText) {
    var m = String(dateText || "").match(/[A-Za-z]+/);
    return m ? MONTHS.indexOf(m[0].toLowerCase()) : -1;
  }

  function draw() {
    var note = section.querySelector(".an-note");
    if (typeof Chart === "undefined") {
      note.textContent = "Charts could not load. Check your internet connection.";
      return;
    }
    note.textContent = "Months are taken from the applied date of each job.";

    var jobs = allJobs;
    var total = jobs.length;
    function count(s) {
      return jobs.filter(function (j) { return j.status === s; }).length;
    }
    var applied = count("applied");
    var interview = count("interview");
    var offer = count("offer");
    var rejected = count("rejected");
    function pct(v) {
      return total ? Math.round((v * 100) / total) + "%" : "0%";
    }

    document.getElementById("an-kpis").innerHTML =
      '<div class="an-kpi"><strong>' + pct(interview + offer) + "</strong><span>Interview rate</span></div>" +
      '<div class="an-kpi"><strong>' + pct(offer) + "</strong><span>Offer rate</span></div>" +
      '<div class="an-kpi"><strong>' + (applied + interview) + "</strong><span>Active applications</span></div>";

    var cs = getComputedStyle(document.body);
    var textColor = cs.getPropertyValue("--muted").trim() || "#64748b";
    var gridColor = cs.getPropertyValue("--border").trim() || "#cbd5e1";

    if (statusChart) statusChart.destroy();
    statusChart = new Chart(document.getElementById("chart-status"), {
      type: "doughnut",
      data: {
        labels: ["Applied", "Interview", "Offer", "Rejected"],
        datasets: [{ data: [applied, interview, offer, rejected], backgroundColor: COLORS, borderWidth: 0 }],
      },
      options: {
        maintainAspectRatio: false,
        plugins: { legend: { position: "bottom", labels: { color: textColor } } },
      },
    });

    var now = new Date();
    var labels = [];
    var keys = [];
    for (var i = 5; i >= 0; i--) {
      var d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      keys.push(d.getMonth());
      labels.push(d.toLocaleString("en-GB", { month: "short" }));
    }
    var perMonth = keys.map(function (k) {
      return jobs.filter(function (j) { return monthIndex(j.date) === k; }).length;
    });

    if (monthChart) monthChart.destroy();
    monthChart = new Chart(document.getElementById("chart-month"), {
      type: "bar",
      data: {
        labels: labels,
        datasets: [{ label: "Applications", data: perMonth, backgroundColor: "#7c3aed", borderRadius: 6 }],
      },
      options: {
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { ticks: { color: textColor }, grid: { display: false } },
          y: { beginAtZero: true, ticks: { color: textColor, precision: 0 }, grid: { color: gridColor } },
        },
      },
    });
  }

  navBtn.addEventListener("click", enter);
  document.querySelectorAll(".nav button[data-view]").forEach(function (b) {
    b.addEventListener("click", leave);
  });
  document.getElementById("nav-add").addEventListener("click", leave);
  document.getElementById("new-btn").addEventListener("click", leave);

  new MutationObserver(function () {
    if (active) draw();
  }).observe(document.getElementById("stats"), { childList: true });

  new MutationObserver(function () {
    if (active) draw();
  }).observe(document.body, { attributes: true, attributeFilter: ["class"] });
})();
