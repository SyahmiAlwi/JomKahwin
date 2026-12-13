"use client";

import { useEffect, useRef, useState } from "react";

/*
 * Background music, played only after the visitor asks for it (browsers block autoplay anyway).
 * The tune is generated here with the Web Audio API: a slow I-vi-IV-V arpeggio with a simple
 * melody on top. No audio file, so nothing to license and nothing to download.
 */

const CHORDS = [
  [261.63, 329.63, 392.0],
  [220.0, 261.63, 329.63],
  [174.61, 220.0, 261.63],
  [196.0, 246.94, 293.66],
];
const MELODY = [
  [659.25, 587.33, 523.25, 587.33],
  [523.25, 493.88, 440.0, 523.25],
  [440.0, 523.25, 587.33, 523.25],
  [493.88, 587.33, 659.25, 587.33],
];
const BAR = 2.4; // seconds per chord
const BARS_AHEAD = 8;

type Engine = { ctx: AudioContext; bus: GainNode; timer: ReturnType<typeof setTimeout> | null };

function tone(e: Engine, freq: number, at: number, length: number, volume: number, type: OscillatorType) {
  const osc = e.ctx.createOscillator();
  const gain = e.ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(volume, at + 0.05);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  osc.connect(gain).connect(e.bus);
  osc.start(at);
  osc.stop(at + length + 0.05);
}

function schedule(e: Engine, start: number) {
  for (let b = 0; b < BARS_AHEAD; b++) {
    const t0 = start + b * BAR;
    const chord = CHORDS[b % 4];
    tone(e, chord[0] / 2, t0, BAR, 0.1, "sine");
    for (let i = 0; i < 8; i++) {
      const octave = i >= 3 && i < 6 ? 2 : 1;
      tone(e, chord[i % 3] * octave, t0 + (i * BAR) / 8, 0.9, 0.04, "triangle");
    }
    MELODY[b % 4].forEach((f, i) => tone(e, f, t0 + (i * BAR) / 4, 0.75, 0.035, "sine"));
  }
  const next = start + BARS_AHEAD * BAR;
  e.timer = setTimeout(() => schedule(e, next), (next - e.ctx.currentTime - 1.5) * 1000);
}

function startEngine(): Engine {
  const ctx = new AudioContext();
  const bus = ctx.createGain();
  // Fade in over two seconds so the music never starts abruptly.
  bus.gain.setValueAtTime(0.0001, ctx.currentTime);
  bus.gain.exponentialRampToValueAtTime(0.85, ctx.currentTime + 2);
  const tone = ctx.createBiquadFilter();
  tone.type = "lowpass";
  tone.frequency.value = 2200;
  const echo = ctx.createDelay();
  echo.delayTime.value = 0.34;
  const feedback = ctx.createGain();
  feedback.gain.value = 0.3;
  bus.connect(tone).connect(ctx.destination);
  tone.connect(echo).connect(feedback).connect(echo);
  echo.connect(ctx.destination);
  const e: Engine = { ctx, bus, timer: null };
  schedule(e, ctx.currentTime + 0.1);
  return e;
}

function stopEngine(e: Engine) {
  if (e.timer) clearTimeout(e.timer);
  const t = e.ctx.currentTime;
  e.bus.gain.cancelScheduledValues(t);
  e.bus.gain.setValueAtTime(Math.max(e.bus.gain.value, 0.0001), t);
  e.bus.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
  setTimeout(() => void e.ctx.close(), 700);
}

export function MusicToggle() {
  const engine = useRef<Engine | null>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => () => {
    if (engine.current) stopEngine(engine.current);
  }, []);

  const toggle = () => {
    if (engine.current) {
      stopEngine(engine.current);
      engine.current = null;
      setPlaying(false);
    } else {
      engine.current = startEngine();
      setPlaying(true);
    }
  };

  return (
    <button type="button" className={`lx-music${playing ? " is-playing" : ""}`} onClick={toggle} aria-pressed={playing}>
      <span className="lx-music__bars" aria-hidden="true"><i /><i /><i /></span>
      <span className="lx-music__label">{playing ? "Henti muzik" : "Main muzik"}</span>
    </button>
  );
}
