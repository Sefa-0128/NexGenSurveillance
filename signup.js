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

async function signup() {
  const usernameInput = document.getElementById("username");
  const emailInput = document.getElementById("email");
  const passwordInput = document.getElementById("password");

  const username = usernameInput.value.trim();
  const email = emailInput.value.trim().toLowerCase();
  const password = passwordInput.value.trim();

  if (!username || !email || !password) {
    alert("Please fill in all fields.");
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
      alert(data.error || "Signup failed");
      return;
    }

    alert("Signup successful");
    window.location.href = "login.html";
  } catch (error) {
    console.error("Signup request failed:", error);
    alert("Cannot reach signup server.");
  }
}
