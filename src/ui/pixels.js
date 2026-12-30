// Pixel cursors and the speaker icon, drawn from text like the sprites.
const INK = '#2e1328';
const grid = s => s.trim().split(/\s+/);

export const ARROW = { scale: 2, hot: [0, 0], fallback: 'default', colors: { k: INK, w: '#fff5ec' }, rows: grid(`
k..........
kk.........
kwk........
kwwk.......
kwwwk......
kwwwwk.....
kwwwwwk....
kwwwwwwk...
kwwwwwwwk..
kwwwwwwwwk.
kwwwwwkkkkk
kwwkwwk....
kwk.kwwk...
kk..kwwk...
k....kwwk..
.....kkkk..`) };
// A hamster paw for everything you can press.
export const PAW = { scale: 2, hot: [9, 1], fallback: 'pointer', colors: { k: INK, f: '#f0a45c', l: '#ffc583', p: '#ff9fb0' }, rows: grid(`
....kk.......
...klfk......
...klfk......
...klfk......
...klfkkk....
...klfklfkk..
.k.klfklfkfk.
klkkffffffffk
klfkffffffffk
.klfffppppffk
..kfffppppffk
..kffffppfffk
...kfffffffk.
...kfffffffk.
....kkkkkkk..`) };
export const BEAM = { scale: 2, hot: [7, 15], fallback: 'text', colors: { k: INK, w: '#ffffff' }, rows: grid(`
kkk.kkk
wwkkkww
..wkw..
..wkw..
..wkw..
..wkw..
..wkw..
..wkw..
..wkw..
..wkw..
..wkw..
..wkw..
..wkw..
wwkkkww
kkk.kkk`) };
const SPEAKER = `
............
.....k......
....kk...k..
kkkkwk.k..k.
kwwwwk..k.k.
kwwwwk..k.k.
kwwwwk..k.k.
kwwwwk..k.k.
kkkkwk.k..k.
....kk...k..
.....k......
............`, SPEAKER_OFF = `
............
.....k......
....kk......
kkkkwk.r...r
kwwwwk..r.r.
kwwwwk...r..
kwwwwk..r.r.
kwwwwk.r...r
kkkkwk......
....kk......
.....k......
............`;

export function draw({ rows, colors, scale }) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(...rows.map(r => r.length)) * scale;
  canvas.height = rows.length * scale;
  const g = canvas.getContext('2d');
  rows.forEach((row, y) => [...row].forEach((c, x) => { if (colors[c]) { g.fillStyle = colors[c]; g.fillRect(x * scale, y * scale, scale, scale); } }));
  return canvas;
}
export const speaker = muted => draw({ rows: grid(muted ? SPEAKER_OFF : SPEAKER), colors: { k: INK, w: '#fff5ec', r: '#b3223f' }, scale: 1 });

export function initCursors() {
  for (const [name, art] of [['arrow', ARROW], ['paw', PAW], ['beam', BEAM]]) {
    document.documentElement.style.setProperty(`--cursor-${name}`, `url(${draw(art).toDataURL()}) ${art.hot.join(' ')}, ${art.fallback}`);
  }
}
