// ------------------- API BASE -------------------
const API_BASE = "http://localhost:4000/api"; // backend port 4000

// ------------------- Navigation -------------------
function show(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.add('hidden'));
  document.getElementById(id).classList.remove('hidden');
}

function nav(screen) {
  show(screen);
}

// ------------------- Auth Helpers -------------------
function saveAuth(user, token) {
  localStorage.setItem("vedask_userId", user._id);
  localStorage.setItem("vedask_token", token);
  localStorage.setItem("vedask_name", user.name);
}

function getAuthHeaders() {
  const token = localStorage.getItem("vedask_token");
  return token ? { "Authorization": "Bearer " + token } : {};
}

function logout() {
  localStorage.clear();
  show("splash");
}

// ------------------- Register -------------------
async function registerUser() {
  const name = document.getElementById("regName").value.trim();
  const email = document.getElementById("regEmail").value.trim();
  const password = document.getElementById("regPass").value.trim();

  try {
    const res = await fetch(API_BASE + "/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password })
    });
    const j = await res.json();
    if (j.user) {
      // after register, login
      await loginUser(email, password, true);
    } else {
      alert("Register failed: " + (j.error || "Unknown error"));
    }
  } catch (err) {
    console.error(err);
    alert("Server error on register");
  }
}

// ------------------- Login -------------------
async function loginUser(emailParam, passParam, fromRegister = false) {
  const email = fromRegister ? emailParam : document.getElementById("loginEmail").value.trim();
  const password = fromRegister ? passParam : document.getElementById("loginPass").value.trim();

  try {
    const res = await fetch(API_BASE + "/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password })
    });
    const j = await res.json();
    if (j.token) {
      saveAuth(j.user, j.token);
      document.getElementById("greet").innerText = "Hello, " + j.user.name;
      show("dashboard");
    } else {
      alert("Login failed: " + (j.error || "Unknown error"));
    }
  } catch (err) {
    console.error(err);
    alert("Server error on login");
  }
}

// ------------------- Profile Save -------------------
async function saveProfile() {
  const name = document.getElementById('name').value || 'Friend';
  const dob = document.getElementById('dob').value || '';
  const tob = document.getElementById('tob').value || '';
  const place = document.getElementById('place').value || '';

  try {
    await fetch(API_BASE + '/user/profile', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
      body: JSON.stringify({ name, dob, tob, place })
    });

    localStorage.setItem("vedask_name", name);
    document.getElementById('greet').innerText = 'Hello, ' + name;
    show('dashboard');
  } catch (err) {
    console.error(err);
    alert("Profile update failed");
  }
}

// ------------------- Kundli -------------------
async function getKundli() {
  show('kundli');
  try {
    const res = await fetch(API_BASE + '/kundli/generate', {
      headers: getAuthHeaders()
    });
    const j = await res.json();

    if (j.kundli) {
      document.getElementById('kundliContent').innerHTML =
        `<div class="kundli-text">${j.kundli.replace(/\n/g, "<br>")}</div>`;
    } else {
      document.getElementById('kundliContent').innerText = JSON.stringify(j, null, 2);
    }
  } catch (err) {
    console.error(err);
    document.getElementById('kundliContent').innerText = 'Failed to fetch kundli (backend offline?)';
  }
}

// ------------------- Daily Horoscope -------------------
async function getDaily() {
  show('horoscope');
  try {
    const res = await fetch(API_BASE + '/kundli/daily', {
      headers: getAuthHeaders()
    });
    const j = await res.json();

    if (j.horoscope) {
      document.getElementById('horoContent').innerHTML =
        `<div class="horoscope-text">${j.horoscope.replace(/\n/g, "<br>")}</div>`;
    } else {
      document.getElementById('horoContent').innerText = JSON.stringify(j, null, 2);
    }
  } catch (err) {
    console.error(err);
    document.getElementById('horoContent').innerText = 'Failed to fetch horoscope (backend offline?)';
  }
}

// ------------------- Chat -------------------
async function sendChat() {
  const input = document.getElementById('chatInput');
  const v = input.value.trim();
  if (!v) return;

  const win = document.getElementById('chatWindow');
  const udiv = document.createElement('div');
  udiv.className = 'msg user';
  udiv.innerText = v;
  win.appendChild(udiv);

  input.value = '';
  win.scrollTop = win.scrollHeight;

  try {
    const res = await fetch(API_BASE + '/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
      body: JSON.stringify({ message: v })
    });
    const j = await res.json();

    const bot = document.createElement('div');
    bot.className = 'msg bot';
    bot.innerText = j.reply || '(no reply)';
    win.appendChild(bot);
    win.scrollTop = win.scrollHeight;
  } catch (err) {
    console.error(err);
    const bot = document.createElement('div');
    bot.className = 'msg bot';
    bot.innerText = '(demo) VedAsk: Please check server.';
    win.appendChild(bot);
    win.scrollTop = win.scrollHeight;
  }
}

// ------------------- Init -------------------
show('splash');
