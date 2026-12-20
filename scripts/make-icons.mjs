// Draws the Woman B icon (a cycle ring with a drop inside) into every size the
// stores and Expo need. Run: node scripts/make-icons.mjs
// Colours are the approved ones from src/lib/theme.
import fs from 'node:fs';
import { PNG } from 'pngjs';

const PINK = [0xf8, 0xd7, 0xe0];
const CREAM = [0xff, 0xf8, 0xf0];
const PURPLE = [0x4a, 0x2b, 0x45];
const WHITE = [0xff, 0xff, 0xff];
const OUT = 'assets/images/';
const SAMPLES = 4; // 4×4 samples per pixel for smooth edges

// The mark lives in a 0..1 square. Returns true when (x, y) is inside it.
function insideMark(x, y) {
  const dx = x - 0.5;
  const dy = y - 0.5;
  const dist = Math.hypot(dx, dy);
  // The ring: the monthly cycle.
  if (dist >= 0.37 && dist <= 0.43) return true;
  // The drop: a circle with a point at the top.
  const c = { x: 0.5, y: 0.57 };
  const r = 0.15;
  if (Math.hypot(x - c.x, y - c.y) <= r) return true;
  const tip = { x: 0.5, y: 0.25 };
  const d = c.y - tip.y;
  const along = y - tip.y;
  const reach = (d * d - r * r) / d;
  if (along < 0 || along > reach) return false;
  const tan = r / Math.sqrt(d * d - r * r);
  return Math.abs(x - tip.x) <= along * tan;
}

// size: picture size. scale: how much of the picture the mark fills.
// bg: background colour, or null for see-through. fg: mark colour.
function draw({ width, height = width, scale, bg, fg, file }) {
  const png = new PNG({ width, height, colorType: bg ? 2 : 6, inputHasAlpha: true });
  const side = Math.min(width, height) * scale;
  const left = (width - side) / 2;
  const top = (height - side) / 2;
  for (let py = 0; py < height; py++) {
    for (let px = 0; px < width; px++) {
      let hits = 0;
      for (let sy = 0; sy < SAMPLES; sy++) {
        for (let sx = 0; sx < SAMPLES; sx++) {
          const x = (px + (sx + 0.5) / SAMPLES - left) / side;
          const y = (py + (sy + 0.5) / SAMPLES - top) / side;
          if (insideMark(x, y)) hits++;
        }
      }
      const cover = hits / (SAMPLES * SAMPLES);
      const i = (py * width + px) * 4;
      for (let k = 0; k < 3; k++) {
        png.data[i + k] = bg ? Math.round(bg[k] * (1 - cover) + fg[k] * cover) : fg[k];
      }
      png.data[i + 3] = bg ? 255 : Math.round(cover * 255);
    }
  }
  fs.writeFileSync(OUT + file, PNG.sync.write(png, { colorType: bg ? 2 : 6 }));
  console.log('made', file);
}

function solid({ width, colour, file }) {
  const png = new PNG({ width, height: width, colorType: 2 });
  for (let i = 0; i < width * width; i++) {
    png.data.set([...colour, 255], i * 4);
  }
  fs.writeFileSync(OUT + file, PNG.sync.write(png, { colorType: 2 }));
  console.log('made', file);
}

// Store icon: no see-through parts (Apple refuses them).
draw({ width: 1024, scale: 0.78, bg: PINK, fg: PURPLE, file: 'icon.png' });
// Android adaptive icon: the phone may cut the edges, so the mark stays in the middle.
draw({ width: 1024, scale: 0.5, bg: null, fg: PURPLE, file: 'android-icon-foreground.png' });
solid({ width: 1024, colour: PINK, file: 'android-icon-background.png' });
draw({ width: 1024, scale: 0.5, bg: null, fg: WHITE, file: 'android-icon-monochrome.png' });
// Opening screen and web tab.
draw({ width: 512, scale: 1, bg: null, fg: PURPLE, file: 'splash-icon.png' });
draw({ width: 48, scale: 0.9, bg: PINK, fg: PURPLE, file: 'favicon.png' });
// Google Play feature picture (1024×500).
draw({ width: 1024, height: 500, scale: 0.7, bg: CREAM, fg: PURPLE, file: 'store-feature.png' });
