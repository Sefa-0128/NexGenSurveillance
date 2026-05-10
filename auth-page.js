function normalizeBaseUrl(url) {
  return String(url || "").trim().replace(/\/+$/, "");
}

function setStatus(id, message, isError) {
  const el = document.getElementById(id);
  if (!el) return;
  el.textContent = message || "";
  el.style.color = isError ? "#b3261e" : "#1b5e20";
}

function clearStatuses() {
  setStatus("login-status", "", false);
  setStatus("signup-status", "", false);
  setStatus("forgot-status", "", false);
  setStatus("reset-status", "", false);
}

function getApiCandidates() {
  const candidates = [];
  const configured = normalizeBaseUrl(window.API_BASE_URL);
  const saved = normalizeBaseUrl(localStorage.getItem("api_base_url"));
  const host = window.location.hostname;
  const hasWebOrigin = window.location.protocol === "http:" || window.location.protocol === "https:";
  const isLocalRuntime = window.location.protocol === "file:" || host === "localhost" || host === "127.0.0.1";
  const localApiBase = host && hasWebOrigin ? `${window.location.protocol}//${host}:5001` : "";

  if (isLocalRuntime) {
    if (hasWebOrigin) candidates.push("");
    if (localApiBase) candidates.push(localApiBase);
    candidates.push("http://127.0.0.1:5001");
    candidates.push("http://localhost:5001");
    if (configured) candidates.push(configured);
    if (saved) candidates.push(saved);
    return [...new Set(candidates)];
  }

  if (hasWebOrigin) candidates.push("");
  if (hasWebOrigin) candidates.push(window.location.origin);
  if (configured) candidates.push(configured);
  if (saved) candidates.push(saved);
  candidates.push("https://nexgenservillancegh.tech");
  candidates.push("https://www.nexgenservillancegh.tech");
  candidates.push("http://127.0.0.1:5001");
  candidates.push("http://localhost:5001");
  if (localApiBase) candidates.push(localApiBase);

  return [...new Set(candidates)];
}

async function requestWithFallback(path, payload) {
  const candidates = getApiCandidates();
  const pathCandidates = [`/api${path}`, path];
  const errors = [];

  for (const base of candidates) {
    for (const currentPath of pathCandidates) {
      const url = `${base}${currentPath}`;

      try {
        const res = await fetch(url, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Accept": "application/json"
          },
          body: JSON.stringify(payload)
        });
        const isJson = (res.headers.get("content-type") || "").toLowerCase().includes("application/json");

        if (!isJson) {
          errors.push(`${url} -> ${res.status} non-JSON response`);
          continue;
        }

        if (base) {
          localStorage.setItem("api_base_url", normalizeBaseUrl(base));
        }

        return res;
      } catch (error) {
        errors.push(`${url} -> ${error.message}`);
      }
    }
  }

  throw new Error(errors.join(" | "));
}

function showPanel(panelId) {
  const panels = document.querySelectorAll(".auth-panel");
  const tabs = document.querySelectorAll(".auth-tab");

  panels.forEach((panel) => {
    panel.classList.toggle("is-active", panel.id === panelId);
  });

  tabs.forEach((tab) => {
    tab.classList.toggle("is-active", tab.dataset.target === panelId);
  });
}

function setupTabs() {
  document.querySelectorAll(".auth-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      clearStatuses();
      showPanel(tab.dataset.target);
    });
  });
}

async function handleLogin(event) {
  event.preventDefault();
  clearStatuses();

  const identifier = String(document.getElementById("login-username")?.value || "").trim();
  const password = String(document.getElementById("login-password")?.value || "").trim();

  if (!identifier || !password) {
    setStatus("login-status", "Please enter both your email or username and password.", true);
    return;
  }

  try {
    const res = await requestWithFallback("/login", { identifier, password });
    let data = {};

    try {
      data = await res.json();
    } catch {
      data = {};
    }

    if (!res.ok || !data.token) {
      setStatus("login-status", data.error || "Login failed", true);
      return;
    }

    localStorage.setItem("token", data.token);
    localStorage.setItem("username", data.username || "");
    setStatus("login-status", "Login successful. Redirecting...", false);
    window.location.href = "index.html";
  } catch {
    setStatus("login-status", "Cannot reach login server.", true);
  }
}

async function handleSignup(event) {
  event.preventDefault();
  clearStatuses();

  const username = String(document.getElementById("signup-username")?.value || "").trim();
  const email = String(document.getElementById("signup-email")?.value || "").trim().toLowerCase();
  const password = String(document.getElementById("signup-password")?.value || "").trim();

  if (!username || !email || !password) {
    setStatus("signup-status", "Please fill in all fields.", true);
    return;
  }

  try {
    const res = await requestWithFallback("/signup", { username, email, password });
    let data = {};

    try {
      data = await res.json();
    } catch {
      data = {};
    }

    if (!res.ok || data.error) {
      setStatus("signup-status", data.error || "Signup failed", true);
      return;
    }

    setStatus("signup-status", "Signup successful. You can login now.", false);
    showPanel("login-panel");
  } catch {
    setStatus("signup-status", "Cannot reach signup server.", true);
  }
}

async function handleForgot(event) {
  event.preventDefault();
  clearStatuses();

  const email = String(document.getElementById("forgot-email")?.value || "").trim().toLowerCase();

  if (!email) {
    setStatus("forgot-status", "Please enter your email.", true);
    return;
  }

  try {
    const res = await requestWithFallback("/forgot", { email });
    let data = {};

    try {
      data = await res.json();
    } catch {
      data = {};
    }

    if (!res.ok || data.error) {
      setStatus("forgot-status", data.error || "Request failed", true);
      return;
    }

    setStatus("forgot-status", data.message || "Reset link sent.", false);
  } catch {
    setStatus("forgot-status", "Cannot reach server.", true);
  }
}

async function handleReset(event) {
  event.preventDefault();
  clearStatuses();

  const token = String(document.getElementById("reset-token")?.value || "").trim();
  const password = String(document.getElementById("reset-password")?.value || "").trim();

  if (!token || !password) {
    setStatus("reset-status", "Token and new password are required.", true);
    return;
  }

  try {
    const res = await requestWithFallback("/reset", { token, password });
    let data = {};

    try {
      data = await res.json();
    } catch {
      data = {};
    }

    if (!res.ok || data.error) {
      setStatus("reset-status", data.error || "Reset failed", true);
      return;
    }

    setStatus("reset-status", "Password updated. Please login.", false);
    showPanel("login-panel");
  } catch {
    setStatus("reset-status", "Cannot reach reset server.", true);
  }
}

function setupForms() {
  const loginForm = document.getElementById("login-form");
  const signupForm = document.getElementById("signup-form");
  const forgotForm = document.getElementById("forgot-form");
  const resetForm = document.getElementById("reset-form");

  if (loginForm) loginForm.addEventListener("submit", handleLogin);
  if (signupForm) signupForm.addEventListener("submit", handleSignup);
  if (forgotForm) forgotForm.addEventListener("submit", handleForgot);
  if (resetForm) resetForm.addEventListener("submit", handleReset);
}

function setupResetPanel() {
  const params = new URLSearchParams(window.location.search);
  const token = String(params.get("token") || "").trim();
  const tokenInput = document.getElementById("reset-token");

  if (tokenInput) {
    tokenInput.value = token;
  }

  if (token) {
    showPanel("reset-panel");
  }
}

function initAuthPage() {
  setupTabs();
  setupForms();
  setupResetPanel();
}

document.addEventListener("DOMContentLoaded", initAuthPage);

