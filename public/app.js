const registerTab = document.querySelector("#registerTab");
const loginTab = document.querySelector("#loginTab");
const form = document.querySelector("#authForm");
const notice = document.querySelector("#notice");
const submitButton = document.querySelector("#submitButton");
const password = document.querySelector("#password");
const passwordHint = document.querySelector("#passwordHint");
const loggedInView = document.querySelector("#loggedInView");
const authView = document.querySelector("#authView");
let mode = "register";

function showNotice(message, type = "") {
  notice.textContent = message;
  notice.className = `notice ${type}`;
}
function setMode(nextMode) {
  mode = nextMode;
  const registering = mode === "register";
  registerTab.classList.toggle("active", registering);
  loginTab.classList.toggle("active", !registering);
  registerTab.setAttribute("aria-selected", String(registering));
  loginTab.setAttribute("aria-selected", String(!registering));
  document.querySelector("#formEyebrow").textContent = registering ? "NEU HIER?" : "WILLKOMMEN ZURÜCK";
  document.querySelector("#formTitle").textContent = registering ? "Erstelle deinen Account" : "Melde dich an";
  document.querySelector("#formDescription").textContent = registering
    ? "Wähle einen Benutzernamen und ein sicheres Passwort."
    : "Gib deine Zugangsdaten für diese Website ein.";
  submitButton.innerHTML = registering ? 'CREATE ACCOUNT <span>→</span>' : 'LOG IN <span>→</span>';
  passwordHint.textContent = registering
    ? "Verwende ein Passwort, das du nicht auf anderen Seiten nutzt."
    : "Dein Passwort für diese Website.";
  password.autocomplete = registering ? "new-password" : "current-password";
  password.minLength = registering ? 10 : 1;
  showNotice("");
}
registerTab.addEventListener("click", () => setMode("register"));
loginTab.addEventListener("click", () => setMode("login"));

async function request(url, body) {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "same-origin",
    body: JSON.stringify(body)
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Etwas ist schiefgelaufen.");
  return data;
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const username = document.querySelector("#username").value.trim();
  const pass = password.value;
  submitButton.disabled = true;
  showNotice(mode === "register" ? "Account wird erstellt …" : "Anmeldung läuft …");
  try {
    const data = await request(mode === "register" ? "/api/register" : "/api/login", {
      username, password: pass
    });
    form.reset();
    showLoggedIn(data.username);
  } catch (error) {
    showNotice(error.message, "error");
  } finally {
    submitButton.disabled = false;
  }
});

function showLoggedIn(username) {
  authView.hidden = true;
  loggedInView.hidden = false;
  document.querySelector("#currentUsername").textContent = username;
}
function showLoggedOut() {
  loggedInView.hidden = true;
  authView.hidden = false;
  setMode("login");
}

document.querySelector("#logoutButton").addEventListener("click", async () => {
  try {
    await fetch("/api/logout", { method: "POST", credentials: "same-origin" });
    showLoggedOut();
  } catch {
    showNotice("Abmeldung fehlgeschlagen.", "error");
  }
});

(async function checkSession() {
  try {
    const response = await fetch("/api/me", { credentials: "same-origin" });
    const data = await response.json();
    if (data.loggedIn) showLoggedIn(data.username);
  } catch {
    showNotice("Verbindung zum Server nicht möglich.", "error");
  }
})();