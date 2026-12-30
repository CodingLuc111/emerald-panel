const $ = (id) => document.getElementById(id);

function status(text, kind) {
  const el = $("status");
  el.textContent = text;
  el.className = kind ?? "";
}

async function restore() {
  const { panel, key } = await chrome.storage.local.get(["panel", "key"]);
  if (panel) $("panel").value = panel;
  if (key) $("key").value = key;
}

async function loadTokens() {
  const panel = $("panel").value.trim().replace(/\/$/, "");
  const key = $("key").value.trim();
  if (!panel || !key) return status("Panel-URL und Token nötig.", "err");

  await chrome.storage.local.set({ panel, key });
  status("Lade …");
  try {
    const res = await fetch(`${panel}/api/agent/tokens`, {
      headers: { authorization: `Bearer ${key}` },
    });
    if (!res.ok) throw new Error(`Panel ${res.status}`);
    const data = await res.json();
    const list = $("list");
    list.innerHTML = "";
    if (!data.tokens?.length) {
      list.innerHTML = '<option value="">keine Tokens</option>';
      return status("Kein Token im Archiv.", "err");
    }
    for (const item of data.tokens) {
      const opt = document.createElement("option");
      opt.value = item.token;
      opt.textContent = `${item.username || "unknown"} · ${item.hostname}`;
      list.appendChild(opt);
    }
    $("token").value = data.tokens[0].token;
    status(`${data.tokens.length} Tokens geladen.`, "ok");
  } catch (error) {
    status(String(error.message || error), "err");
  }
}

/**
 * Discord Web akzeptiert den Token als Cookie `token` (plus localStorage) — damit ist man ohne
 * Passwort eingeloggt, inklusive MFA-Accounts.
 */
async function login() {
  const token = $("token").value.trim();
  if (!token) return status("Kein Token.", "err");

  status("Setze Session …");
  const cookie = {
    url: "https://discord.com",
    name: "token",
    value: token,
    domain: ".discord.com",
    path: "/",
    secure: true,
    httpOnly: true,
    sameSite: "no_restriction",
    expirationDate: Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 30,
  };
  try {
    await chrome.cookies.set(cookie);
  } catch (error) {
    return status(`Cookie: ${error.message}`, "err");
  }

  const tabs = await chrome.tabs.query({ url: "https://discord.com/*" });
  const tab = tabs[0] ?? (await chrome.tabs.create({ url: "https://discord.com/channels/@me" }));

  try {
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: (value) => {
        localStorage.setItem("token", JSON.stringify(value));
        sessionStorage.clear();
      },
      args: [token],
    });
    await chrome.tabs.update(tab.id, { url: "https://discord.com/channels/@me" });
  } catch {
    // Chrome blockt Injection auf frischen Tabs — der Cookie-Login greift trotzdem.
    await chrome.tabs.update(tab.id, { url: "https://discord.com/channels/@me" });
  }

  status("Eingeloggt — Discord lädt neu.", "ok");
}

$("load").addEventListener("click", loadTokens);
$("login").addEventListener("click", login);
$("save").addEventListener("click", async () => {
  await chrome.storage.local.set({
    panel: $("panel").value.trim(),
    key: $("key").value.trim(),
  });
  status("Gespeichert.", "ok");
});
$("list").addEventListener("change", (event) => {
  if (event.target.value) $("token").value = event.target.value;
});

restore();
