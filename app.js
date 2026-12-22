/* =========================================================
   Café Flapoor
   ========================================================= */

// Lijst van namen voor "wie moet er aan de bak"
const names = [
  "Rosan",
  "Chris",
  "Super Tielos",
  "Hoppie",
  "De hopmeister",
  "Roosje poosje",
  "CHRISTOPHERRRRRR",
  "Lekker spekkie :P",
  "Robsie kinderke",
  "Robinho"
];

const quotes = [
  "Ik wil graag een pizza met een dikke bodium.",
  "Ollie is mijn circuskat.",
  "Mag ik jouw auto lenen?",
  "Roos, bel mij even... Ollie is kwijt.",
  "Bij ons op school hebben we lessen van verschillende niveauen",
  "Can i get one bottle of wine please?",
  "Nee Chris, ik hoef niet te kotsen...",
  "Dit is niet echt een quote, maar het feit dat je zoveel knoeit met het eten mag niet onbenoemd gelaten worden.",
  "M'n gezicht is bijna dezelfde kleur als m'n gezicht.",
  "Ik denk dat JA21 qua hypotheek onze voorkeur heeft."
];

// Correct wachtwoord
const CORRECT_PASSWORD = "flapoor1234";

// Begin van de relatie: 23 juli 2023, 23:10
const RELATIONSHIP_START = new Date(2023, 6, 23, 23, 10, 0);

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (sel) => document.querySelector(sel);
const rand = (min, max) => Math.random() * (max - min) + min;
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

/* ---------- Tijd van de dag ---------- */
function getDayPart(hour = new Date().getHours()) {
  if (hour >= 6 && hour < 12) return "morning";
  if (hour >= 12 && hour < 18) return "afternoon";
  if (hour >= 18) return "evening";
  return "night";
}

function getGreeting() {
  const part = getDayPart();
  if (part === "morning") return "Goedemorgen";
  if (part === "afternoon") return "Goedemiddag";
  return "Goedenavond";
}

function getQuoteOfTheDay() {
  const start = new Date(2023, 6, 23); // vaste referentiedatum
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  // Math.round vangt zomer/wintertijd op (een dag is dan 23 of 25 uur)
  const diffDays = Math.round((today - start) / 86400000);
  return quotes[((diffDays % quotes.length) + quotes.length) % quotes.length];
}

/* =========================================================
   Regen op canvas
   ========================================================= */
class Rain {
  constructor(canvas, { density = 1, glass = false, wind = 0.18 } = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.density = density;
    this.glass = glass;
    this.wind = wind;
    this.running = false;
    this.visible = true;
    this.last = 0;
    this.resize = this.resize.bind(this);
    this.frame = this.frame.bind(this);
    window.addEventListener("resize", this.resize);
    this.resize();

    if ("IntersectionObserver" in window) {
      new IntersectionObserver(([entry]) => {
        this.visible = entry.isIntersecting;
        if (this.visible && this.running) this.kick();
      }).observe(canvas);
    }
    document.addEventListener("visibilitychange", () => { if (!document.hidden && this.running) this.kick(); });
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    if (!w || !h) return;
    this.w = w; this.h = h;
    this.canvas.width = w * dpr;
    this.canvas.height = h * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const streakCount = Math.round((w * h) / 5000 * this.density);
    this.streaks = Array.from({ length: streakCount }, () => this.newStreak(true));

    if (this.glass) {
      const dropCount = Math.round((w * h) / 2600);
      this.drops = Array.from({ length: dropCount }, () => this.newDrop(true));
    }
    if (!this.running) this.draw(0);
  }

  newStreak(anywhere) {
    const z = Math.random(); // diepte
    return {
      x: rand(-this.w * 0.2, this.w),
      y: anywhere ? rand(-this.h, this.h) : rand(-120, -20),
      len: 8 + z * 22,
      speed: 380 + z * 520,
      alpha: 0.12 + z * 0.35,
      width: z > 0.8 ? 1.4 : 1
    };
  }

  newDrop(anywhere) {
    return {
      x: rand(0, this.w),
      y: anywhere ? rand(0, this.h) : rand(-20, this.h * 0.3),
      r: Math.random() < 0.85 ? rand(1, 2.6) : rand(3, 5.5),
      vy: 0,
      sliding: false,
      wobble: rand(0, Math.PI * 2)
    };
  }

  start() {
    this.running = true;
    if (reducedMotion) { this.draw(0); return; }
    this.kick();
  }

  stop() { this.running = false; }

  kick() {
    if (this.raf) return;
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.frame);
  }

  frame(now) {
    this.raf = null;
    if (!this.running || !this.visible || document.hidden) return;
    const dt = Math.min((now - this.last) / 1000, 0.05);
    this.last = now;
    this.draw(dt);
    this.raf = requestAnimationFrame(this.frame);
  }

  draw(dt) {
    const { ctx, w, h } = this;
    if (!w) return;
    ctx.clearRect(0, 0, w, h);

    // vallende regen
    ctx.lineCap = "round";
    for (const s of this.streaks) {
      s.y += s.speed * dt;
      s.x += s.speed * this.wind * dt;
      if (s.y - s.len > h || s.x > w + 20) Object.assign(s, this.newStreak(false));
      ctx.strokeStyle = `rgba(210,220,255,${s.alpha})`;
      ctx.lineWidth = s.width;
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(s.x - s.len * this.wind, s.y - s.len);
      ctx.stroke();
    }

    // druppels op het glas
    if (!this.glass) return;
    const trail = [];
    for (const d of this.drops) {
      if (!d.sliding && d.r > 2.8 && Math.random() < 0.0025) d.sliding = true;
      if (d.sliding) {
        d.vy = Math.min(d.vy + 140 * dt, 90 + d.r * 12);
        d.y += d.vy * dt;
        d.wobble += dt * 6;
        d.x += Math.sin(d.wobble) * 0.25;
        if (Math.random() < 0.25) trail.push({ x: d.x + rand(-1, 1), y: d.y - d.r * 2, r: rand(0.6, 1.3) });
        if (d.y - d.r > h) Object.assign(d, this.newDrop(false));
      } else if (Math.random() < 0.0008) {
        d.r = Math.min(d.r + 0.4, 5.5); // druppel groeit langzaam
      }
      this.paintDrop(d.x, d.y, d.r);
    }
    // kleine spoortjes achtergelaten door glijdende druppels
    if (trail.length && this.drops.length < (w * h) / 1600) {
      for (const t of trail) this.drops.push({ ...t, vy: 0, sliding: false, wobble: 0 });
    }
  }

  paintDrop(x, y, r) {
    const { ctx } = this;
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 1.15, 0, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(20,25,45,0.25)";
    ctx.fill();
    ctx.lineWidth = 0.8;
    ctx.strokeStyle = "rgba(255,240,220,0.35)";
    ctx.stroke();
    if (r > 1.6) {
      ctx.beginPath();
      ctx.arc(x - r * 0.3, y - r * 0.35, r * 0.3, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255,250,240,0.7)";
      ctx.fill();
    }
  }
}

/* =========================================================
   Geluid (alles live gegenereerd met Web Audio)
   ========================================================= */
const Sound = {
  ctx: null,
  master: null,
  rainOn: false,
  musicOn: false,

  get enabled() { return this.rainOn || this.musicOn; },

  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.9;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === "suspended") this.ctx.resume();
    return true;
  },

  noise(seconds = 4, type = "white") {
    const { ctx } = this;
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      if (type === "brown") {
        last = (last + 0.02 * white) / 1.02;
        data[i] = last * 3.5;
      } else if (type === "crackle") {
        data[i] = Math.random() < 0.0004 ? white * rand(0.4, 1) : white * 0.015;
      } else {
        data[i] = white;
      }
    }
    return buf;
  },

  loop(buffer) {
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    return src;
  },

  /* ---- Regen ---- */
  startRain() {
    if (!this.ensure()) return;
    const { ctx } = this;
    const out = ctx.createGain();
    out.gain.value = 0;
    out.connect(this.master);

    const rumble = this.loop(this.noise(5, "brown"));
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass"; lp.frequency.value = 700;
    const rumbleGain = ctx.createGain(); rumbleGain.gain.value = 0.55;
    rumble.connect(lp).connect(rumbleGain).connect(out);

    const patter = this.loop(this.noise(3, "white"));
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass"; bp.frequency.value = 2600; bp.Q.value = 0.6;
    const patterGain = ctx.createGain(); patterGain.gain.value = 0.07;
    patter.connect(bp).connect(patterGain).connect(out);

    // langzaam aanzwellen en afnemen, zoals echte regen
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07;
    const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.18;
    lfo.connect(lfoGain).connect(rumbleGain.gain);

    rumble.start(); patter.start(); lfo.start();
    out.gain.linearRampToValueAtTime(0.9, ctx.currentTime + 2.5);
    this.rain = { out, nodes: [rumble, patter, lfo] };
    this.rainOn = true;
  },

  stopRain() {
    if (!this.rain) return;
    const { out, nodes } = this.rain;
    const t = this.ctx.currentTime;
    out.gain.cancelScheduledValues(t);
    out.gain.setValueAtTime(out.gain.value, t);
    out.gain.linearRampToValueAtTime(0, t + 1.2);
    nodes.forEach((n) => n.stop(t + 1.3));
    this.rain = null;
    this.rainOn = false;
  },

  /* ---- Lo-fi muziek ---- */
  startMusic() {
    if (!this.ensure()) return;
    const { ctx } = this;
    const bus = ctx.createGain();
    bus.gain.value = 0;
    const tone = ctx.createBiquadFilter();
    tone.type = "lowpass"; tone.frequency.value = 2600;
    bus.connect(tone).connect(this.master);
    bus.gain.linearRampToValueAtTime(0.75, ctx.currentTime + 2);

    // "wow": een licht zwevende toonhoogte, zoals een oude cassette
    const wow = ctx.createOscillator(); wow.frequency.value = 0.4;
    const wowDepth = ctx.createGain(); wowDepth.gain.value = 7;
    wow.connect(wowDepth); wow.start();

    const crackle = this.loop(this.noise(6, "crackle"));
    const hp = ctx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 900;
    const crackleGain = ctx.createGain(); crackleGain.gain.value = 0.35;
    crackle.connect(hp).connect(crackleGain).connect(bus);
    crackle.start();

    this.music = {
      bus, wowDepth, nodes: [wow, crackle],
      step: 0, bar: 0,
      next: ctx.currentTime + 0.1,
      beat: 60 / 72
    };
    this.musicTimer = setInterval(() => this.schedule(), 50);
    this.musicOn = true;
  },

  stopMusic() {
    if (!this.music) return;
    clearInterval(this.musicTimer);
    const { bus, nodes } = this.music;
    const t = this.ctx.currentTime;
    bus.gain.cancelScheduledValues(t);
    bus.gain.setValueAtTime(bus.gain.value, t);
    bus.gain.linearRampToValueAtTime(0, t + 1.5);
    nodes.forEach((n) => n.stop(t + 1.6));
    setTimeout(() => bus.disconnect(), 1800);
    this.music = null;
    this.musicOn = false;
  },

  chords: [
    { bass: 41, notes: [53, 57, 60, 64, 67] }, // Fmaj9
    { bass: 40, notes: [52, 55, 59, 62] },     // Em7
    { bass: 38, notes: [50, 53, 57, 60, 64] }, // Dm9
    { bass: 36, notes: [48, 52, 55, 59, 62] }  // Cmaj9
  ],

  freq(midi) { return 440 * Math.pow(2, (midi - 69) / 12); },

  schedule() {
    const m = this.music;
    if (!m) return;
    const eighth = m.beat / 2;
    while (m.next < this.ctx.currentTime + 0.2) {
      const step = m.step;            // 0..7 achtsten in een maat
      const swing = step % 2 ? eighth * 0.16 : 0;
      const t = m.next + swing;
      const chord = this.chords[m.bar % this.chords.length];

      if (step === 0) { this.chord(chord.notes, t, m.beat * 3.6, 0.045); this.bass(chord.bass, t, m.beat * 1.8); }
      if (step === 5) { this.chord(chord.notes.slice(1), t, m.beat * 1.4, 0.028); this.bass(chord.bass + 7, t, m.beat * 0.8); }

      if (step === 0 || step === 5 || (step === 3 && Math.random() < 0.3)) this.kick(t);
      if (step === 2 || step === 6) this.snare(t);
      this.hat(t, step % 2 ? 0.012 : 0.02);

      // af en toe een melodietoontje
      if (step % 2 === 0 && Math.random() < 0.28) {
        this.bell(this.freq(pick(chord.notes) + 12), t, 0.05);
      }

      m.next += eighth;
      m.step = (step + 1) % 8;
      if (m.step === 0) m.bar++;
    }
  },

  chord(notes, t, dur, vel) {
    const { ctx } = this;
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass"; lp.frequency.value = 1400;
    lp.connect(this.music.bus);
    notes.forEach((n, i) => {
      const osc = ctx.createOscillator();
      osc.type = i === 0 ? "sine" : "triangle";
      osc.frequency.value = this.freq(n);
      this.music.wowDepth.connect(osc.detune);
      const g = ctx.createGain();
      const start = t + i * 0.012; // licht gestrumd
      g.gain.setValueAtTime(0, start);
      g.gain.linearRampToValueAtTime(vel, start + 0.03);
      g.gain.exponentialRampToValueAtTime(vel * 0.35, start + dur * 0.5);
      g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
      osc.connect(g).connect(lp);
      osc.start(start); osc.stop(start + dur + 0.05);
    });
  },

  bass(n, t, dur) {
    const { ctx } = this;
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.value = this.freq(n);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.16, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(this.music.bus);
    osc.start(t); osc.stop(t + dur + 0.05);
  },

  kick(t) {
    const { ctx } = this;
    const osc = ctx.createOscillator();
    osc.frequency.setValueAtTime(110, t);
    osc.frequency.exponentialRampToValueAtTime(42, t + 0.12);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.35, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.32);
    osc.connect(g).connect(this.music.bus);
    osc.start(t); osc.stop(t + 0.35);
  },

  snare(t) {
    const { ctx } = this;
    const src = ctx.createBufferSource();
    src.buffer = this._snareBuf || (this._snareBuf = this.noise(0.3));
    const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 1600; bp.Q.value = 0.8;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.12, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
    src.connect(bp).connect(g).connect(this.music.bus);
    src.start(t); src.stop(t + 0.25);
  },

  hat(t, vel) {
    const { ctx } = this;
    const src = ctx.createBufferSource();
    src.buffer = this._hatBuf || (this._hatBuf = this.noise(0.1));
    const hp = ctx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 7000;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vel, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
    src.connect(hp).connect(g).connect(this.music.bus);
    src.start(t); src.stop(t + 0.06);
  },

  bell(f, t, vel, dest) {
    const { ctx } = this;
    const out = dest || (this.music ? this.music.bus : this.master);
    [1, 2.76, 5.4].forEach((ratio, i) => {
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.value = f * ratio;
      const g = ctx.createGain();
      const v = vel / (i * 2 + 1);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(v, t + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.6 / (i + 1));
      osc.connect(g).connect(out);
      osc.start(t); osc.stop(t + 1.7);
    });
  },

  /* ---- Effectjes (alleen als er geluid aan staat) ---- */
  sfx(name) {
    if (!this.enabled || !this.ensure()) return;
    const { ctx } = this;
    const t = ctx.currentTime;
    if (name === "ding") this.bell(1318, t, 0.22, this.master);
    if (name === "tick") {
      const osc = ctx.createOscillator();
      osc.frequency.value = 1800;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.04, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.03);
      osc.connect(g).connect(this.master);
      osc.start(t); osc.stop(t + 0.04);
    }
    if (name === "chime") [784, 988, 1175, 1568].forEach((f, i) => this.bell(f, t + i * 0.12, 0.1, this.master));
    if (name === "crack") {
      for (let i = 0; i < 4; i++) {
        const src = ctx.createBufferSource();
        src.buffer = this._hatBuf || (this._hatBuf = this.noise(0.1));
        const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = rand(1500, 3500);
        const g = ctx.createGain();
        const s = t + i * rand(0.02, 0.05);
        g.gain.setValueAtTime(0.3, s);
        g.gain.exponentialRampToValueAtTime(0.0001, s + 0.04);
        src.connect(bp).connect(g).connect(this.master);
        src.start(s); src.stop(s + 0.05);
      }
    }
    if (name === "purr") {
      const osc = ctx.createOscillator();
      osc.type = "sawtooth"; osc.frequency.value = 24;
      const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 320;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.22, t + 0.3);
      g.gain.linearRampToValueAtTime(0.08, t + 0.9);
      g.gain.linearRampToValueAtTime(0.22, t + 1.3);
      g.gain.linearRampToValueAtTime(0, t + 2.2);
      osc.connect(lp).connect(g).connect(this.master);
      osc.start(t); osc.stop(t + 2.3);
    }
  }
};

/* =========================================================
   Kleine effecten
   ========================================================= */
function floaty(x, y, text) {
  const el = document.createElement("div");
  el.className = "floaty";
  el.textContent = text;
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  el.style.setProperty("--dx", `${rand(-30, 30)}px`);
  document.body.appendChild(el);
  el.addEventListener("animationend", () => el.remove());
}

function confetti(x, y, { count = 40, items = ["❤️", "💕", "✨", "🌸", "💖"] } = {}) {
  if (reducedMotion) count = Math.min(count, 8);
  for (let i = 0; i < count; i++) {
    const el = document.createElement("span");
    el.className = "confetti";
    el.textContent = pick(items);
    el.style.fontSize = `${rand(0.9, 1.8)}rem`;
    document.body.appendChild(el);
    const angle = rand(-Math.PI, 0);
    const power = rand(120, 380);
    const dx = Math.cos(angle) * power;
    const dy = Math.sin(angle) * power;
    const rot = rand(-360, 360);
    const anim = el.animate([
      { transform: `translate(${x}px, ${y}px) scale(.4) rotate(0deg)`, opacity: 1 },
      { transform: `translate(${x + dx}px, ${y + dy}px) scale(1) rotate(${rot / 2}deg)`, opacity: 1, offset: 0.35 },
      { transform: `translate(${x + dx * 1.3}px, ${y + dy + 420}px) scale(.9) rotate(${rot}deg)`, opacity: 0 }
    ], { duration: rand(1600, 2600), easing: "cubic-bezier(.2,.7,.4,1)" });
    anim.onfinish = () => el.remove();
  }
}

function centerOf(el) {
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

let toastTimer;
function toast(text) {
  const el = $("#toast");
  el.textContent = text;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 2600);
}

/* =========================================================
   Scène opbouwen
   ========================================================= */
function buildSkyline() {
  const svg = $("#skyline");
  const ns = "http://www.w3.org/2000/svg";
  const windows = [];
  const layer = (cls, minH, maxH, minW, maxW, withWindows) => {
    let x = -10;
    while (x < 610) {
      const w = rand(minW, maxW), h = rand(minH, maxH);
      const rect = document.createElementNS(ns, "rect");
      rect.setAttribute("class", `bld ${cls}`);
      rect.setAttribute("x", x); rect.setAttribute("y", 300 - h);
      rect.setAttribute("width", w); rect.setAttribute("height", h);
      svg.appendChild(rect);
      if (withWindows) {
        for (let wy = 300 - h + 10; wy < 290; wy += 14) {
          for (let wx = x + 6; wx < x + w - 8; wx += 11) {
            const win = document.createElementNS(ns, "rect");
            win.setAttribute("class", "win");
            win.setAttribute("x", wx); win.setAttribute("y", wy);
            win.setAttribute("width", 5); win.setAttribute("height", 7);
            win.style.opacity = Math.random() < 0.35 ? rand(0.5, 1) : 0;
            svg.appendChild(win);
            windows.push(win);
          }
        }
      }
      x += w + rand(0, 6);
    }
  };
  layer("far", 120, 220, 30, 60, false);
  layer("near", 50, 150, 40, 90, true);

  // af en toe gaat er ergens een lampje aan of uit
  if (!reducedMotion) {
    setInterval(() => {
      const win = pick(windows);
      win.style.opacity = win.style.opacity > 0 ? 0 : rand(0.5, 1);
    }, 1400);
  }
}

function buildBokeh() {
  const box = $("#bokeh");
  const colors = ["255,190,110", "255,140,150", "157,190,187", "255,220,160", "120,170,220"];
  for (let i = 0; i < 16; i++) {
    const s = document.createElement("span");
    const size = rand(10, 42);
    const c = pick(colors);
    s.style.cssText = `width:${size}px;height:${size}px;left:${rand(0, 95)}%;top:${rand(45, 95)}%;
      background:radial-gradient(circle, rgba(${c},.9), rgba(${c},0) 70%);
      animation-duration:${rand(2.5, 6)}s;animation-delay:${rand(-6, 0)}s;`;
    box.appendChild(s);
  }
}

function buildMotes() {
  if (reducedMotion) return;
  const box = $("#motes");
  for (let i = 0; i < 22; i++) {
    const m = document.createElement("span");
    m.className = "mote";
    m.style.left = `${rand(45, 85)}%`;
    m.style.top = `${rand(8, 75)}%`;
    m.style.setProperty("--dx", `${rand(-60, 60)}px`);
    m.style.setProperty("--dy", `${rand(-80, 20)}px`);
    m.style.animationDuration = `${rand(9, 18)}s`;
    m.style.animationDelay = `${rand(-18, 0)}s`;
    box.appendChild(m);
  }
}

function applyTimeOfDay() {
  const part = getDayPart();
  $("#sky").className = `sky time-${part}`;
  $("#scene").classList.toggle("day", part === "morning" || part === "afternoon");
  const kicker = { morning: "Vanochtend", afternoon: "Vanmiddag", evening: "Vanavond", night: "Vannacht" }[part];
  $(".kicker").textContent = `${kicker} geopend, speciaal voor jou`;
}

function setupHeroText() {
  $("#greeting").textContent = `${getGreeting()} mevrouw Tielbeke`;
  const now = new Date();
  const isValentine = now.getMonth() === 1 && now.getDate() === 14;
  if (!isValentine) {
    $("#heroIntro").textContent =
      "Kom binnen, hang je jas maar op en ga lekker bij het raam zitten. Ik heb een kleine verrassing voor je, klik maar raak!";
  }
}

/* ---------- Spulletjes op tafel ---------- */
function setupTableItems() {
  const cat = $("#cat");
  const catLines = ["prrrr", "miauw", "♥", "*kopje*", "prrrrrr", "Ollie is mijn circuskat"];
  let catTimer;
  cat.addEventListener("click", () => {
    cat.classList.add("awake");
    Sound.sfx("purr");
    const { x, y } = centerOf(cat);
    floaty(x - 30, y - 50, pick(catLines));
    setTimeout(() => floaty(x + 10, y - 40, "♥"), 250);
    clearTimeout(catTimer);
    catTimer = setTimeout(() => cat.classList.remove("awake"), 2600);
  });

  const cup = $("#cup");
  cup.addEventListener("click", () => {
    if (cup.classList.contains("love")) return;
    cup.classList.add("love");
    const { x, y } = centerOf(cup);
    floaty(x, y - 70, "met liefde gezet");
    setTimeout(() => cup.classList.remove("love"), 2500);
  });

  const candle = $("#candle");
  candle.addEventListener("click", () => {
    const out = candle.classList.toggle("out");
    if (out) {
      for (let i = 0; i < 3; i++) {
        const s = document.createElement("span");
        s.className = "smoke";
        s.style.animationDelay = `${i * 0.25}s`;
        candle.appendChild(s);
        s.addEventListener("animationend", () => s.remove());
      }
      const { x, y } = centerOf(candle);
      floaty(x, y - 60, "doe een wens ✨");
    }
  });

  // vallende ster als je op de maan klikt
  $(".moon").addEventListener("click", (e) => {
    e.stopPropagation();
    const star = document.createElement("span");
    star.className = "shooting-star";
    $("#cafeWindow").appendChild(star);
    star.addEventListener("animationend", () => star.remove());
    Sound.sfx("chime");
  });
}

/* ---------- Geluidsknoppen ---------- */
function setupSoundControls() {
  const rainBtn = $("#rainToggle");
  const musicBtn = $("#musicToggle");
  rainBtn.addEventListener("click", () => {
    if (Sound.rainOn) Sound.stopRain(); else { Sound.startRain(); toast("Regen aan. Ogen dicht en even luisteren..."); }
    rainBtn.setAttribute("aria-pressed", Sound.rainOn);
  });
  musicBtn.addEventListener("click", () => {
    if (Sound.musicOn) Sound.stopMusic(); else { Sound.startMusic(); toast("Er staat een plaatje op ♫"); }
    musicBtn.setAttribute("aria-pressed", Sound.musicOn);
  });
}

/* ---------- Wie moet er aan de bak ---------- */
function setupChorePicker() {
  const button = $("#pickNameBtn");
  const strip = $("#reelStrip");
  const reel = strip.parentElement;
  const ticket = $(".ticket");
  const ticketNo = $("#ticketNo");
  let count = Number(localStorage.getItem("flapoorTickets") || 0);
  ticketNo.textContent = `#${String(count + 1).padStart(3, "0")}`;

  button.addEventListener("click", (event) => {
    event.preventDefault();
    if (button.disabled) return;
    button.disabled = true;

    button.classList.remove("ring"); void button.offsetWidth; button.classList.add("ring");
    ticket.classList.remove("swing"); void ticket.offsetWidth; ticket.classList.add("swing");
    reel.classList.remove("done");
    Sound.sfx("ding");

    count++;
    localStorage.setItem("flapoorTickets", count);
    ticketNo.textContent = `#${String(count).padStart(3, "0")}`;

    const randomName = names[Math.floor(Math.random() * names.length)];
    const spins = reducedMotion ? 1 : 26;
    const list = [strip.lastElementChild ? strip.lastElementChild.textContent : "???"];
    for (let i = 0; i < spins; i++) list.push(pick(names));
    list.push(randomName);
    strip.innerHTML = list.map((n) => `<div class="reel-item"></div>`).join("");
    [...strip.children].forEach((el, i) => { el.textContent = list[i]; });

    const itemH = reel.clientHeight;
    const distance = (list.length - 1) * itemH;
    const duration = reducedMotion ? 300 : 3200;
    const start = performance.now();
    let lastIndex = 0;

    const tick = (now) => {
      const p = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 4);
      const pos = eased * distance;
      strip.style.transform = `translateY(${-pos}px)`;
      const idx = Math.floor(pos / itemH);
      if (idx !== lastIndex) { lastIndex = idx; Sound.sfx("tick"); }
      if (p < 1) return requestAnimationFrame(tick);

      reel.classList.add("done");
      button.disabled = false;
      Sound.sfx("ding");
      const { x, y } = centerOf(reel);
      confetti(x, y, { count: 24, items: ["🧽", "🧹", "🍽️", "✨", "🫧"] });
      floaty(x, y - 50, `${randomName} is aan de beurt!`);
    };
    requestAnimationFrame(tick);
  });
}

/* ---------- Relatieteller ---------- */
function calendarDiff(start, now) {
  let y = now.getFullYear() - start.getFullYear();
  let m = now.getMonth() - start.getMonth();
  let d = now.getDate() - start.getDate();
  const timeOf = (dt) => dt.getHours() * 3600 + dt.getMinutes() * 60 + dt.getSeconds();
  if (timeOf(now) < timeOf(start)) d--;
  if (d < 0) {
    m--;
    d += new Date(now.getFullYear(), now.getMonth(), 0).getDate();
  }
  if (m < 0) { y--; m += 12; }
  return { y, m, d };
}

function startRelationshipCounter() {
  const timerElement = $("#relationshipTimer");
  const fmt = (n) => n.toLocaleString("nl-NL");
  const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
  let celebrated = false;

  function updateTimer() {
    const now = new Date();
    const diff = now - RELATIONSHIP_START;
    const totalSeconds = Math.floor(diff / 1000);
    const days = Math.floor(totalSeconds / 86400);
    const hours = Math.floor((totalSeconds % 86400) / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    timerElement.textContent = `${fmt(days)} dagen, ${hours} uur, ${minutes} min, ${seconds} sec`;

    const { y, m, d } = calendarDiff(RELATIONSHIP_START, now);
    $("#rYmd").textContent = `${plural(y, "jaar", "jaar")}, ${plural(m, "maand", "maanden")}, ${plural(d, "dag", "dagen")}`;
    $("#rCoffee").textContent = fmt(days * 2);
    $("#rNights").textContent = fmt(days);
    $("#rBeats").textContent = fmt(Math.floor(totalSeconds / 60) * 70);

    let next = new Date(now.getFullYear(), 6, 23);
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    if (today > next) next = new Date(now.getFullYear() + 1, 6, 23);
    const left = Math.round((next - today) / 86400000);
    $("#rNext").textContent = left === 0 ? "VANDAAG! 🎉" : plural(left, "dag", "dagen");

    if (left === 0 && !celebrated) {
      celebrated = true;
      setTimeout(() => { toast("Fijne jaardag, lieverd! ♥"); confetti(innerWidth / 2, innerHeight / 2, { count: 60 }); }, 1500);
    }
  }

  updateTimer();
  setInterval(updateTimer, 1000);
}

/* ---------- Quote van de dag (gelukskoekje) ---------- */
function setupQuote() {
  const quoteBtn = $("#quoteBtn");
  const modalQuote = $("#modalQuote");

  quoteBtn.addEventListener("click", (event) => {
    event.preventDefault();
    const cracked = quoteBtn.classList.toggle("cracked");
    if (cracked) {
      modalQuote.innerHTML = "";
      const p = document.createElement("p");
      p.textContent = getQuoteOfTheDay();
      const small = document.createElement("small");
      small.textContent = `Quote van ${new Date().toLocaleDateString("nl-NL", { day: "numeric", month: "long" })} · morgen weer een nieuwe`;
      modalQuote.append(p, small);
      modalQuote.classList.add("show");
      Sound.sfx("crack");
      const { x, y } = centerOf(quoteBtn);
      confetti(x, y, { count: 14, items: ["✨", "⭐", "🥠"] });
    } else {
      modalQuote.classList.remove("show");
    }
  });
}

/* ---------- Verrassing ---------- */
function setupSurprise() {
  const dialog = $("#surpriseModal");
  const envelope = $("#envelope");
  const surpriseBtn = $("#surpriseBtn");

  surpriseBtn.addEventListener("click", (event) => {
    event.preventDefault();
    envelope.classList.remove("open", "reveal");
    dialog.classList.remove("revealed");
    dialog.showModal();
  });

  envelope.addEventListener("click", () => {
    if (envelope.classList.contains("open")) return;
    envelope.classList.add("open");
    Sound.sfx("chime");
    setTimeout(() => {
      envelope.classList.add("reveal");
      dialog.classList.add("revealed");
      confetti(innerWidth / 2, innerHeight / 2, { count: 70 });
    }, 700);
  });

  dialog.addEventListener("click", (e) => {
    if (e.target.closest("[data-close]") || e.target === dialog) dialog.close();
  });
}

/* =========================================================
   Login
   ========================================================= */
let cafeOpened = false;
let loginRain;

function openCafe() {
  if (cafeOpened) return;
  cafeOpened = true;
  $("#site-content").hidden = false;
  if (loginRain) loginRain.stop();

  applyTimeOfDay();
  setupHeroText();
  buildSkyline();
  buildBokeh();
  buildMotes();
  setupTableItems();
  setupSoundControls();
  setupChorePicker();
  startRelationshipCounter();
  setupQuote();
  setupSurprise();

  new Rain($("#windowRain"), { density: 0.9, glass: true, wind: 0.12 }).start();
}

document.addEventListener("DOMContentLoaded", () => {
  const loginScreen = $("#login-screen");
  const form = $("#loginForm");
  const passwordInput = $("#passwordInput");
  const error = $("#error");

  // Al eerder ingelogd in deze sessie: meteen naar binnen
  if (sessionStorage.getItem("authenticated") === "true") {
    loginScreen.remove();
    openCafe();
    return;
  }

  loginRain = new Rain($("#loginRain"), { density: 1.2 });
  loginRain.start();
  passwordInput.focus();

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (passwordInput.value === CORRECT_PASSWORD) {
      sessionStorage.setItem("authenticated", "true");
      error.hidden = true;
      passwordInput.blur();
      $("#doorSign").classList.add("flipped");
      setTimeout(() => $("#door").classList.add("open"), 700);
      setTimeout(() => {
        openCafe();
        loginScreen.classList.add("leaving");
        setTimeout(() => loginScreen.remove(), 1000);
      }, 1700);
    } else {
      error.hidden = false;
      const sign = $("#doorSign");
      sign.classList.remove("shake"); void sign.offsetWidth; sign.classList.add("shake");
      passwordInput.classList.remove("wrong"); void passwordInput.offsetWidth; passwordInput.classList.add("wrong");
      passwordInput.select();
    }
  });
});
