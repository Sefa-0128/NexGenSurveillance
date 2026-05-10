function normalizeBaseUrl(url) {
  return String(url || "").trim().replace(/\/+$/, "");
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

function setLogoutLinksVisible(isVisible) {
  document.querySelectorAll('a[onclick="logout()"]').forEach((link) => {
    link.style.display = isVisible ? "" : "none";
  });
}

function renderUser(profile) {
  const userElement = document.getElementById("user");
  if (!userElement) return;

  const username = String(profile?.username || "").trim();

  userElement.textContent = "";

  if (!username) return;

  const chip = document.createElement("span");
  chip.className = "profile-chip";

  const name = document.createElement("span");
  name.className = "profile-chip-name";
  name.textContent = `Welcome, ${username}`;
  chip.appendChild(name);

  userElement.appendChild(chip);
}

async function requestProfile() {
  const token = localStorage.getItem("token");
  if (!token) return null;

  const candidates = getApiCandidates();
  const pathCandidates = ["/api/profile", "/profile"];

  for (const base of candidates) {
    for (const currentPath of pathCandidates) {
      const url = `${base}${currentPath}`;

      try {
        const res = await fetch(url, {
          headers: {
            "Accept": "application/json",
            "Authorization": token
          }
        });
        const isJson = (res.headers.get("content-type") || "").toLowerCase().includes("application/json");

        if (!isJson) {
          continue;
        }

        const data = await res.json();

        if (base) {
          localStorage.setItem("api_base_url", normalizeBaseUrl(base));
        }

        if (res.ok && !data.error) {
          return data;
        }
      } catch (error) {
        console.error("Profile request failed:", error);
      }
    }
  }

  return null;
}

async function hydrateUserProfile() {
  const token = localStorage.getItem("token");
  setLogoutLinksVisible(Boolean(token));

  if (!token) {
    renderUser(null);
    return;
  }

  renderUser({
    username: localStorage.getItem("username")
  });

  const profile = await requestProfile();
  if (!profile) return;

  localStorage.setItem("username", profile.username || "");
  renderUser(profile);
}

function logout() {
  localStorage.removeItem("token");
  localStorage.removeItem("username");
  window.location.href = "login.html";
}

window.logout = logout;

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", hydrateUserProfile);
} else {
  hydrateUserProfile();
}
