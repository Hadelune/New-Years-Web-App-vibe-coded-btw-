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
const burstRef = ref(db, "capsule/lastBurst");
const ballotsRef = ref(db, "capsule/ballots");
const resRef = ref(db, "capsule/resolutions");

const CREW = ["Jasmin", "Stephene", "Kathleen", "Mike"];
const categoryLabels = {
  minmaxer: "The Most Professional Minmaxer",
  meme: "Most Meme'd On of the Year",
  racist: "Most Racist",
  adik: "Pinaka Adik sa Games"
};

let state = { unlocked: false, notes: [] };
let latestBallots = {};
let latestResolutions = null;

const notesEl = document.getElementById("notes");
const countdownEl = document.getElementById("countdown");
const countdownLabelEl = countdownEl?.querySelector(".countdown-label");
const countdownClockEl = document.getElementById("countdownClock");
const resultsEl = document.getElementById("results");
const statusEl = document.getElementById("voterStatus");
const voterSelect = document.getElementById("voter");
const ballotCardsEl = document.getElementById("ballotCards");
const voteBtn = document.getElementById("vote");
const target = new Date(new Date().getFullYear() + 1, 0, 1, 0, 0, 0);

function isPastMidnight() {
  return new Date() >= target;
}

function applyMidnightMode() {
  const locked = isPastMidnight();
  const justCrossedMidnight = locked && !wasPastMidnight;

  document.body.classList.toggle("is-results", locked);

  if (justCrossedMidnight) {
    playMidnightTransition();
  }

  if (locked) {
    triggerMidnightShower();
  }

  wasPastMidnight = locked;
}

// --- Soundtrack (Before / Countdown Carryover) ---
const COUNTDOWN_SECONDS = 58; // switch to Xenogenesis in the last 58s
const tracks = {
  before: Object.assign(new Audio("audio/Kampana Ng Simbahan.mp3"), { loop: true, preload: "auto" }),
  countdown: Object.assign(new Audio("audio/Xenogenesis.mp3"), { loop: false, preload: "auto" })
};

const muteBtn = document.getElementById("muteBtn");
const volumeSlider = document.getElementById("volumeSlider");
const trackStatusEl = document.getElementById("trackStatus");

let activePhase = null;
let audioUnlocked = false;
let isMuted = localStorage.getItem("ny_muted") === "true";
const savedVolume = parseFloat(localStorage.getItem("ny_volume") ?? "0.5");
let currentVolume = Number.isFinite(savedVolume)
  ? Math.min(1, Math.max(0, savedVolume))
  : 0.5;

if (volumeSlider) volumeSlider.value = String(currentVolume);

function applyAudioSettings() {
  for (const audio of Object.values(tracks)) {
    audio.volume = currentVolume;
    audio.muted = isMuted;
  }
  if (muteBtn) {
    muteBtn.textContent = isMuted || currentVolume === 0 ? "🔇 Unmute" : "🔊 Mute";
  }
}

function getPhase() {
  if (isPastMidnight()) return "countdown";
  const diffSec = (target - new Date()) / 1000;
  if (diffSec > 0 && diffSec <= COUNTDOWN_SECONDS) return "countdown";
  return "before";
}

function syncMusic() {
  const nextPhase = getPhase();
  const labels = {
    before: "Waiting for midnight",
    countdown: isPastMidnight() ? "Happy New Year! (Outro)" : "Final countdown!"
  };

  if (nextPhase !== activePhase) {
    const carryingOverCountdown = activePhase === "countdown" && nextPhase === "countdown";
    if (!carryingOverCountdown && activePhase && tracks[activePhase]) {
      tracks[activePhase].pause();
    }
    activePhase = nextPhase;

    if (audioUnlocked && !carryingOverCountdown) {
      const nextAudio = tracks[activePhase];
      nextAudio.currentTime = 0;
      nextAudio.play().catch((err) => console.warn("Audio play blocked:", err));
    }
  } else if (audioUnlocked && tracks[activePhase]?.paused && !isMuted && tracks[activePhase].loop) {
    tracks[activePhase].play().catch(() => {});
  }

  if (trackStatusEl) {
    trackStatusEl.textContent = audioUnlocked ? labels[activePhase] : "Tap anywhere for music";
  }
}

function unlockAudio() {
  if (audioUnlocked) return;
  audioUnlocked = true;
  applyAudioSettings();
  const phase = getPhase();
  activePhase = phase;
  const current = tracks[phase];
  if (current) {
    current.currentTime = 0;
    current.play().catch((err) => console.warn("Audio unlock failed:", err));
  }
  syncMusic();
}

document.addEventListener("pointerdown", unlockAudio, { once: true });

if (muteBtn) {
  muteBtn.onclick = () => {
    if (!audioUnlocked) {
      isMuted = false;
      localStorage.setItem("ny_muted", "false");
      unlockAudio();
      return;
    }
    isMuted = !isMuted;
    localStorage.setItem("ny_muted", String(isMuted));
    applyAudioSettings();
  };
}

if (volumeSlider) {
  volumeSlider.oninput = () => {
    currentVolume = parseFloat(volumeSlider.value);
    if (currentVolume > 0 && isMuted) {
      isMuted = false;
      localStorage.setItem("ny_muted", "false");
    }
    localStorage.setItem("ny_volume", String(currentVolume));
    applyAudioSettings();
  };
}

applyAudioSettings();

let wasPastMidnight = false;
let midnightTransitionTimer = null;

function createMidnightTransitionNodes() {
  if (!document.querySelector(".midnight-veil")) {
    const veil = document.createElement("div");
    veil.className = "midnight-veil";
    veil.setAttribute("aria-hidden", "true");
    document.body.appendChild(veil);
  }

  if (!document.querySelector(".midnight-banner")) {
    const banner = document.createElement("div");
    banner.className = "midnight-banner";
    banner.setAttribute("role", "status");
    banner.setAttribute("aria-live", "polite");
    banner.textContent = "✨ Happy New Year!!! ✨";
    document.body.appendChild(banner);
  }
}

function playMidnightTransition() {
  createMidnightTransitionNodes();

  document.body.classList.remove("midnight-transitioning");
  // Force reflow so re-triggering during Live Server tests still animates
  void document.body.offsetWidth;
  document.body.classList.add("midnight-transitioning");

  // Gentle layered ring bursts instead of a single harsh flash
  const cx = canvas.width * 0.5;
  const cy = canvas.height * 0.35;
  spawnBurst(cx - canvas.width * 0.18, cy, 70, 1.15);
  setTimeout(() => spawnBurst(cx + canvas.width * 0.18, cy, 70, 1.15), 220);
  setTimeout(() => spawnBurst(cx, cy * 0.78, 90, 1.3), 460);

  clearTimeout(midnightTransitionTimer);
  midnightTransitionTimer = setTimeout(() => {
    document.body.classList.remove("midnight-transitioning");
  }, 4200);
}

// --- Capsule Notes ---
function renderNotes() {
  const showNotes = state.unlocked || isPastMidnight();
  notesEl.innerHTML = "";
  if (!state.notes.length) {
    notesEl.innerHTML = '<li class="muted">No sealed notes yet.</li>';
    return;
  }
  for (const item of state.notes) {
    const li = document.createElement("li");
    li.textContent = showNotes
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
  const locked = isPastMidnight();
  applyMidnightMode();
  syncMusic();

  if (locked) {
    if (countdownLabelEl) countdownLabelEl.textContent = "Results are Out";
    if (countdownClockEl) countdownClockEl.textContent = "Happy New Year!!!";
    if (!state.unlocked) set(unlockedRef, true);
    renderNotes();
    renderResolutions();
    renderBallotForm();
    renderResults(latestBallots);
    return;
  }

  const diff = target - new Date();
  const h = Math.floor(diff / 36e5);
  const m = Math.floor((diff % 36e5) / 6e4);
  const s = Math.floor((diff % 6e4) / 1000);
  if (countdownLabelEl) countdownLabelEl.textContent = "Time Until Midnight";
  if (countdownClockEl) countdownClockEl.textContent = `${h}h ${m}m ${s}s`;
}

document.getElementById("add").onclick = () => {
  const name = document.getElementById("name").value.trim() || "Anon";
  const note = document.getElementById("note").value.trim();
  if (!note) return;
  push(notesRef, { name, note }).catch((err) => console.error("Note save failed:", err));
  document.getElementById("note").value = "";
};

// --- 2026 Awards Voting ---
const VOTE_FLAG_KEY = "ny_2026_has_voted";
let hasVotedLocally = localStorage.getItem(VOTE_FLAG_KEY) === "true";

function getSubmittedCrew(ballots) {
  return CREW.filter((name) => {
    const picks = ballots?.[name];
    return picks && typeof picks === "object" && Object.keys(picks).length > 0;
  });
}

function renderBallotForm() {
  const voter = voterSelect.value;
  const locked = isPastMidnight();
  ballotCardsEl.innerHTML = "";

  if (!voter) {
    voteBtn.disabled = true;
    ballotCardsEl.innerHTML = '<p class="muted">Select your name above to vote for the others.</p>';
    return;
  }

  voteBtn.disabled = locked;
  const existing = latestBallots[voter] || {};
  const others = CREW.filter((name) => name !== voter);

  for (const person of others) {
    const savedCat = Object.entries(existing).find(([, nominee]) => nominee === person)?.[0] || "";

    const field = document.createElement("label");
    field.className = "field";

    const title = document.createElement("span");
    title.textContent = `Award for ${person}`;

    const select = document.createElement("select");
    select.className = "award-pick";
    select.dataset.nominee = person;
    select.disabled = locked;

    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = "Choose an award...";
    select.appendChild(placeholder);

    for (const [catKey, label] of Object.entries(categoryLabels)) {
      const opt = document.createElement("option");
      opt.value = catKey;
      opt.textContent = label;
      if (catKey === savedCat) opt.selected = true;
      select.appendChild(opt);
    }

    field.appendChild(title);
    field.appendChild(select);
    ballotCardsEl.appendChild(field);
  }
}

function renderResults(ballots) {
  const submittedCrew = getSubmittedCrew(ballots);
  const votersCount = submittedCrew.length;
  const unlocked = isPastMidnight();
  statusEl.textContent = votersCount
    ? `${votersCount} / ${CREW.length} submitted (${submittedCrew.join(", ")})`
    : `0 / ${CREW.length} submitted`;
  resultsEl.innerHTML = "";

  if (!unlocked) {
    const selectedVoter = voterSelect.value;
    const hasSubmittedInDb = Boolean(selectedVoter && submittedCrew.includes(selectedVoter));

    resultsEl.innerHTML = hasSubmittedInDb
      ? '<p class="muted">Votes saved! Results unlock at midnight.</p>'
      : '<p class="muted">Cast your votes now — winners will be revealed at midnight.</p>';
    return;
  }

  if (!votersCount) {
    resultsEl.innerHTML = '<p class="muted">Midnight reached — no ballots were cast.</p>';
    return;
  }

  for (const [catKey, label] of Object.entries(categoryLabels)) {
    const counts = Object.fromEntries(CREW.map((name) => [name, 0]));
    for (const name of submittedCrew) {
      const picks = ballots[name];
      const pick = picks?.[catKey];
      if (pick && pick in counts) counts[pick] += 1;
    }

    const box = document.createElement("div");
    box.className = "cat-box";
    box.innerHTML = `<h3>${label}</h3>`;

    const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]);
    const topVotes = sorted[0]?.[1] || 0;
    const winners = topVotes > 0 ? sorted.filter(([, total]) => total === topVotes) : [];

    if (!winners.length) {
      box.innerHTML += '<p class="muted">No votes cast.</p>';
    } else {
      for (const [name, total] of winners) {
        const row = document.createElement("div");
        row.className = "tally-row";
        row.innerHTML = `<span>🏆 ${name}</span><strong>${total} ${total === 1 ? "vote" : "votes"}</strong>`;
        box.appendChild(row);
      }
    }
    resultsEl.appendChild(box);
  }
}

voteBtn.onclick = () => {
  const voter = voterSelect.value;
  if (!voter) {
    statusEl.textContent = "Pick your name first.";
    return;
  }

  const picks = {};
  const selects = ballotCardsEl.querySelectorAll(".award-pick");
  for (const sel of selects) {
    if (sel.value) {
      picks[sel.value] = sel.dataset.nominee;
    }
  }

  if (!Object.keys(picks).length) {
    statusEl.textContent = "Choose at least one award before saving.";
    return;
  }

  set(ref(db, `capsule/ballots/${voter}`), picks)
    .then(() => {
      hasVotedLocally = true;
      localStorage.setItem(VOTE_FLAG_KEY, "true");
      renderResults(latestBallots);
    })
    .catch((err) => {
      console.error("Vote save failed:", err);
      statusEl.textContent = "Couldn't save vote—check console.";
    });
};

onValue(ballotsRef, (snapshot) => {
  latestBallots = snapshot.val() || {};
  renderBallotForm();
  renderResults(latestBallots);
});

// --- Minimal Fireworks ---
const canvas = document.getElementById("fx");
const ctx = canvas.getContext("2d");
let particles = [];
let midnightShowerStarted = false;
let showerTimer = null;

const resize = () => {
  canvas.width = innerWidth;
  canvas.height = innerHeight;
};
addEventListener("resize", resize);
resize();

function spawnBurst(
  x = Math.random() * canvas.width,
  y = Math.random() * canvas.height * 0.6,
  count = 45,
  speedScale = 1
) {
  const hue = Math.random() * 360;
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count;
    const speed = (1.5 + Math.random() * 4) * speedScale;
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 60 + Math.floor(Math.random() * 25),
      maxLife: 85,
      hue
    });
  }
}

function triggerMidnightShower() {
  if (midnightShowerStarted) return;
  midnightShowerStarted = true;

  // Big opening volley (16 rapid bursts, no screen flash)
  for (let i = 0; i < 16; i++) {
    setTimeout(() => {
      spawnBurst(
        Math.random() * canvas.width,
        Math.random() * canvas.height * 0.6,
        85,
        1.35
      );
    }, i * 110);
  }

  // Heavy sustained shower for ~30 seconds, then steady bursts after
  let ticks = 0;
  showerTimer = setInterval(() => {
    if (!isPastMidnight()) {
      clearInterval(showerTimer);
      showerTimer = null;
      midnightShowerStarted = false;
      return;
    }

    ticks++;
    const burstsThisTick = ticks <= 50 ? 5 : 2;
    for (let b = 0; b < burstsThisTick; b++) {
      spawnBurst(
        Math.random() * canvas.width,
        Math.random() * canvas.height * 0.65,
        ticks <= 50 ? 75 : 55,
        1.25
      );
    }
  }, 550);
}

const burstBtn = document.getElementById("burst");
if (burstBtn) {
  burstBtn.onclick = () => {
    spawnBurst(undefined, undefined, 60, 1.2);
    spawnBurst(undefined, undefined, 60, 1.2);
    set(burstRef, Date.now()).catch((err) => console.error("Burst sync failed:", err));
  };
}

let burstInitialized = false;
onValue(burstRef, (snapshot) => {
  if (!burstInitialized) {
    burstInitialized = true;
    return;
  }
  if (snapshot.val()) {
    spawnBurst(undefined, undefined, 60, 1.2);
    spawnBurst(undefined, undefined, 60, 1.2);
  }
});

// --- 2027 Group Resolution ---
const resListEl = document.getElementById("resList");
const resPodiumEl = document.getElementById("resPodium");
const resInputEl = document.getElementById("resInput");
const addResBtn = document.getElementById("addRes");
const pitchCountEl = document.getElementById("pitchCount");
const bulkToggleBtn = document.getElementById("bulkPitchToggle");
const bulkAreaEl = document.getElementById("bulkPitchArea");
const resBulkInputEl = document.getElementById("resBulkInput");
const addBulkResBtn = document.getElementById("addBulkRes");

function renderResolutions() {
  const locked = isPastMidnight();
  const currentVoter = voterSelect.value;

  resInputEl.disabled = locked;
  addResBtn.disabled = locked;
  resBulkInputEl.disabled = locked;
  addBulkResBtn.disabled = locked;
  bulkToggleBtn.disabled = locked;
  if (locked) bulkAreaEl.hidden = true;

  const allItems = Object.values(latestResolutions || {});
  if (currentVoter) {
    const mine = allItems.filter((item) => item.author === currentVoter).length;
    pitchCountEl.textContent = `You've pitched ${mine} ${mine === 1 ? "idea" : "ideas"}.`;
  } else {
    pitchCountEl.textContent = `${allItems.length} total ${allItems.length === 1 ? "idea" : "ideas"} pitched.`;
  }

  resListEl.innerHTML = "";

  if (!latestResolutions) {
    resPodiumEl.hidden = true;
    resListEl.innerHTML = '<li class="muted">No resolution ideas yet. Pitch one!</li>';
    return;
  }

  const items = Object.entries(latestResolutions)
    .map(([id, item]) => {
      const voters = item.votes ? Object.keys(item.votes) : [];
      return { id, ...item, voters, count: voters.length };
    })
    .sort((a, b) => b.count - a.count);

  const medals = ["🥇", "🥈", "🥉"];

  if (locked) {
    const topThree = items.slice(0, 3).filter((item) => item.count > 0);
    resPodiumEl.hidden = false;
    resPodiumEl.innerHTML = "";

    if (!topThree.length) {
      resPodiumEl.innerHTML = '<p class="muted" style="grid-column: 1 / -1; text-align: center;">Midnight reached — no votes were cast.</p>';
    } else {
      topThree.forEach((item, idx) => {
        const place = idx + 1;
        const slot = document.createElement("div");
        slot.className = `podium-slot place-${place}`;
        slot.innerHTML = `
          <div class="podium-rank">${medals[idx]}</div>
          <div class="podium-text">${item.text}</div>
          <div class="podium-votes">${item.count}/${CREW.length} ${item.count === 1 ? "vote" : "votes"}</div>
        `;
        resPodiumEl.appendChild(slot);
      });
    }
  } else {
    resPodiumEl.hidden = true;
  }

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    const hasVoted = currentVoter && item.voters.includes(currentVoter);
    const isOnPodium = locked && i < 3 && item.count > 0;

    const li = document.createElement("li");
    li.className = `res-item${isOnPodium ? " winner" : ""}`;

    const info = document.createElement("div");
    info.className = "res-text";
    info.innerHTML = `
      <div>${isOnPodium ? `${medals[i]} ` : ""}${item.text}</div>
      <div class="res-meta">
        Pitched by ${item.author} · ${item.count}/${CREW.length} in${item.voters.length ? ` (${item.voters.join(", ")})` : ""}
      </div>
    `;

    const btn = document.createElement("button");
    btn.className = `vote-btn${hasVoted ? " voted" : ""}`;
    btn.disabled = locked;
    btn.textContent = locked ? (isOnPodium ? `#${i + 1}` : "Closed") : hasVoted ? "I'm in ✓" : "Vote";
    btn.onclick = () => {
      if (isPastMidnight()) return;
      const voter = voterSelect.value;
      if (!voter) {
        alert("Pick your name in 'Who are you?' first!");
        return;
      }
      set(ref(db, `capsule/resolutions/${item.id}/votes/${voter}`), hasVoted ? null : true);
    };

    li.appendChild(info);
    li.appendChild(btn);
    resListEl.appendChild(li);
  }
}

bulkToggleBtn.onclick = () => {
  bulkAreaEl.hidden = !bulkAreaEl.hidden;
  if (!bulkAreaEl.hidden) resBulkInputEl.focus();
};

function submitResolutions(rawIdeas) {
  if (isPastMidnight()) return;

  const voter = voterSelect.value;
  if (!voter) {
    alert("Pick your name in 'Who are you?' first so your pitches are credited.");
    return;
  }

  const existingTexts = new Set(
    Object.values(latestResolutions || {}).map((item) =>
      (item.text || "").trim().toLowerCase()
    )
  );

  const cleaned = [...new Set(rawIdeas.map((t) => t.trim()).filter(Boolean))].filter(
    (text) => !existingTexts.has(text.toLowerCase())
  );

  if (!cleaned.length) return;

  for (const text of cleaned) {
    push(resRef, {
      text,
      author: voter,
      createdAt: Date.now(),
      votes: { [voter]: true }
    });
  }
}

addResBtn.onclick = () => {
  submitResolutions([resInputEl.value]);
  resInputEl.value = "";
  resInputEl.focus();
};

addBulkResBtn.onclick = () => {
  const lines = resBulkInputEl.value.split(/\r?\n/);
  submitResolutions(lines);
  resBulkInputEl.value = "";
  bulkAreaEl.hidden = true;
};

onValue(resRef, (snapshot) => {
  latestResolutions = snapshot.val();
  renderResolutions();
});

voterSelect.addEventListener("change", () => {
  renderBallotForm();
  renderResolutions();
  renderResults(latestBallots);
});

(function loop() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  if (particles.length > 2800) {
    particles.splice(0, particles.length - 2800);
  }

  particles = particles.filter((p) => p.life > 0);
  for (const p of particles) {
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.05;
    p.life--;
    const alpha = Math.max(0, p.life / (p.maxLife || 60));
    ctx.fillStyle = `hsla(${p.hue}, 95%, 65%, ${alpha})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  requestAnimationFrame(loop);
})();

renderNotes();
renderBallotForm();
tick();
setInterval(tick, 1000);