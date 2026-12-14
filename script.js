"use strict";

// ===============================
// إعدادات المفاجأة
// ===============================

const SECRET_PASS = "25/1/2005";
const BIRTHDAY_MONTH = 0;
const BIRTHDAY_DAY = 25;

// ===============================
// عناصر الصفحة
// ===============================

const gateScreen = document.getElementById("gate-screen");
const cakeScreen = document.getElementById("cake-screen");
const countdownScreen = document.getElementById("countdown-screen");

const passInput = document.getElementById("password-input");
const unlockBtn = document.getElementById("unlock-btn");
const hintBtn = document.getElementById("hint-btn");
const errorMsg = document.getElementById("error-msg");

const cakeWrapper = document.getElementById("cake-wrapper");
const flyingArrow = document.getElementById("flying-arrow");
const flashRing = document.getElementById("flash-ring");
const haloRing = document.getElementById("halo-ring");

const replayBtn = document.getElementById("replay-btn");
const muteBtn = document.getElementById("mute-btn");

const daysEl = document.getElementById("days");
const hoursEl = document.getElementById("hours");
const minutesEl = document.getElementById("minutes");
const secondsEl = document.getElementById("seconds");

// ===============================
// المتغيرات
// ===============================

let audioCtx = null;
let isMuted = false;
let melodyTimers = [];
let transitionTimer = null;
let countdownTimer = null;
let animationStarted = false;

// ===============================
// الصوت
// ===============================

function getAudioContext() {
  if (!audioCtx) {
    const AudioClass =
      window.AudioContext || window.webkitAudioContext;

    if (!AudioClass) return null;

    audioCtx = new AudioClass();
  }

  if (audioCtx.state === "suspended") {
    audioCtx.resume();
  }

  return audioCtx;
}

function playExplosionSound() {
  if (isMuted) return;

  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const bufferSize = Math.floor(ctx.sampleRate * 0.7);

  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);

  for (let i = 0; i < bufferSize; i++) {
    data[i] =
      (Math.random() * 2 - 1) *
      Math.pow(1 - i / bufferSize, 1.75);
  }

  const noise = ctx.createBufferSource();
  noise.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(1100, now);
  filter.frequency.exponentialRampToValueAtTime(85, now + 0.65);

  const noiseGain = ctx.createGain();
  noiseGain.gain.setValueAtTime(0.7, now);
  noiseGain.gain.exponentialRampToValueAtTime(0.01, now + 0.7);

  noise.connect(filter);
  filter.connect(noiseGain);
  noiseGain.connect(ctx.destination);

  noise.start(now);

  const osc = ctx.createOscillator();
  const oscGain = ctx.createGain();

  osc.type = "sine";
  osc.frequency.setValueAtTime(150, now);
  osc.frequency.exponentialRampToValueAtTime(32, now + 0.5);

  oscGain.gain.setValueAtTime(0.75, now);
  oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.52);

  osc.connect(oscGain);
  oscGain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + 0.54);
}

function stopMelody() {
  melodyTimers.forEach(clearTimeout);
  melodyTimers = [];
}

function playBirthdayMelody() {
  stopMelody();

  if (isMuted) return;

  const ctx = getAudioContext();
  if (!ctx) return;

  const notes = [
    { f: 261.63, d: 0.28 },
    { f: 261.63, d: 0.28 },
    { f: 293.66, d: 0.52 },
    { f: 261.63, d: 0.52 },
    { f: 349.23, d: 0.52 },
    { f: 329.63, d: 0.85 },

    { f: 261.63, d: 0.28 },
    { f: 261.63, d: 0.28 },
    { f: 293.66, d: 0.52 },
    { f: 261.63, d: 0.52 },
    { f: 392, d: 0.52 },
    { f: 349.23, d: 0.85 },

    { f: 261.63, d: 0.28 },
    { f: 261.63, d: 0.28 },
    { f: 523.25, d: 0.52 },
    { f: 440, d: 0.52 },
    { f: 349.23, d: 0.52 },
    { f: 329.63, d: 0.52 },
    { f: 293.66, d: 0.85 },

    { f: 466.16, d: 0.28 },
    { f: 466.16, d: 0.28 },
    { f: 440, d: 0.52 },
    { f: 349.23, d: 0.52 },
    { f: 392, d: 0.52 },
    { f: 349.23, d: 1 }
  ];

  let offset = 0;

  notes.forEach((note) => {
    const timer = setTimeout(() => {
      if (isMuted) return;

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = "triangle";
      osc.frequency.setValueAtTime(note.f, now);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.19, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(
        0.001,
        now + note.d
      );

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + note.d + 0.02);
    }, offset);

    melodyTimers.push(timer);
    offset += note.d * 1000;
  });
}

// ===============================
// الجزيئات والنجوم
// ===============================

const canvas = document.getElementById("particles-canvas");
const pCtx = canvas ? canvas.getContext("2d") : null;

let particles = [];

const shapes = ["★", "✦", "♥", "◆", "●"];

const colors = [
  "#ffd166",
  "#ff5d8f",
  "#4cc9f0",
  "#c77dff",
  "#fff3b0"
];

function resizeCanvas() {
  if (!canvas) return;

  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}

window.addEventListener("resize", resizeCanvas);
resizeCanvas();

function spawnFallingParticles(count = 50, burstCenter = null) {
  if (!canvas) return;

  for (let i = 0; i < count; i++) {
    const isBurst = Boolean(burstCenter);
    const angle = Math.random() * Math.PI * 2;
    const speed = isBurst ? 2.5 + Math.random() * 6.5 : 0;

    particles.push({
      x: isBurst ? burstCenter.x : Math.random() * canvas.width,
      y: isBurst
        ? burstCenter.y
        : -20 - Math.random() * canvas.height * 0.5,

      vx: isBurst
        ? Math.cos(angle) * speed
        : (Math.random() - 0.5) * 1.4,

      vy: isBurst
        ? Math.sin(angle) * speed - 2
        : 1.4 + Math.random() * 2.5,

      size: 11 + Math.random() * 13,
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.09,
      shape: shapes[Math.floor(Math.random() * shapes.length)],
      color: colors[Math.floor(Math.random() * colors.length)]
    });
  }
}

function animateParticles() {
  if (!canvas || !pCtx) return;

  pCtx.clearRect(0, 0, canvas.width, canvas.height);

  if (
    countdownScreen &&
    !countdownScreen.classList.contains("hidden") &&
    particles.length < 75 &&
    Math.random() < 0.35
  ) {
    spawnFallingParticles(2);
  }

  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];

    p.x += p.vx;
    p.y += p.vy;
    p.rot += p.vRot;
    p.vy += 0.026;

    pCtx.save();
    pCtx.translate(p.x, p.y);
    pCtx.rotate(p.rot);
    pCtx.fillStyle = p.color;
    pCtx.font = `bold ${p.size}px Cairo, sans-serif`;
    pCtx.textAlign = "center";
    pCtx.textBaseline = "middle";
    pCtx.fillText(p.shape, 0, 0);
    pCtx.restore();

    if (
      p.y > canvas.height + 40 ||
      p.x < -50 ||
      p.x > canvas.width + 50
    ) {
      particles.splice(i, 1);
    }
  }

  requestAnimationFrame(animateParticles);
}

animateParticles();

// ===============================
// التنقل بين الصفحات
// ===============================

function showScreen(targetScreen) {
  gateScreen.classList.add("hidden");
  cakeScreen.classList.add("hidden");
  countdownScreen.classList.add("hidden");

  targetScreen.classList.remove("hidden");
}

// ===============================
// التورتة والانفجار
// ===============================

function runCakeThenCountdown() {
  if (transitionTimer) {
    clearTimeout(transitionTimer);
  }

  showScreen(cakeScreen);

  cakeWrapper.classList.remove("boom");
  flashRing.classList.remove("explode");
  flyingArrow.classList.remove("launch");
  flyingArrow.classList.add("ready");
  haloRing.classList.add("active");

  setTimeout(() => {
    flyingArrow.classList.remove("ready");
    flyingArrow.classList.add("launch");
  }, 200);

  setTimeout(() => {
    flashRing.classList.add("explode");
    cakeWrapper.classList.add("boom");

    playExplosionSound();

    const rect = cakeWrapper.getBoundingClientRect();

    spawnFallingParticles(90, {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2
    });
  }, 980);

  transitionTimer = setTimeout(() => {
    showScreen(countdownScreen);
    startCountdown();
    playBirthdayMelody();
  }, 1850);
}

// ===============================
// كلمة المرور
// ===============================

function normalizeInput(str) {
  return str
    .trim()
    .replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d))
    .replace(/\s+/g, "");
}

function checkPassword() {
  const value = normalizeInput(passInput.value);

  if (value === SECRET_PASS) {
    errorMsg.textContent = "";
    runCakeThenCountdown();
  } else {
    errorMsg.textContent =
      "الباسورد مش مظبوط.. جربي تاني ✨";

    passInput.classList.remove("shake");
    void passInput.offsetWidth;
    passInput.classList.add("shake");
  }
}

unlockBtn.addEventListener("click", checkPassword);

passInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") checkPassword();
});

hintBtn.addEventListener("click", () => {
  errorMsg.textContent =
    "تلميح: حاجة مميزة تخص يوم ميلادها ومكتوبة بشرطة مائلة (/)";
});

// ===============================
// الأزرار
// ===============================

replayBtn.addEventListener("click", () => {
  runCakeThenCountdown();
});

muteBtn.addEventListener("click", () => {
  isMuted = !isMuted;

  muteBtn.textContent = isMuted
    ? "🔇 الصوت مكتوم"
    : "🔊 كتم / تشغيل الصوت";

  if (isMuted) {
    stopMelody();
  } else if (!countdownScreen.classList.contains("hidden")) {
    playBirthdayMelody();
  }
});

// ===============================
// العداد التنازلي
// ===============================

function getNextBirthdayTarget(now) {
  let year = now.getFullYear();

  let target = new Date(
    year,
    BIRTHDAY_MONTH,
    BIRTHDAY_DAY,
    0, 0, 0, 0
  );

  if (now.getTime() >= target.getTime()) {
    target = new Date(
      year + 1,
      BIRTHDAY_MONTH,
      BIRTHDAY_DAY,
      0, 0, 0, 0
    );
  }

  return target;
}

function renderCountdown() {
  if (!daysEl || !hoursEl || !minutesEl || !secondsEl) {
    console.error("خطأ: أحد عناصر العداد غير موجود في HTML");
    return;
  }

  const now = new Date();
  const target = getNextBirthdayTarget(now);

  const difference = Math.max(
    0,
    target.getTime() - now.getTime()
  );

  const totalSeconds = Math.floor(difference / 1000);

  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  daysEl.textContent = days.toString().padStart(2, "0");
  hoursEl.textContent = hours.toString().padStart(2, "0");
  minutesEl.textContent = minutes.toString().padStart(2, "0");
  secondsEl.textContent = seconds.toString().padStart(2, "0");
}

function startCountdown() {
  if (countdownTimer) {
    clearInterval(countdownTimer);
  }

  renderCountdown();

  countdownTimer = setInterval(() => {
    renderCountdown();
  }, 1000);
}

// ===============================
// تشغيل أولي
// ===============================

renderCountdown();