import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";
import {
  getDatabase,
  ref,
  push,
  onValue,
  set,
  update
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-database.js";

const firebaseConfig = {
  apiKey: "AIzaSyC3F61hBM39Z15QItfsMxCWFjIkTMKEtMI",
  authDomain: "new-year-web-app.firebaseapp.com",
  databaseURL: "https://new-year-web-app-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "new-year-web-app",
  storageBucket: "new-year-web-app.firebasestorage.app",
  messagingSenderId: "575337470720",
  appId: "1:575337470720:web:738bbe1d388e9a60f631e5"
};

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

const notesRef = ref(db, "capsule/notes");
const unlockedRef = ref(db, "capsule/unlocked");
const burstRef = ref(db, "capsule/lastBurst");
const ballotsRef = ref(db, "capsule/ballots");

const CREW = ["Jasmin", "Stephene", "Kathleen", "Mike"];
const categoryLabels = {
  mvp: "MVP of the Year",
  fail: "Funniest Fail",
  midnight: "Most Likely to Sleep Through Midnight",
  main_char: "Main Character Energy"
};

let state = { unlocked: false, notes: [] };

const notesEl = document.getElementById("notes");
const countdownEl = document.getElementById("countdown");
const resultsEl = document.getElementById("results");
const statusEl = document.getElementById("voterStatus");
const target = new Date(new Date().getFullYear() + 1, 0, 1, 0, 0, 0);

// --- Capsule Notes ---
function renderNotes() {
  notesEl.innerHTML = "";
  if (!state.notes.length) {
    notesEl.innerHTML = '<li class="muted">No sealed notes yet.</li>';
    return;
  }
  for (const item of state.notes) {
    const li = document.createElement("li");
    li.textContent = state.unlocked
      ? `${item.name}: "${item.note}"`
      : `${item.name}: [Sealed until midnight]`;
    notesEl.appendChild(li);
  }
}

onValue(notesRef, (snapshot) => {
  const data = snapshot.val();
  state.notes = data ? Object.values(data) : [];
  renderNotes();
});

onValue(unlockedRef, (snapshot) => {
  state.unlocked = Boolean(snapshot.val());
  renderNotes();
});

function tick() {
  const diff = target - new Date();
  if (diff <= 0) {
    countdownEl.textContent = "Happy New Year — capsules are open!";
    if (!state.unlocked) set(unlockedRef, true);
    return;
  }
  const h = Math.floor(diff / 36e5);
  const m = Math.floor((diff % 36e5) / 6e4);
  const s = Math.floor((diff % 6e4) / 1000);
  countdownEl.textContent = `Time until midnight: ${h}h ${m}m ${s}s`;
}

document.getElementById("add").onclick = () => {
  const name = document.getElementById("name").value.trim() || "Anon";
  const note = document.getElementById("note").value.trim();
  if (!note) return;
  push(notesRef, { name, note }).catch((err) => console.error("Note save failed:", err));
  document.getElementById("note").value = "";
};

document.getElementById("toggleLock").onclick = () => {
  set(unlockedRef, !state.unlocked).catch((err) => console.error("Lock toggle failed:", err));
};

// --- 2026 Awards Voting ---
document.getElementById("vote").onclick = () => {
  const voter = document.getElementById("voter").value;
  const category = document.getElementById("category").value;
  const nominee = document.getElementById("nominee").value;
  if (!voter) {
    alert("Pick your name in 'Who are you?' first!");
    return;
  }
  update(ref(db, `capsule/ballots/${voter}`), { [category]: nominee })
    .catch((err) => console.error("Vote save failed:", err));
};

onValue(ballotsRef, (snapshot) => {
  const ballots = snapshot.val() || {};
  const votersCount = Object.keys(ballots).length;
  statusEl.textContent = `${votersCount} / ${CREW.length} submitted`;

  resultsEl.innerHTML = "";
  if (!votersCount) {
    resultsEl.innerHTML = '<p class="muted">No ballots in yet.</p>';
    return;
  }

  for (const [catKey, label] of Object.entries(categoryLabels)) {
    const counts = Object.fromEntries(CREW.map((name) => [name, 0]));
    for (const picks of Object.values(ballots)) {
      const pick = picks?.[catKey];
      if (pick && pick in counts) counts[pick] += 1;
    }

    const box = document.createElement("div");
    box.className = "cat-box";
    box.innerHTML = `<h3>${label}</h3>`;

    const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]);
    for (const [name, total] of sorted) {
      const row = document.createElement("div");
      row.className = "tally-row";
      row.innerHTML = `<span>${name}</span><strong>${total}</strong>`;
      box.appendChild(row);
    }
    resultsEl.appendChild(box);
  }
});

// --- Minimal Fireworks ---
const canvas = document.getElementById("fx");
const ctx = canvas.getContext("2d");
let particles = [];

const resize = () => {
  canvas.width = innerWidth;
  canvas.height = innerHeight;
};
addEventListener("resize", resize);
resize();

function spawnBurst(
  x = Math.random() * canvas.width,
  y = Math.random() * canvas.height * 0.6
) {
  const hue = Math.random() * 360;
  for (let i = 0; i < 45; i++) {
    const angle = (Math.PI * 2 * i) / 45;
    const speed = 1.5 + Math.random() * 4;
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 60,
      hue
    });
  }
}

document.getElementById("burst").onclick = () => {
  spawnBurst();
  spawnBurst();
  set(burstRef, Date.now()).catch((err) => console.error("Burst sync failed:", err));
};

let burstInitialized = false;
onValue(burstRef, (snapshot) => {
  if (!burstInitialized) {
    burstInitialized = true;
    return;
  }
  if (snapshot.val()) {
    spawnBurst();
    spawnBurst();
  }
});

(function loop() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  particles = particles.filter((p) => p.life > 0);
  for (const p of particles) {
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.05;
    p.life--;
    ctx.fillStyle = `hsla(${p.hue}, 95%, 65%, ${p.life / 60})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  requestAnimationFrame(loop);
})();

renderNotes();
tick();
setInterval(tick, 1000);