// 程序合成音效（WebAudio，无需音频文件）。须在一次点击里调用 initAudio 后才能出声。
let ctx = null;
let master = null;
let noiseBuf = null;
let enabled = true;
const last = {};

export function initAudio() {
  try {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain();
      master.gain.value = 0.7;
      master.connect(ctx.destination);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === 'suspended') ctx.resume();
  } catch { ctx = null; }
}

export function setSound(on) { enabled = on; }
export function soundOn() { return enabled; }

function env(g, t, a, peak, dur) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
}

function tone(type, f0, f1, dur, vol, at = 0) {
  const t = ctx.currentTime + at;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  env(g, t, 0.005, vol, dur);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + dur + 0.02);
}

function noise(dur, vol, filter = 'lowpass', freq = 1000, q = 0.7, at = 0) {
  const t = ctx.currentTime + at;
  const s = ctx.createBufferSource();
  s.buffer = noiseBuf;
  const f = ctx.createBiquadFilter();
  f.type = filter;
  f.frequency.value = freq;
  f.Q.value = q;
  const g = ctx.createGain();
  env(g, t, 0.003, vol, dur);
  s.connect(f).connect(g).connect(master);
  s.start(t);
  s.stop(t + dur + 0.02);
}

/** 播放音效；同名音效有最短间隔，避免一群怪同时出声时爆音 */
export function play(name, k = 1) {
  if (!ctx || !enabled) return;
  const now = ctx.currentTime;
  const gap = { warn: 0.12, hurt: 0.06, hit: 0.04 }[name] ?? 0;
  if (last[name] && now - last[name] < gap) return;
  last[name] = now;
  switch (name) {
    case 'hurt': // 受击：闷响 + 撕裂噪声
      tone('sine', 150, 45, 0.22, 0.55 * k);
      noise(0.14, 0.45 * k, 'lowpass', 1400);
      tone('square', 220, 90, 0.08, 0.08 * k);
      break;
    case 'hurtBig': // 重击：更低更长，带回响
      tone('sine', 110, 30, 0.45, 0.8);
      noise(0.35, 0.6, 'lowpass', 900);
      noise(0.5, 0.15, 'bandpass', 300, 2, 0.08);
      break;
    case 'warn': // 敌人蓄势
      tone('triangle', 660, 990, 0.07, 0.12);
      break;
    case 'heart': // 低血量心跳
      tone('sine', 70, 40, 0.13, 0.5);
      tone('sine', 65, 38, 0.13, 0.38, 0.17);
      break;
    case 'hit': // 打中魔怪
      noise(0.05, 0.12, 'highpass', 2500);
      break;
  }
}
