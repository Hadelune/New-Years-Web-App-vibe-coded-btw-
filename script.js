import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";
import {
  getDatabase,
  ref,
  push,
  onValue,
  set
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
const promptRef = ref(db, "capsule/currentPrompt");

const prompts = [
  "Give a 10-second roast (with love) to the person on your left.",
  "Name one song that defined this year for the group.",
  "Predict one bold thing your gf will do before June.",
  "Toast to the funniest fail everyone witnessed this year.",
  "Pick someone to take the first photo of the new year."
];

let state = { unlocked: false, notes: [] };

const notesEl = document.getElementById("notes");
const countdownEl = document.getElementById("countdown");
const promptEl = document.getElementById("prompt");
const target = new Date(new Date().getFullYear() + 1, 0, 1, 0, 0, 0);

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

onValue(promptRef, (snapshot) => {
  const text = snapshot.val();
  if (text) promptEl.textContent = text;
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
  push(notesRef, { name, note });
  document.getElementById("note").value = "";
};

document.getElementById("toggleLock").onclick = () => {
  set(unlockedRef, !state.unlocked);
};

document.getElementById("spin").onclick = () => {
  const pick = prompts[Math.floor(Math.random() * prompts.length)];
  set(promptRef, pick);
};

// Minimal fireworks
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
};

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