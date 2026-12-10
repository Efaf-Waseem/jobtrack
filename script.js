const BASE =
  location.hostname === "localhost" || location.hostname === "127.0.0.1"
    ? "http://localhost:5000"
    : "";
const API = BASE + "/api/jobs";
const statuses = ["applied", "interview", "offer", "rejected"];
const form = document.getElementById("add-form");
const stats = document.getElementById("stats");
const searchBox = document.getElementById("search");
const sortBox = document.getElementById("sort");
const mainEl = document.querySelector("main.container");
const authScreen = document.getElementById("auth-screen");
const authForm = document.getElementById("auth-form");
let allJobs = [];
let authMode = "login";
let view = "all";

// ---------- Auth helpers ----------
async function authFetch(url, options) {
  const res = await fetch(url, {
    ...(options || {}),
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + localStorage.getItem("jt_token"),
    },
  });
  if (res.status === 401) {
    logout();
    throw new Error("Not logged in");
  }
  return res;
}

function updateSidebar() {
  const user = JSON.parse(localStorage.getItem("jt_user") || "{}");
  const name = user.name || "there";
  document.getElementById("user-name").textContent = name;
  document.getElementById("avatar").textContent = name.charAt(0).toUpperCase();
  document.getElementById("greeting").textContent =
    "Hi, " + name + " 👋 Here is your job hunt at a glance.";
}

function showApp() {
  authScreen.style.display = "none";
  mainEl.style.display = "";
  updateSidebar();
  loadJobs();
}

function showAuth() {
  mainEl.style.display = "none";
  authScreen.style.display = "block";
}

function logout() {
  localStorage.removeItem("jt_token");
  localStorage.removeItem("jt_user");
  allJobs = [];
  showAuth();
}

function setAuthMode(mode) {
  authMode = mode;
  const isLogin = mode === "login";
  document.getElementById("auth-title").textContent = isLogin
    ? "Login"
    : "Create account";
  document.getElementById("auth-name").style.display = isLogin ? "none" : "block";
  document.getElementById("auth-submit").textContent = isLogin
    ? "Login"
    : "Register";
  document.getElementById("auth-switch-text").textContent = isLogin
    ? "New here?"
    : "Already have an account?";
  document.getElementById("auth-toggle").textContent = isLogin
    ? "Create an account"
    : "Login";
  document.getElementById("auth-error").textContent = "";
}

document.getElementById("auth-toggle").addEventListener("click", function (e) {
  e.preventDefault();
  setAuthMode(authMode === "login" ? "register" : "login");
});

authForm.addEventListener("submit", async function (e) {
  e.preventDefault();
  const errorEl = document.getElementById("auth-error");
  errorEl.textContent = "";

  const body = {
    email: document.getElementById("auth-email").value,
    password: document.getElementById("auth-password").value,
  };
  if (authMode === "register") {
    body.name = document.getElementById("auth-name").value;
  }

  try {
    const res = await fetch(BASE + "/api/auth/" + authMode, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    if (!res.ok) {
      errorEl.textContent = data.message || "Something went wrong";
      return;
    }
    localStorage.setItem("jt_token", data.token);
    localStorage.setItem("jt_user", JSON.stringify(data.user));
    authForm.reset();
    showApp();
  } catch (err) {
    errorEl.textContent = "Cannot connect to the server. Is it running?";
  }
});

// ---------- Sidebar / views ----------
function setView(v) {
  view = v;
  document.querySelectorAll(".nav button[data-view]").forEach(function (b) {
    b.classList.toggle("active", b.dataset.view === v);
  });
  document.getElementById("page-title").textContent =
    v === "due" ? "Follow-ups" : "Dashboard";
  applyFilter();
}

function openForm() {
  setView("all");
  form.classList.add("open");
  form.scrollIntoView({ behavior: "smooth", block: "center" });
  document.getElementById("job-title").focus();
}

function closeForm() {
  form.classList.remove("open");
}

document.querySelectorAll(".nav button[data-view]").forEach(function (b) {
  b.addEventListener("click", function () {
    setView(b.dataset.view);
  });
});
document.getElementById("nav-add").addEventListener("click", openForm);
document.getElementById("new-btn").addEventListener("click", openForm);
document.getElementById("cancel-add").addEventListener("click", closeForm);
document.getElementById("logout-btn").addEventListener("click", logout);

// ---------- Jobs ----------
function followUpState(job) {
  if (!job.followUp) return null;
  if (job.status !== "applied" && job.status !== "interview") return null;
  const due = new Date(job.followUp + "T00:00:00");
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (due < today) return "overdue";
  if (due.getTime() === today.getTime()) return "today";
  return "upcoming";
}

async function loadJobs() {
  try {
    const res = await authFetch(API);
    allJobs = await res.json();
    applyFilter();
  } catch (err) {
    if (err.message === "Not logged in") return;
    stats.textContent = "Cannot connect to the server. Is it running?";
  }
}

function applyFilter() {
  const q = searchBox.value.trim().toLowerCase();
  const shown = allJobs.filter(function (j) {
    if (view === "due") {
      const s = followUpState(j);
      if (s !== "overdue" && s !== "today") return false;
    }
    return (
      (j.title || "").toLowerCase().includes(q) ||
      (j.company || "").toLowerCase().includes(q)
    );
  });

  const mode = sortBox.value;
  shown.sort(function (a, b) {
    if (mode === "company") {
      return (a.company || "").localeCompare(b.company || "");
    }
    if (mode === "oldest") return a._id.localeCompare(b._id);
    return b._id.localeCompare(a._id);
  });

  render(shown);
}

function makeCard(job) {
  const card = document.createElement("div");
  card.className = "card";
  card.dataset.id = job._id;
  card.innerHTML = `
    <h3></h3>
    <p></p>
    <span class="date"></span>
    <span class="followup"></span>
    <a class="link" target="_blank" rel="noopener">View job posting</a>
    <div class="notes"></div>
    <div class="actions">
      <button class="move">Move →</button>
      <button class="edit">Edit</button>
      <button class="delete">Delete</button>
    </div>
  `;
  card.querySelector("h3").textContent = job.title;
  card.querySelector("p").textContent = job.company;
  card.querySelector(".date").textContent = "Applied: " + job.date;

  const fuEl = card.querySelector(".followup");
  const state = followUpState(job);
  if (state) {
    const label = new Date(job.followUp + "T00:00:00").toLocaleDateString(
      "en-GB",
      { day: "numeric", month: "long" }
    );
    if (state === "overdue") {
      fuEl.textContent = "Follow-up overdue: " + label;
      fuEl.classList.add("overdue");
    } else if (state === "today") {
      fuEl.textContent = "Follow up today";
      fuEl.classList.add("today");
    } else {
      fuEl.textContent = "Follow up: " + label;
    }
  } else {
    fuEl.remove();
  }

  const linkEl = card.querySelector(".link");
  let url = (job.link || "").replace(/\s+/g, "");
  if (url && !/^https?:\/\//i.test(url)) {
    url = "https://" + url;
  }
  if (url) {
    linkEl.href = url;
  } else {
    linkEl.remove();
  }

  const notesEl = card.querySelector(".notes");
  if (job.notes) {
    notesEl.textContent = job.notes;
  } else {
    notesEl.remove();
  }

  card.querySelector(".move").addEventListener("click", async function () {
    const next = statuses[(statuses.indexOf(job.status) + 1) % statuses.length];
    await authFetch(API + "/" + job._id, {
      method: "PUT",
      body: JSON.stringify({ status: next }),
    });
    loadJobs();
  });

  card.querySelector(".edit").addEventListener("click", function () {
    card.innerHTML = `
      <input class="e-title" placeholder="Job title">
      <input class="e-company" placeholder="Company">
      <input class="e-link" placeholder="Job link">
      <label class="field">Follow up on
        <input type="date" class="e-followup">
      </label>
      <textarea class="e-notes" placeholder="Notes"></textarea>
      <div class="actions">
        <button class="save">Save</button>
        <button class="cancel">Cancel</button>
      </div>
    `;
    card.querySelector(".e-title").value = job.title || "";
    card.querySelector(".e-company").value = job.company || "";
    card.querySelector(".e-link").value = job.link || "";
    card.querySelector(".e-followup").value = job.followUp || "";
    card.querySelector(".e-notes").value = job.notes || "";

    card.querySelector(".save").addEventListener("click", async function () {
      const title = card.querySelector(".e-title").value.trim();
      const company = card.querySelector(".e-company").value.trim();
      if (!title || !company) {
        alert("Job title and company cannot be empty.");
        return;
      }
      await authFetch(API + "/" + job._id, {
        method: "PUT",
        body: JSON.stringify({
          title: title,
          company: company,
          link: card.querySelector(".e-link").value,
          followUp: card.querySelector(".e-followup").value,
          notes: card.querySelector(".e-notes").value,
        }),
      });
      loadJobs();
    });

    card.querySelector(".cancel").addEventListener("click", loadJobs);
  });

  card.querySelector(".delete").addEventListener("click", async function () {
    await authFetch(API + "/" + job._id, { method: "DELETE" });
    loadJobs();
  });

  return card;
}

function render(jobs) {
  statuses.forEach(function (status) {
    const col = document.querySelector('.column[data-status="' + status + '"]');
    const box = col.querySelector(".cards");
    const items = jobs.filter(function (j) {
      return j.status === status;
    });

    col.querySelector(".count").textContent = items.length;
    box.innerHTML = "";

    if (items.length === 0) {
      box.innerHTML = '<p class="empty">Nothing here yet</p>';
    }
    items.forEach(function (job) {
      box.appendChild(makeCard(job));
    });
  });

  function count(s) {
    return allJobs.filter(function (j) {
      return j.status === s;
    }).length;
  }

  const dueCount = allJobs.filter(function (j) {
    const s = followUpState(j);
    return s === "overdue" || s === "today";
  }).length;

  const badge = document.getElementById("due-badge");
  badge.textContent = dueCount;
  badge.style.display = dueCount > 0 ? "" : "none";

  stats.innerHTML = `
    <div class="stat"><strong>${allJobs.length}</strong><span>Total applications</span></div>
    <div class="stat interview"><strong>${count("interview")}</strong><span>Interviews</span></div>
    <div class="stat offer"><strong>${count("offer")}</strong><span>Offers</span></div>
    <div class="stat rejected"><strong>${count("rejected")}</strong><span>Rejected</span></div>
    <div class="stat due"><strong>${dueCount}</strong><span>Follow-ups due</span></div>
  `;
}

searchBox.addEventListener("input", applyFilter);
sortBox.addEventListener("change", applyFilter);

form.addEventListener("submit", async function (e) {
  e.preventDefault();

  const picked = document.getElementById("job-date").value;
  const dateObj = picked ? new Date(picked + "T00:00:00") : new Date();
  const date = dateObj.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
  });

  await authFetch(API, {
    method: "POST",
    body: JSON.stringify({
      title: document.getElementById("job-title").value,
      company: document.getElementById("company").value,
      date: date,
      link: document.getElementById("job-link").value,
      notes: document.getElementById("job-notes").value,
      followUp: document.getElementById("job-followup").value,
      status: "applied",
    }),
  });

  form.reset();
  closeForm();
  loadJobs();
});

// ---------- Start ----------
setAuthMode("login");
if (localStorage.getItem("jt_token")) {
  showApp();
} else {
  showAuth();
}