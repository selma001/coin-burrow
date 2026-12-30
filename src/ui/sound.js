// The song and the small sounds, all made here with Web Audio. No sound files, nothing to download.

const EIGHTH = 0.4, BEATS = 8; // seconds per eighth note, eighth notes per bar
const RATE = 22050, TAIL = 3;
const MUSIC_LEVEL = 0.16, SOUND_LEVEL = 0.22;

// "Burrow Lullaby": sixteen bars, written for this app. A dot holds the note before it.
const SONG = [
  ['C3 G3 E4', 'E5 . G5 . A5 G5 E5 .'], ['A2 E3 C4', 'C5 . E5 . D5 . C5 .'], ['F2 C3 A3', 'A4 . C5 . D5 C5 A4 .'], ['G2 D3 B3', 'G4 . B4 . D5 . . .'],
  ['C3 G3 E4', 'E5 . G5 . C6 . G5 .'], ['E2 B2 G3', 'B4 . E5 . G5 E5 D5 .'], ['F2 C3 A3', 'C5 . D5 . E5 D5 C5 .'], ['G2 D3 B3', 'D5 . . . B4 . . .'],
  ['A2 E3 C4', 'A4 . C5 . E5 . A5 .'], ['E2 B2 G3', 'G5 . E5 . B4 . . .'], ['F2 C3 A3', 'A4 . C5 . F5 E5 C5 .'], ['C3 G3 E4', 'E5 . . . G4 . . .'],
  ['F2 C3 A3', 'A5 . G5 . E5 . C5 .'], ['G2 D3 B3', 'D5 . E5 . G5 . D5 .'], ['C3 G3 E4', 'E5 . D5 . C5 . G4 .'], ['C3 G3 E4', 'C5 . . . . . . .'],
];
const SEMITONES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const pitch = note => 440 * 2 ** ((SEMITONES[note[0]] + (Number(note[1]) - 4) * 12 - 9) / 12);

/** One soft plucked note that fades out by itself. */
function pluck(ctx, out, { freq, to, at, length, level, type = 'triangle' }) {
  const osc = ctx.createOscillator(), gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, at);
  if (to) osc.frequency.exponentialRampToValueAtTime(to, at + length);
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(level, at + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  gain.gain.linearRampToValueAtTime(0, at + length + 0.01);
  osc.connect(gain).connect(out);
  osc.start(at);
  osc.stop(at + length + 0.02);
}

/** Plays the song once into memory, with the last notes ringing over the start so the loop has no gap. */
export async function renderSong() {
  const seconds = SONG.length * BEATS * EIGHTH, size = Math.round(seconds * RATE);
  const ctx = new OfflineAudioContext(1, size + TAIL * RATE, RATE);
  const soft = ctx.createBiquadFilter();
  soft.type = 'lowpass';
  soft.frequency.value = 2600;
  soft.connect(ctx.destination);
  SONG.forEach(([chord, melody], bar) => {
    const start = bar * BEATS * EIGHTH, [low, mid, high] = chord.split(' ').map(pitch);
    pluck(ctx, soft, { freq: low, at: start, length: 2.8, level: 0.3, type: 'sine' });
    [mid, high, mid, high, mid, high].forEach((freq, i) => pluck(ctx, soft, { freq, at: start + (i + 2) * EIGHTH, length: 1.1, level: 0.09 }));
    melody.split(' ').forEach((note, i) => {
      if (note === '.') return;
      const freq = pitch(note), at = start + i * EIGHTH;
      pluck(ctx, soft, { freq, at, length: 1.6, level: 0.3 });
      pluck(ctx, soft, { freq: freq * 2, at, length: 0.5, level: 0.05, type: 'sine' }); // music-box sparkle
    });
  });
  const long = (await ctx.startRendering()).getChannelData(0), loop = long.slice(0, size);
  for (let i = size; i < long.length; i++) loop[i - size] += long[i];
  return loop;
}

let ctx = null, music = null, wanted = { music: false, sounds: false }, playedAt = 0;
const context = () => (ctx ??= new AudioContext());

async function startSong() {
  const c = context(), gain = c.createGain(), source = c.createBufferSource();
  music = { gain, source };
  gain.gain.value = 0;
  gain.connect(c.destination);
  const loop = await renderSong(), buffer = c.createBuffer(1, loop.length, RATE);
  buffer.copyToChannel(loop, 0);
  source.buffer = buffer;
  source.loop = true;
  source.connect(gain);
  source.start();
  updateSound();
}

/** Turns the song and the small sounds on or off. The song also rests while the window is hidden. */
export function updateSound(next = wanted) {
  wanted = next;
  const play = wanted.music && !document.hidden;
  if (play && !music) { startSong(); return; }
  if (!music) return;
  const { gain } = music.gain, now = ctx.currentTime;
  gain.cancelScheduledValues(now);
  gain.setTargetAtTime(play ? MUSIC_LEVEL : 0, now, play ? 0.6 : 0.08);
  // Stopping playback, rather than only silencing it, lets the computer rest.
  clearTimeout(music.timer);
  if (play) music.source.playbackRate.value = 1;
  else music.timer = setTimeout(() => { music.source.playbackRate.value = 0; }, 600);
}
document.addEventListener('visibilitychange', () => updateSound());

const SOUNDS = {
  click: [{ freq: 520, to: 390, length: 0.05, level: 0.5 }],
  coin: [{ freq: 988, length: 0.09, level: 0.4 }, { freq: 1319, wait: 0.07, length: 0.32, level: 0.4 }],
  drop: [{ freq: 440, to: 220, length: 0.16, level: 0.5 }],
};
export function play(name) {
  playedAt = performance.now();
  if (!wanted.sounds) return;
  const c = context(), out = c.createGain();
  out.gain.value = SOUND_LEVEL;
  out.connect(c.destination);
  for (const { wait = 0, ...note } of SOUNDS[name]) pluck(c, out, { ...note, at: c.currentTime + 0.005 + wait });
}
/** Every button and tick box clicks softly, unless what it did made a sound of its own. */
document.addEventListener('click', e => {
  if (!e.target.closest?.('button, input[type=checkbox]')) return;
  const at = performance.now();
  setTimeout(() => { if (playedAt < at) play('click'); });
}, true);

/** For the app check. */
export const soundState = () => ({ ...wanted, started: !!music?.source.buffer, running: ctx?.state === 'running', level: music?.gain.gain.value ?? 0 });
