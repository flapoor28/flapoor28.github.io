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
  "Ik denk dat JA21 qua hypotheek onze voorkeur heeft.",
  "Zullen we een afspraak maken bij JA21 voor onze hypotheek?\n\"Nee je hebt gelijk\""
];

// Correct wachtwoord
const CORRECT_PASSWORD = "flapoor1234";

// Begin van de relatie: 23 juli 2023, 23:10
const RELATIONSHIP_START = new Date(2023, 6, 23, 23, 10, 0);

const SEASON = document.documentElement.dataset.season || "winter";
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (sel) => document.querySelector(sel);
const rand = (min, max) => Math.random() * (max - min) + min;
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

/* ---------- Alles wat per seizoen verschilt ---------- */
const SEASONS = {
  winter: {
    name: "Winter",
    weather: { snow: 1 },
    loginWeather: { snow: 1.2 },
    intro: "Buiten is het donker, koud en grauw, binnen brandt de kaars en liggen de kaastengels warm in het bakkie.",
    footer: "Elke dag open, ook als het sneeuwt",
    ambient: null
  },
  spring: {
    name: "Lente",
    weather: { rain: 0.45, petals: 1, glass: true },
    loginWeather: { rain: 0.6, petals: 0.8 },
    intro: "De eerste bloesem waait langs het raam. Kom binnen, ga lekker zitten en pak een kaastengel.",
    footer: "Elke dag open, ook tijdens een lentebuitje",
    ambient: { label: "Regen", icon: "🌧️", toast: "Een zacht lentebuitje..." }
  },
  summer: {
    name: "Zomer",
    weather: { fireflies: 1 },
    loginWeather: { fireflies: 1.4 },
    intro: "De ramen staan open, de krekels zingen en de frituur staat aan. Schuif lekker aan.",
    footer: "Elke dag open, ook op zwoele zomeravonden",
    ambient: { label: "Krekels", icon: "🌙", toast: "Een zwoele zomeravond..." }
  },
  autumn: {
    name: "Herfst",
    weather: { rain: 0.9, leaves: 1, glass: true },
    loginWeather: { rain: 1.1, leaves: 0.8 },
    intro: "Buiten waaien de blaadjes en tikt de regen tegen het raam. Binnen is het warm, met kaastengels uit de frituur.",
    footer: "Elke dag open, juist als het regent",
    ambient: { label: "Regen", icon: "🌧️", toast: "Regen tegen het raam. Ogen dicht en even luisteren..." }
  }
};
const S = SEASONS[SEASON] || SEASONS.winter;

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
   Weer op canvas: regen, sneeuw, bloesem, blaadjes, vuurvliegjes
   ========================================================= */
class Weather {
  constructor(canvas, opts = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.opts = { rain: 0, snow: 0, petals: 0, leaves: 0, fireflies: 0, glass: false, wind: 0.14, ...opts };
    this.running = false;
    this.visible = true;
    this.t = 0;
    this.frame = this.frame.bind(this);
    window.addEventListener("resize", () => this.resize());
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
    const area = w * h;
    const o = this.opts;
    const make = (n, fn) => Array.from({ length: Math.round(n) }, () => fn(true));

    this.streaks = make(area / 5000 * o.rain, (a) => this.newStreak(a));
    this.flakes = make(area / 3800 * o.snow, (a) => this.newFlake(a));
    this.petals = make(area / 12000 * o.petals, (a) => this.newPetal(a, ["#ffd1dc", "#ffc0cf", "#fff0f3", "#ffb3c6"]));
    this.leaves = make(area / 14000 * o.leaves, (a) => this.newPetal(a, ["#e8613c", "#ff9a3c", "#d9a23c", "#b8502e"], true));
    this.flies = make(area / 14000 * o.fireflies, () => this.newFly());
    this.drops = o.glass ? make(area / 2600, (a) => this.newDrop(a)) : [];
    if (!this.running || reducedMotion) this.draw(0);
  }

  newStreak(anywhere) {
    const z = Math.random();
    return {
      x: rand(-this.w * 0.2, this.w), y: anywhere ? rand(-this.h, this.h) : rand(-120, -20),
      len: 8 + z * 22, speed: 380 + z * 520, alpha: 0.12 + z * 0.35, width: z > 0.8 ? 1.4 : 1
    };
  }
  newFlake(anywhere) {
    const z = Math.random();
    return {
      x: rand(0, this.w), y: anywhere ? rand(-this.h, this.h) : rand(-30, -5),
      r: 0.8 + z * 2.6, speed: 18 + z * 46, sway: rand(0.5, 1.6), phase: rand(0, Math.PI * 2), alpha: 0.45 + z * 0.5
    };
  }
  newPetal(anywhere, colors, leaf = false) {
    return {
      x: rand(-20, this.w), y: anywhere ? rand(-this.h, this.h) : rand(-40, -10),
      size: leaf ? rand(5, 9) : rand(3, 5.5), speed: leaf ? rand(35, 70) : rand(25, 50),
      rot: rand(0, Math.PI * 2), spin: rand(-2.5, 2.5), phase: rand(0, Math.PI * 2),
      color: pick(colors), leaf
    };
  }
  newFly() {
    return { x: rand(0, this.w), y: rand(this.h * 0.35, this.h), vx: rand(-12, 12), vy: rand(-8, 8), phase: rand(0, Math.PI * 2), r: rand(1.2, 2.4) };
  }
  newDrop(anywhere) {
    return {
      x: rand(0, this.w), y: anywhere ? rand(0, this.h) : rand(-20, this.h * 0.3),
      r: Math.random() < 0.85 ? rand(1, 2.6) : rand(3, 5.5), vy: 0, sliding: false, wobble: rand(0, Math.PI * 2)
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
    this.t += dt;
    ctx.clearRect(0, 0, w, h);
    const wind = this.opts.wind;

    // regen
    ctx.lineCap = "round";
    for (const s of this.streaks) {
      s.y += s.speed * dt;
      s.x += s.speed * wind * dt;
      if (s.y - s.len > h || s.x > w + 20) Object.assign(s, this.newStreak(false));
      ctx.strokeStyle = `rgba(210,220,255,${s.alpha})`;
      ctx.lineWidth = s.width;
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(s.x - s.len * wind, s.y - s.len);
      ctx.stroke();
    }

    // sneeuw
    for (const f of this.flakes) {
      f.y += f.speed * dt;
      f.x += Math.sin(this.t * f.sway + f.phase) * 0.35 + 6 * dt;
      if (f.y - f.r > h) Object.assign(f, this.newFlake(false));
      if (f.x > w + 5) f.x = -5;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255,255,255,${f.alpha})`;
      ctx.fill();
    }

    // bloesem en blaadjes
    for (const p of [...this.petals, ...this.leaves]) {
      p.y += p.speed * dt;
      p.x += (Math.sin(this.t * 1.2 + p.phase) * 30 + 22) * dt;
      p.rot += p.spin * dt;
      if (p.y > h + 20 || p.x > w + 20) Object.assign(p, this.newPetal(false, [p.color], p.leaf));
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.scale(1, 0.55 + Math.abs(Math.sin(this.t * 2 + p.phase)) * 0.45); // dwarrelen
      ctx.fillStyle = p.color;
      ctx.beginPath();
      if (p.leaf) {
        ctx.moveTo(0, -p.size);
        ctx.quadraticCurveTo(p.size * 0.9, 0, 0, p.size);
        ctx.quadraticCurveTo(-p.size * 0.9, 0, 0, -p.size);
      } else {
        ctx.ellipse(0, 0, p.size, p.size * 0.65, 0, 0, Math.PI * 2);
      }
      ctx.fill();
      ctx.restore();
    }

    // vuurvliegjes
    for (const f of this.flies) {
      f.vx += rand(-20, 20) * dt; f.vy += rand(-20, 20) * dt;
      f.vx = Math.max(-18, Math.min(18, f.vx)); f.vy = Math.max(-12, Math.min(12, f.vy));
      f.x += f.vx * dt; f.y += f.vy * dt;
      if (f.x < 0 || f.x > w) f.vx *= -1;
      if (f.y < h * 0.25 || f.y > h) f.vy *= -1;
      const glow = 0.35 + 0.65 * Math.max(0, Math.sin(this.t * 1.8 + f.phase));
      const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r * 6);
      g.addColorStop(0, `rgba(255,245,170,${glow})`);
      g.addColorStop(0.3, `rgba(220,255,120,${glow * 0.45})`);
      g.addColorStop(1, "rgba(220,255,120,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r * 6, 0, Math.PI * 2);
      ctx.fill();
    }

    // druppels op het glas
    if (!this.drops.length) return;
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
        d.r = Math.min(d.r + 0.4, 5.5);
      }
      this.paintDrop(d.x, d.y, d.r);
    }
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
  ambientOn: false,
  musicOn: false,

  get enabled() { return this.ambientOn || this.musicOn; },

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

  /* ---- Sfeergeluid per seizoen ---- */
  startAmbient() {
    if (!this.ensure()) return;
    const { ctx } = this;
    const out = ctx.createGain();
    out.gain.value = 0;
    out.connect(this.master);
    const nodes = [];
    let timer = null;

    const layer = (buffer, filterType, freq, gain, q = 0.7) => {
      const src = this.loop(buffer);
      const f = ctx.createBiquadFilter();
      f.type = filterType; f.frequency.value = freq; f.Q.value = q;
      const g = ctx.createGain(); g.gain.value = gain;
      src.connect(f).connect(g).connect(out);
      src.start();
      nodes.push(src);
      return g;
    };

    if (SEASON === "summer") {
      // zomeravond: zachte wind en krekels
      layer(this.noise(5, "brown"), "lowpass", 500, 0.12);
      const crickets = [
        { f: 4400, every: 0.85, pulses: 3 },
        { f: 4950, every: 1.3, pulses: 4 }
      ].map((c) => {
        const osc = ctx.createOscillator(); osc.frequency.value = c.f;
        const g = ctx.createGain(); g.gain.value = 0;
        osc.connect(g).connect(out); osc.start(); nodes.push(osc);
        return { ...c, g, next: ctx.currentTime + rand(0.1, 0.8) };
      });
      timer = setInterval(() => {
        for (const c of crickets) {
          while (c.next < ctx.currentTime + 0.3) {
            for (let k = 0; k < c.pulses; k++) {
              const t = c.next + k * 0.05;
              c.g.gain.setValueAtTime(0.018, t);
              c.g.gain.setValueAtTime(0, t + 0.025);
            }
            c.next += c.every * rand(0.85, 1.2);
          }
        }
      }, 100);
    } else {
      // regen
      const rumble = layer(this.noise(5, "brown"), "lowpass", 700, 0.55);
      layer(this.noise(3, "white"), "bandpass", 2600, SEASON === "spring" ? 0.05 : 0.07, 0.6);
      const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07;
      const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.18;
      lfo.connect(lfoGain).connect(rumble.gain); lfo.start(); nodes.push(lfo);
    }

    out.gain.linearRampToValueAtTime(0.9, ctx.currentTime + 2.5);
    this.ambient = { out, nodes, timer };
    this.ambientOn = true;
  },

  stopAmbient() {
    if (!this.ambient) return;
    const { out, nodes, timer } = this.ambient;
    clearInterval(timer);
    const t = this.ctx.currentTime;
    out.gain.cancelScheduledValues(t);
    out.gain.setValueAtTime(out.gain.value, t);
    out.gain.linearRampToValueAtTime(0, t + 1.2);
    nodes.forEach((n) => n.stop(t + 1.3));
    this.ambient = null;
    this.ambientOn = false;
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

    this.music = { bus, wowDepth, nodes: [wow, crackle], step: 0, bar: 0, next: ctx.currentTime + 0.1, beat: 60 / 72 };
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
      const step = m.step;
      const swing = step % 2 ? eighth * 0.16 : 0;
      const t = m.next + swing;
      const chord = this.chords[m.bar % this.chords.length];

      if (step === 0) { this.chord(chord.notes, t, m.beat * 3.6, 0.045); this.bass(chord.bass, t, m.beat * 1.8); }
      if (step === 5) { this.chord(chord.notes.slice(1), t, m.beat * 1.4, 0.028); this.bass(chord.bass + 7, t, m.beat * 0.8); }
      if (step === 0 || step === 5 || (step === 3 && Math.random() < 0.3)) this.kick(t);
      if (step === 2 || step === 6) this.snare(t);
      this.hat(t, step % 2 ? 0.012 : 0.02);
      if (step % 2 === 0 && Math.random() < 0.28) this.bell(this.freq(pick(chord.notes) + 12), t, 0.05);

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
      const start = t + i * 0.012;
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

  burst(t, freq, gain, dur, type = "bandpass") {
    const { ctx } = this;
    const src = ctx.createBufferSource();
    src.buffer = this._burstBuf || (this._burstBuf = this.noise(1));
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(this.master);
    src.start(t, rand(0, 0.5)); src.stop(t + dur + 0.02);
  },

  /* ---- Effectjes (alleen als er geluid aan staat) ---- */
  sfx(name, force = false) {
    if ((!this.enabled && !force) || !this.ensure()) return;
    const { ctx } = this;
    const t = ctx.currentTime;
    if (name === "ding") this.bell(1318, t, 0.22, this.master);
    if (name === "chime") [784, 988, 1175, 1568].forEach((f, i) => this.bell(f, t + i * 0.12, 0.1, this.master));
    if (name === "tick") {
      const osc = ctx.createOscillator();
      osc.frequency.value = 1800;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.04, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.03);
      osc.connect(g).connect(this.master);
      osc.start(t); osc.stop(t + 0.04);
    }
    if (name === "crack") for (let i = 0; i < 4; i++) this.burst(t + i * rand(0.02, 0.05), rand(1500, 3500), 0.3, 0.04);
    if (name === "crunch") for (let i = 0; i < 6; i++) this.burst(t + i * rand(0.025, 0.06), rand(1800, 4200), 0.22, 0.05);
    if (name === "sizzle") {
      this.burst(t, 5000, 0.12, 1.6, "highpass");
      for (let i = 0; i < 14; i++) this.burst(t + rand(0, 1.4), rand(3000, 6000), 0.08, 0.03);
    }
    if (name === "meow") {
      const osc = ctx.createOscillator();
      osc.type = "sawtooth";
      const p = rand(0.9, 1.15);
      osc.frequency.setValueAtTime(480 * p, t);
      osc.frequency.linearRampToValueAtTime(780 * p, t + 0.18);
      osc.frequency.linearRampToValueAtTime(820 * p, t + 0.3);
      osc.frequency.exponentialRampToValueAtTime(430 * p, t + 0.7);
      const vib = ctx.createOscillator(); vib.frequency.value = 7;
      const vibDepth = ctx.createGain(); vibDepth.gain.value = 12;
      vib.connect(vibDepth).connect(osc.frequency);
      const formant = ctx.createBiquadFilter();
      formant.type = "bandpass"; formant.Q.value = 4;
      formant.frequency.setValueAtTime(900, t);
      formant.frequency.linearRampToValueAtTime(1800, t + 0.25);
      formant.frequency.linearRampToValueAtTime(1000, t + 0.7);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.5, t + 0.06);
      g.gain.setValueAtTime(0.5, t + 0.4);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.75);
      osc.connect(formant).connect(g).connect(this.master);
      osc.start(t); vib.start(t); osc.stop(t + 0.8); vib.stop(t + 0.8);
    }
    if (name === "stamp") {
      const osc = ctx.createOscillator();
      osc.frequency.setValueAtTime(140, t);
      osc.frequency.exponentialRampToValueAtTime(50, t + 0.12);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.5, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
      osc.connect(g).connect(this.master);
      osc.start(t); osc.stop(t + 0.22);
      this.burst(t, 900, 0.25, 0.08, "lowpass");
    }
    if (name === "chalk") for (let i = 0; i < 3; i++) this.burst(t + i * 0.03, rand(3000, 6000), 0.05, 0.03, "highpass");
    if (name === "buzz") {
      const osc = ctx.createOscillator(); osc.type = "square"; osc.frequency.value = 110;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.08, t); g.gain.setValueAtTime(0, t + 0.12);
      g.gain.setValueAtTime(0.08, t + 0.18); g.gain.setValueAtTime(0, t + 0.3);
      osc.connect(g).connect(this.master); osc.start(t); osc.stop(t + 0.32);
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

function crumbs(x, y, count = 10) {
  for (let i = 0; i < count; i++) {
    const c = document.createElement("span");
    c.className = "crumb";
    document.body.appendChild(c);
    const dx = rand(-50, 50), dy = rand(20, 70);
    c.animate([
      { transform: `translate(${x}px, ${y}px) rotate(0deg)`, opacity: 1 },
      { transform: `translate(${x + dx}px, ${y + dy}px) rotate(${rand(-200, 200)}deg)`, opacity: 0 }
    ], { duration: rand(500, 900), easing: "cubic-bezier(.3,0,.8,.6)" }).onfinish = () => c.remove();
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
function buildGarland() {
  const box = $("#garland");
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 100 40");
  svg.setAttribute("preserveAspectRatio", "none");
  const path = document.createElementNS(ns, "path");
  const swags = window.innerWidth < 700 ? 2 : 3;
  const sag = 30, top = 2;
  let d = `M0 ${top}`;
  for (let i = 0; i < swags; i++) {
    const x0 = (i / swags) * 100, x1 = ((i + 1) / swags) * 100;
    d += ` Q${(x0 + x1) / 2} ${sag * 2 - top} ${x1} ${top}`;
  }
  path.setAttribute("d", d);
  svg.appendChild(path);
  box.appendChild(svg);

  const perSwag = window.innerWidth < 700 ? 6 : 9;
  const colors = ["var(--b1)", "var(--b2)", "var(--b3)", "var(--b4)"];
  let n = 0;
  for (let i = 0; i < swags; i++) {
    for (let k = 1; k < perSwag; k++) {
      const t = k / perSwag;
      const x = ((i + t) / swags) * 100;
      // kwadratische bezier: y(t) = (1-t)^2*top + 2(1-t)t*ctrl + t^2*top
      const yUnits = (1 - t) ** 2 * top + 2 * (1 - t) * t * (sag * 2 - top) + t ** 2 * top;
      const b = document.createElement("span");
      b.className = "bulb";
      b.style.left = `${x}%`;
      b.style.top = `${(yUnits / 40) * 70 - 2}px`;
      b.style.setProperty("--c", colors[n++ % colors.length]);
      b.style.animationDelay = `${rand(-3, 0)}s`;
      b.style.animationDuration = `${rand(2, 4)}s`;
      box.appendChild(b);
    }
  }
}

function buildSkyline() {
  const svg = $("#skyline");
  const ns = "http://www.w3.org/2000/svg";
  const windows = [];
  const rect = (cls, x, y, w, h) => {
    const r = document.createElementNS(ns, "rect");
    r.setAttribute("class", cls);
    r.setAttribute("x", x); r.setAttribute("y", y);
    r.setAttribute("width", w); r.setAttribute("height", h);
    svg.appendChild(r);
    return r;
  };
  const layer = (cls, minH, maxH, minW, maxW, withWindows) => {
    let x = -10;
    while (x < 610) {
      const w = rand(minW, maxW), h = rand(minH, maxH);
      rect(`bld ${cls}`, x, 300 - h, w, h);
      if (withWindows) {
        for (let wy = 300 - h + 10; wy < 290; wy += 14) {
          for (let wx = x + 6; wx < x + w - 8; wx += 11) {
            const win = rect("win", wx, wy, 5, 7);
            win.style.opacity = Math.random() < 0.35 ? rand(0.5, 1) : 0;
            windows.push(win);
          }
        }
      }
      rect("roof", x - 1, 300 - h - 3, w + 2, 5); // sneeuw op het dak (alleen zichtbaar in de winter)
      x += w + rand(0, 6);
    }
  };
  layer("far", 120, 220, 30, 60, false);
  layer("near", 50, 150, 40, 90, true);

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
    m.style.left = `${rand(30, 70)}%`;
    m.style.top = `${rand(12, 75)}%`;
    m.style.setProperty("--dx", `${rand(-60, 60)}px`);
    m.style.setProperty("--dy", `${rand(-80, 20)}px`);
    m.style.animationDuration = `${rand(9, 18)}s`;
    m.style.animationDelay = `${rand(-18, 0)}s`;
    box.appendChild(m);
  }
}

function setupTexts() {
  const part = getDayPart();
  $("#sky").className = `sky time-${part}`;
  $("#scene").classList.toggle("day", part === "morning" || part === "afternoon");
  const word = { morning: "ochtend", afternoon: "middag", evening: "avond", night: "nacht" }[part];
  $("#kicker").textContent = `${S.name}${word} in Café Flapoor`;
  $("#greeting").textContent = `${getGreeting()} mevrouw Tielbeke`;
  $("#heroIntro").textContent = S.intro;
  $("#footerLine").textContent = S.footer;
  if (S.ambient) {
    $("#ambientLabel").textContent = S.ambient.label;
    $("#ambientIcon").textContent = S.ambient.icon;
  } else {
    $("#ambientToggle").hidden = true;
  }
}

/* ---------- Spulletjes op tafel ---------- */
function setupTableItems() {
  // De kat
  const cat = $("#cat");
  let catTimer;
  cat.addEventListener("click", () => {
    cat.classList.add("awake");
    Sound.sfx("meow", true);
    const { x, y } = centerOf(cat);
    floaty(x - 20, y - 50, "Mauw");
    clearTimeout(catTimer);
    catTimer = setTimeout(() => cat.classList.remove("awake"), 2600);
  });

  // Kaastengels
  const snack = $("#snack");
  const sticks = [...snack.querySelectorAll(".stengel")];
  const snackLines = ["nom!", "Mmm, kaas!", "Krokant!", "Nog eentje dan...", "Even dippen", "Heerlijk ♥", "Vers uit de frituur!"];
  const milestones = {
    10: "Ehh... rustig aan",
    20: "Wie houdt dit eigenlijk bij? (ik)",
    30: "Dit is geen snack meer, dit is een levensstijl",
    50: "De frituur vraagt om pauze",
    75: "Ik bel de cardioloog alvast even",
    100: "100 kaastengels! Je krijgt een oorkonde 🏆"
  };
  let eatenTotal = Number(localStorage.getItem("flapoorKaastengels") || 0);
  let refilling = false;
  snack.addEventListener("click", () => {
    if (refilling) return;
    const left = sticks.filter((s) => !s.classList.contains("eaten"));
    if (!left.length) return;
    const stick = pick(left);
    stick.classList.remove("fresh");
    stick.classList.add("eaten");
    Sound.sfx("crunch");
    eatenTotal++;
    localStorage.setItem("flapoorKaastengels", eatenTotal);
    const { x, y } = centerOf(snack);
    floaty(x, y - 70, milestones[eatenTotal] || pick(snackLines));
    if (eatenTotal === 100) confetti(x, y, { count: 40, items: ["🧀", "🏆", "✨"] });
    crumbs(x, y - 20);

    if (left.length === 1) {
      refilling = true;
      snack.classList.add("empty");
      setTimeout(() => {
        floaty(x, y - 80, "Even bijbakken in de frituur...");
        Sound.sfx("sizzle");
      }, 600);
      setTimeout(() => {
        sticks.forEach((s, i) => setTimeout(() => {
          s.classList.remove("eaten");
          s.classList.add("fresh");
        }, i * 140));
        snack.classList.remove("empty");
        refilling = false;
      }, 2600);
    }
  });

  // Kaars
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

  // De oprichter
  const frame = $("#monkeyFrame");
  const captions = ["De oprichter", "Werknemer van de maand", "Hoofd inkoop", "Hij werkt hier niet echt", "De oprichter"];
  let capIndex = 0;
  frame.addEventListener("click", () => {
    capIndex = (capIndex + 1) % captions.length;
    frame.querySelector("figcaption").textContent = captions[capIndex];
  });

  // Vallende ster als je op de maan klikt
  $(".moon").addEventListener("click", () => {
    const star = document.createElement("span");
    star.className = "shooting-star";
    $("#cafeWindow").appendChild(star);
    star.addEventListener("animationend", () => star.remove());
    Sound.sfx("chime");
  });
}

/* ---------- Geluidsknoppen ---------- */
function setupSoundControls() {
  const ambientBtn = $("#ambientToggle");
  const musicBtn = $("#musicToggle");
  ambientBtn.addEventListener("click", () => {
    if (Sound.ambientOn) Sound.stopAmbient(); else { Sound.startAmbient(); toast(S.ambient.toast); }
    ambientBtn.setAttribute("aria-pressed", Sound.ambientOn);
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
    Sound.sfx("ding", true);

    count++;
    localStorage.setItem("flapoorTickets", count);
    ticketNo.textContent = `#${String(count).padStart(3, "0")}`;

    const randomName = names[Math.floor(Math.random() * names.length)];
    const spins = reducedMotion ? 1 : 26;
    const list = [strip.lastElementChild ? strip.lastElementChild.textContent : "???"];
    for (let i = 0; i < spins; i++) list.push(pick(names));
    list.push(randomName);
    strip.replaceChildren(...list.map((n) => {
      const el = document.createElement("div");
      el.className = "reel-item";
      el.textContent = n;
      return el;
    }));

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
      Sound.sfx("ding", true);
      const { x, y } = centerOf(reel);
      confetti(x, y, { count: 24, items: ["🧽", "🧹", "🍽️", "✨", "🫧"] });
      floaty(x, y - 60, pick([
        `${randomName} is aan de beurt!`,
        `${randomName}, de afwas wacht!`,
        `Pech, ${randomName}!`,
        `${randomName}: hup, aan de slag!`
      ]));
    };
    requestAnimationFrame(tick);
  });

  // Bezwaar maken (kansloos)
  const objection = $("#objectionBtn");
  objection.addEventListener("click", () => {
    Sound.sfx("buzz", true);
    toast("Dacht het even niet mafkees");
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
    const totalSeconds = Math.floor((now - RELATIONSHIP_START) / 1000);
    const days = Math.floor(totalSeconds / 86400);
    const hours = Math.floor((totalSeconds % 86400) / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    timerElement.textContent = `${fmt(days)} dagen, ${hours} uur, ${minutes} min, ${seconds} sec`;

    const { y, m, d } = calendarDiff(RELATIONSHIP_START, now);
    $("#rYmd").textContent = `${plural(y, "jaar", "jaar")}, ${plural(m, "maand", "maanden")}, ${plural(d, "dag", "dagen")}`;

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

/* ---------- Quote van de dag (krijtbord) ---------- */
function setupQuote() {
  const quoteBtn = $("#quoteBtn");
  const modalQuote = $("#modalQuote");
  const meta = $("#boardMeta");
  let written = false;
  let writing = false;

  const writeQuote = () => {
    const text = getQuoteOfTheDay();
    modalQuote.classList.remove("placeholder");
    modalQuote.textContent = "";
    const cursor = document.createElement("span");
    cursor.className = "cursor";
    const out = document.createTextNode("");
    modalQuote.append(out, cursor);
    let i = 0;
    writing = true;
    const step = () => {
      out.data = text.slice(0, ++i);
      if (i % 3 === 0) Sound.sfx("chalk");
      if (i < text.length && !reducedMotion) return setTimeout(step, rand(28, 70));
      out.data = text;
      cursor.remove();
      writing = false;
      written = true;
      meta.textContent = `Quote van ${new Date().toLocaleDateString("nl-NL", { day: "numeric", month: "long" })} · morgen weer een nieuwe`;
    };
    step();
  };

  const impatient = [
    "Morgen pas een nieuwe, ongeduldig mens",
    "De chef schrijft er maar één per dag",
    "Nog steeds dezelfde. Kom morgen terug!",
    "Nee, deze wordt niet beter als je blijft tikken"
  ];

  quoteBtn.addEventListener("click", (event) => {
    event.preventDefault();
    if (writing) return;
    if (!written) { writeQuote(); return; }
    // al gelezen: even uitvegen en opnieuw opschrijven, met een knipoog
    const { x, y } = centerOf(quoteBtn);
    floaty(x, y - 120, pick(impatient));
    quoteBtn.classList.add("erasing");
    setTimeout(() => { quoteBtn.classList.remove("erasing"); writeQuote(); }, 480);
  });
}

/* ---------- Stempelkaart ---------- */
const REWARDS = [
  { at: 10, text: "Een portie kaastengels", by: "Vers uit de frituur" },
  { at: 25, text: "Een lunch samen", by: "Betaald door Bassie" },
  { at: 50, text: "Een sushi-avond", by: "Geregeld door Bassie" },
  { at: 100, text: "Een 3-gangendiner", by: "Door de chef van het huis" }
];

function setupStamps() {
  const KEY = "flapoorStamps";
  const d = new Date();
  const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  let state;
  try { state = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { state = {}; }
  state = { count: 0, last: null, redeemed: [], ...state };

  // maximaal één stempel per dag
  const isNew = state.last !== today;
  if (isNew) {
    state.count++;
    state.last = today;
  }
  const save = () => localStorage.setItem(KEY, JSON.stringify(state));
  save();

  const card = $("#loyaltyCard");
  const grid = $("#stampGrid");
  const dialog = $("#voucherDialog");
  let openReward = null;

  const plural = (n) => `${n} ${n === 1 ? "stempel" : "stempels"}`;

  function renderCard(shown, animateLast) {
    const cardIndex = Math.max(1, Math.ceil(state.count / 10));
    const base = (cardIndex - 1) * 10;
    grid.replaceChildren();
    for (let i = 1; i <= 10; i++) {
      const n = base + i;
      const slot = document.createElement("div");
      slot.className = "slot";
      if (REWARDS.some((r) => r.at === n)) slot.classList.add("reward-slot");
      slot.textContent = n;
      if (n <= shown) {
        const ink = document.createElement("span");
        ink.className = "ink";
        ink.textContent = REWARDS.some((r) => r.at === n) ? "🧀" : "♥";
        ink.style.setProperty("--r", `${((n * 37) % 30) - 15}deg`);
        if (animateLast && n === shown) ink.classList.add("new");
        slot.textContent = "";
        slot.appendChild(ink);
      }
      grid.appendChild(slot);
    }
    $("#cardNo").textContent = `Kaart ${cardIndex}`;
    $("#stampStatus").textContent = `${plural(shown)} · volgende: morgen`;
  }

  function renderRewards(shown) {
    const next = REWARDS.find((r) => r.at > shown);
    const prevAt = [...REWARDS].reverse().find((r) => r.at <= shown)?.at || 0;
    if (next) {
      $("#progressBar").style.width = `${((shown - prevAt) / (next.at - prevAt)) * 100}%`;
      $("#progressLabel").textContent = `Nog ${plural(next.at - shown)} tot: ${next.text.toLowerCase()}`;
    } else {
      $("#progressBar").style.width = "100%";
      $("#progressLabel").textContent = "Alle beloningen verdiend! Je bent officieel stamgast.";
    }

    const list = $("#rewardList");
    list.replaceChildren(...REWARDS.map((r) => {
      const li = document.createElement("li");
      li.className = "reward";
      const earned = shown >= r.at;
      const redeemed = state.redeemed.includes(r.at);
      if (earned) li.classList.add(redeemed ? "redeemed" : "earned");

      const count = document.createElement("span");
      count.className = "reward-count";
      count.textContent = r.at;
      const text = document.createElement("span");
      text.className = "reward-text";
      text.textContent = r.text;
      const by = document.createElement("small");
      by.textContent = r.by;
      text.appendChild(by);
      li.append(count, text);

      if (earned && !redeemed) {
        const btn = document.createElement("button");
        btn.className = "reward-btn";
        btn.type = "button";
        btn.textContent = "Bon bekijken";
        btn.addEventListener("click", () => openVoucher(r));
        li.appendChild(btn);
      } else {
        const st = document.createElement("span");
        st.className = "reward-state";
        st.textContent = redeemed ? "Ingeleverd ✓" : `nog ${r.at - shown}`;
        li.appendChild(st);
      }
      return li;
    }));
  }

  function openVoucher(r) {
    openReward = r;
    $("#voucherReward").textContent = r.text;
    $("#voucherMeta").textContent = r.by;
    dialog.showModal();
  }

  $("#voucherRedeem").addEventListener("click", () => {
    if (openReward && !state.redeemed.includes(openReward.at)) {
      state.redeemed.push(openReward.at);
      save();
      renderRewards(state.count);
      toast("Bon ingeleverd. Geniet ervan! ♥");
    }
    dialog.close();
  });
  dialog.addEventListener("click", (e) => {
    if (e.target === dialog || e.target.closest("[data-close]")) dialog.close();
  });

  if (!isNew) {
    renderCard(state.count, false);
    renderRewards(state.count);
    return;
  }

  // nieuwe stempel: pas zetten als de kaart in beeld komt
  renderCard(state.count - 1, false);
  renderRewards(state.count - 1);
  const stampNow = () => {
    renderCard(state.count, true);
    card.classList.add("thud");
    setTimeout(() => {
      Sound.sfx("stamp", true);
      renderRewards(state.count);
    }, 300);
    const reward = REWARDS.find((r) => r.at === state.count);
    if (reward) {
      setTimeout(() => {
        const { x, y } = centerOf(card);
        confetti(x, y, { count: 50, items: ["🧀", "🎉", "✨", "💖"] });
        toast("Gefeliciteerd, je hebt een bon verdiend!");
        openVoucher(reward);
      }, 1100);
    } else {
      setTimeout(() => toast("Stempel van vandaag binnen ✓"), 600);
    }
  };
  if (!("IntersectionObserver" in window)) { stampNow(); return; }
  const io = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    io.disconnect();
    setTimeout(stampNow, 500);
  }, { threshold: 0.6 });
  io.observe(card);
}

/* ---------- Secties laten opkomen bij het scrollen ---------- */
function setupReveal() {
  const els = document.querySelectorAll(".reveal");
  if (!("IntersectionObserver" in window)) { els.forEach((el) => el.classList.add("in")); return; }
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
  }, { threshold: 0.15 });
  els.forEach((el) => io.observe(el));
}

/* =========================================================
   Login
   ========================================================= */
let cafeOpened = false;
let loginWeather;

function openCafe() {
  if (cafeOpened) return;
  cafeOpened = true;
  $("#site-content").hidden = false;
  if (loginWeather) loginWeather.stop();

  setupTexts();
  buildGarland();
  buildSkyline();
  buildBokeh();
  buildMotes();
  setupTableItems();
  setupSoundControls();
  setupStamps();
  setupChorePicker();
  startRelationshipCounter();
  setupQuote();
  setupReveal();

  new Weather($("#windowWeather"), { ...S.weather, wind: 0.12 }).start();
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

  loginWeather = new Weather($("#loginWeather"), S.loginWeather);
  loginWeather.start();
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
