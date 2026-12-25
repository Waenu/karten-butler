import { describe, expect, it } from 'vitest';
import { erkenneKarte } from './kartenerkennung';
import { fuellMass, passeEin } from './foto';

// Erfundene Testbilder: Karte als gedrehtes Rechteck auf ruhigem Hintergrund, mit Rauschen (feste Zufallsfolge)
function bild(w: number, h: number, opt: { cx: number; cy: number; lang: number; grad: number; hg?: [number, number, number]; karte?: [number, number, number]; rauschen?: number }) {
  const d = new Uint8ClampedArray(w * h * 4);
  let seed = 12345;
  const zufall = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff - 0.5) * 2;
  const hg = opt.hg ?? [185, 165, 140];
  const ka = opt.karte ?? [40, 70, 130];
  const kurz = opt.lang / 1.586;
  const r = (opt.grad * Math.PI) / 180;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const u = (x - opt.cx) * Math.cos(r) + (y - opt.cy) * Math.sin(r);
      const v = -(x - opt.cx) * Math.sin(r) + (y - opt.cy) * Math.cos(r);
      const innen = Math.abs(u) <= opt.lang / 2 && Math.abs(v) <= kurz / 2;
      // ein heller Aufdruck in der Karte, damit sie nicht einfarbig ist
      const druck = innen && Math.abs(u) < opt.lang * 0.25 && Math.abs(v) < kurz * 0.15;
      const c = innen ? (druck ? [220, 220, 230] : ka) : hg;
      const n = (opt.rauschen ?? 6) * zufall();
      const i = (y * w + x) * 4;
      d[i] = c[0]! + n;
      d[i + 1] = c[1]! + n;
      d[i + 2] = c[2]! + n;
      d[i + 3] = 255;
    }
  }
  return d;
}

describe('erkenneKarte', () => {
  for (const grad of [0, 12, -20, 35, -45, 70, 90]) {
    it(`erkennt eine um ${grad} Grad gedrehte Karte`, () => {
      const w = 256;
      const h = 192;
      const e = erkenneKarte(bild(w, h, { cx: 120, cy: 96, lang: 150, grad }), w, h);
      expect(e).not.toBeNull();
      expect(Math.abs(e!.cx - 120)).toBeLessThan(3);
      expect(Math.abs(e!.cy - 96)).toBeLessThan(3);
      expect(Math.abs(e!.laenge - 150) / 150).toBeLessThan(0.05);
      const soll = ((grad + 90) % 180 + 180) % 180 - 90;
      const diff = Math.min(Math.abs(e!.winkel - (soll === -90 ? 90 : soll)), 180 - Math.abs(e!.winkel - (soll === -90 ? 90 : soll)));
      expect(diff).toBeLessThan(2);
    });
  }
  it('erkennt eine helle Karte auf dunklem Hintergrund', () => {
    const e = erkenneKarte(bild(256, 192, { cx: 130, cy: 90, lang: 140, grad: 18, hg: [30, 30, 36], karte: [230, 225, 210] }), 256, 192);
    expect(e).not.toBeNull();
    expect(Math.abs(e!.winkel - 18)).toBeLessThan(2);
  });
  it('liefert null, wenn keine Karte da ist', () => {
    const d = new Uint8ClampedArray(256 * 192 * 4).fill(150);
    for (let i = 3; i < d.length; i += 4) d[i] = 255;
    expect(erkenneKarte(d, 256, 192)).toBeNull();
  });
  it('liefert null bei viel Rauschen ohne Fläche', () => {
    expect(erkenneKarte(bild(256, 192, { cx: -500, cy: -500, lang: 100, grad: 0, rauschen: 60 }), 256, 192)).toBeNull();
  });
  it('liefert null bei einem Quadrat (keine Kartenform)', () => {
    const w = 256;
    const h = 192;
    const d = bild(w, h, { cx: 128, cy: 96, lang: 100, grad: 0 });
    // Karte 100 x 63 wird zu 100 x 100, indem die Mitte unten ausgefüllt wird
    for (let y = 96 + 31; y < 96 + 50; y++) for (let x = 78; x < 178; x++) (d[(y * w + x) * 4] = 40), (d[(y * w + x) * 4 + 1] = 70), (d[(y * w + x) * 4 + 2] = 130);
    for (let y = 96 - 50; y < 96 - 31; y++) for (let x = 78; x < 178; x++) (d[(y * w + x) * 4] = 40), (d[(y * w + x) * 4 + 1] = 70), (d[(y * w + x) * 4 + 2] = 130);
    expect(erkenneKarte(d, w, h)).toBeNull();
  });
});

describe('passeEin', () => {
  // Wir rechnen die Ecken der erkannten Karte durch die Anpassung und prüfen, dass sie den Rahmen füllen.
  it('legt die Karte gerade und füllt den Rahmen', () => {
    const iw = 1200;
    const ih = 900;
    const rb = 400;
    const rh = 252;
    const k = { cx: 620, cy: 430, laenge: 700, breite: 441, winkel: 23 };
    const a = passeEin(k, iw, ih, rb, rh);
    const s = fuellMass(iw, ih, rb, rh) * a.zoom;
    const r = (a.drehung * Math.PI) / 180;
    const abbilden = (px: number, py: number): [number, number] => {
      const vx = (px - iw / 2) * s;
      const vy = (py - ih / 2) * s;
      return [rb / 2 + a.x * rb + vx * Math.cos(r) - vy * Math.sin(r), rh / 2 + a.y * rh + vx * Math.sin(r) + vy * Math.cos(r)];
    };
    const [mx, my] = abbilden(k.cx, k.cy);
    expect(mx).toBeCloseTo(rb / 2, 0);
    expect(my).toBeCloseTo(rh / 2, 0);
    // Ein Punkt am Ende der langen Achse landet waagrecht neben der Mitte, am Rand des Rahmens
    const wr = (k.winkel * Math.PI) / 180;
    const [ex, ey] = abbilden(k.cx + (k.laenge / 2) * Math.cos(wr), k.cy + (k.laenge / 2) * Math.sin(wr));
    expect(Math.abs(ey - rh / 2)).toBeLessThan(1);
    expect(ex - rb / 2).toBeGreaterThan(rb / 2 - 4);
  });
});

// Holztisch: Maserung (wellige Streifen) und Rauschen, die Karte klein im Bild (aus grösserem Abstand fotografiert)
function holz(w: number, h: number, cx: number, cy: number, lang: number, grad: number, amp = 28) {
  const d = bild(w, h, { cx, cy, lang, grad, hg: [150, 105, 70], rauschen: 10 });
  const kurz = lang / 1.586;
  const r = (grad * Math.PI) / 180;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const u = (x - cx) * Math.cos(r) + (y - cy) * Math.sin(r);
      const v = -(x - cx) * Math.sin(r) + (y - cy) * Math.cos(r);
      if (Math.abs(u) <= lang / 2 && Math.abs(v) <= kurz / 2) continue;
      const m = amp * Math.sin(y / 5 + 3 * Math.sin(x / 40)) + amp * 0.5 * Math.sin(y / 2.3 + x / 70);
      const i = (y * w + x) * 4;
      d[i] = Math.max(0, Math.min(255, d[i]! + m));
      d[i + 1] = Math.max(0, Math.min(255, d[i + 1]! + m * 0.8));
      d[i + 2] = Math.max(0, Math.min(255, d[i + 2]! + m * 0.6));
    }
  }
  return d;
}

describe('erkenneKarte: Karte klein auf Holztisch', () => {
  for (const [lang, grad] of [[110, 8], [90, -15], [75, 25]] as const) {
    it(`erkennt eine kleine Karte (${lang} von 256 Punkten, ${grad} Grad) auf Holz`, () => {
      const w = 256;
      const h = 192;
      const e = erkenneKarte(holz(w, h, 120, 100, lang, grad), w, h);
      expect(e).not.toBeNull();
      expect(Math.abs(e!.cx - 120)).toBeLessThan(4);
      expect(Math.abs(e!.cy - 100)).toBeLessThan(4);
      expect(Math.abs(e!.laenge - lang) / lang).toBeLessThan(0.08);
    });
  }
  it('erkennt eine helle Karte mit hellem Rand auf hellem Holz', () => {
    const w = 256;
    const h = 192;
    const d = bild(w, h, { cx: 120, cy: 100, lang: 120, grad: -10, hg: [170, 130, 95], karte: [235, 215, 215] });
    expect(erkenneKarte(d, w, h)).not.toBeNull();
  });
});
