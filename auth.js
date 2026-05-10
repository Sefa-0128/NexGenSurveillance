(function () {
  const protectedPages = [];
  const currentPage = window.location.pathname.split("/").pop() || "index.html";

  if (!protectedPages.includes(currentPage)) {
    return;
  }

  const token = localStorage.getItem("token");
  if (!token) {
    window.location.href = "login.html";
  }
})();

function ensureHeaderAuthLinks() {
  const nav = document.querySelector("header nav");
  if (!nav || nav.querySelector(".auth-nav-group")) {
    return;
  }

  const authGroup = document.createElement("span");
  authGroup.className = "auth-nav-group";

  const signIn = document.createElement("a");
  signIn.className = "nav-auth-link nav-signin-link";
  signIn.href = "login.html";
  signIn.textContent = "Sign In";

  const signUp = document.createElement("a");
  signUp.className = "nav-auth-link nav-signup-link";
  signUp.href = "signup.html";
  signUp.textContent = "Sign Up";

  authGroup.appendChild(signIn);
  authGroup.appendChild(signUp);

  const userSlot = document.getElementById("user");
  if (userSlot && userSlot.parentElement === nav) {
    nav.insertBefore(authGroup, userSlot);
  } else {
    nav.appendChild(authGroup);
  }
}

function updateHeaderAuthVisibility() {
  const token = localStorage.getItem("token");
  document.querySelectorAll(".auth-nav-group").forEach((group) => {
    group.style.display = token ? "none" : "";
  });

  document.querySelectorAll('a[onclick="logout()"]').forEach((link) => {
    link.style.display = token ? "" : "none";
  });
}

function initializeHeaderAuth() {
  ensureHeaderAuthLinks();
  updateHeaderAuthVisibility();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initializeHeaderAuth);
} else {
  initializeHeaderAuth();
}

