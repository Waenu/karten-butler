/**
 * Findet eine Karte (hellere oder dunklere Fläche auf ruhigem Hintergrund) in einem Foto, ohne Fremdbibliothek.
 * Vorgehen: Hintergrundfarbe aus dem Bildrand schätzen, alles was deutlich davon abweicht als «Karte» markieren (Schwelle nach Otsu),
 * Rauschen entfernen, die grösste zusammenhängende Fläche nehmen und ihr kleinstes umschliessendes Rechteck bestimmen.
 * Grenzen: Die Karte muss sich vom Hintergrund abheben, die Perspektive (schräge Aufnahme) wird nicht entzerrt.
 */
export interface Erkannt {
  /** Mitte der Karte in Bildpunkten */
  cx: number;
  cy: number;
  /** Lange und kurze Seite in Bildpunkten */
  laenge: number;
  breite: number;
  /** Richtung der langen Seite in Grad, im Bild gemessen (y nach unten, im Uhrzeigersinn positiv), von -90 bis 90 */
  winkel: number;
}

const median = (a: number[]): number => {
  const s = [...a].sort((x, y) => x - y);
  return s[s.length >> 1] ?? 0;
};

function otsu(hist: number[], total: number): number {
  let summe = 0;
  for (let i = 0; i < 256; i++) summe += i * (hist[i] ?? 0);
  let wH = 0;
  let sH = 0;
  let best = 0;
  let schwelle = 0;
  for (let t = 0; t < 256; t++) {
    wH += hist[t] ?? 0;
    if (wH === 0) continue;
    const wV = total - wH;
    if (wV === 0) break;
    sH += t * (hist[t] ?? 0);
    const mH = sH / wH;
    const mV = (summe - sH) / wV;
    const v = wH * wV * (mH - mV) ** 2;
    if (v > best) {
      best = v;
      schwelle = t;
    }
  }
  return schwelle;
}

/** Zeigt, ob an Stelle i alle Nachbarn im 3x3-Feld gesetzt (erode) oder mindestens einer gesetzt ist (dilate). */
function morph(m: Uint8Array, w: number, h: number, erode: boolean): Uint8Array {
  const out = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let alle = 1;
      let eins = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx;
          const yy = y + dy;
          const v = xx < 0 || yy < 0 || xx >= w || yy >= h ? 0 : (m[yy * w + xx] ?? 0);
          if (!v) alle = 0;
          else eins = 1;
        }
      }
      out[y * w + x] = erode ? alle : eins;
    }
  }
  return out;
}

type Punkt = readonly [number, number];
function huelle(punkte: Punkt[]): Punkt[] {
  const p = [...punkte].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (p.length < 3) return p;
  const kreuz = (o: Punkt, a: Punkt, b: Punkt) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const unten: Punkt[] = [];
  for (const q of p) {
    while (unten.length >= 2 && kreuz(unten[unten.length - 2]!, unten[unten.length - 1]!, q) <= 0) unten.pop();
    unten.push(q);
  }
  const oben: Punkt[] = [];
  for (let i = p.length - 1; i >= 0; i--) {
    const q = p[i]!;
    while (oben.length >= 2 && kreuz(oben[oben.length - 2]!, oben[oben.length - 1]!, q) <= 0) oben.pop();
    oben.push(q);
  }
  unten.pop();
  oben.pop();
  return [...unten, ...oben];
}

function flaeche(h: Punkt[]): number {
  let s = 0;
  for (let i = 0; i < h.length; i++) {
    const a = h[i]!;
    const b = h[(i + 1) % h.length]!;
    s += a[0] * b[1] - b[0] * a[1];
  }
  return Math.abs(s) / 2;
}

function kleinstesRechteck(h: Punkt[]) {
  let best = { flaeche: Infinity, grad: 0, umin: 0, umax: 0, vmin: 0, vmax: 0 };
  const versuch = (grad: number) => {
    const r = (grad * Math.PI) / 180;
    const c = Math.cos(r);
    const s = Math.sin(r);
    let umin = Infinity;
    let umax = -Infinity;
    let vmin = Infinity;
    let vmax = -Infinity;
    for (const [x, y] of h) {
      const u = x * c + y * s;
      const v = -x * s + y * c;
      if (u < umin) umin = u;
      if (u > umax) umax = u;
      if (v < vmin) vmin = v;
      if (v > vmax) vmax = v;
    }
    const f = (umax - umin) * (vmax - vmin);
    if (f < best.flaeche) best = { flaeche: f, grad, umin, umax, vmin, vmax };
  };
  for (let g = 0; g < 90; g += 1) versuch(g);
  const grob = best.grad;
  for (let g = grob - 1; g <= grob + 1; g += 0.1) versuch(g);
  return best;
}

/**
 * @param daten RGBA-Bytes (wie ImageData.data), `w` mal `h` Punkte
 * @returns die Karte oder `null`, wenn keine sichere Fläche gefunden wurde
 */
export function erkenneKarte(daten: ArrayLike<number>, w: number, h: number): Erkannt | null {
  if (w < 16 || h < 16 || daten.length < w * h * 4) return null;
  // 1. Hintergrundfarbe aus dem Rand
  const ring = Math.max(2, Math.round(Math.min(w, h) * 0.03));
  const rs: number[] = [];
  const gs: number[] = [];
  const bs: number[] = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (x >= ring && y >= ring && x < w - ring && y < h - ring) {
        x = w - ring - 1;
        continue;
      }
      const i = (y * w + x) * 4;
      rs.push(daten[i]!);
      gs.push(daten[i + 1]!);
      bs.push(daten[i + 2]!);
    }
  }
  const br = median(rs);
  const bg = median(gs);
  const bb = median(bs);
  // 2. Abstand zum Hintergrund und Schwelle nach Otsu
  const dist = new Uint8Array(w * h);
  const hist = new Array<number>(256).fill(0);
  for (let i = 0; i < w * h; i++) {
    const d = Math.max(Math.abs(daten[i * 4]! - br), Math.abs(daten[i * 4 + 1]! - bg), Math.abs(daten[i * 4 + 2]! - bb));
    dist[i] = d;
    hist[d] = (hist[d] ?? 0) + 1;
  }
  const schwelle = Math.max(24, otsu(hist, w * h));
  let m: Uint8Array = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) m[i] = (dist[i] ?? 0) > schwelle ? 1 : 0;
  // 3. Rauschen weg (öffnen), dann grösste zusammenhängende Fläche
  m = morph(morph(m, w, h, true), w, h, false);
  const marke = new Int32Array(w * h);
  let besteMarke = 0;
  let besteGroesse = 0;
  let nr = 0;
  const stapel: number[] = [];
  for (let s = 0; s < w * h; s++) {
    if (!m[s] || marke[s]) continue;
    nr++;
    let groesse = 0;
    stapel.push(s);
    marke[s] = nr;
    while (stapel.length) {
      const p = stapel.pop()!;
      groesse++;
      const x = p % w;
      const y = (p - x) / w;
      if (x > 0 && m[p - 1] && !marke[p - 1]) (marke[p - 1] = nr), stapel.push(p - 1);
      if (x < w - 1 && m[p + 1] && !marke[p + 1]) (marke[p + 1] = nr), stapel.push(p + 1);
      if (y > 0 && m[p - w] && !marke[p - w]) (marke[p - w] = nr), stapel.push(p - w);
      if (y < h - 1 && m[p + w] && !marke[p + w]) (marke[p + w] = nr), stapel.push(p + w);
    }
    if (groesse > besteGroesse) {
      besteGroesse = groesse;
      besteMarke = nr;
    }
  }
  const anteil = besteGroesse / (w * h);
  if (besteMarke === 0 || anteil < 0.06 || anteil > 0.93) return null;
  // 4. Randpunkte, Hülle, kleinstes Rechteck
  const rand: Punkt[] = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const p = y * w + x;
      if (marke[p] !== besteMarke) continue;
      const innen = x > 0 && y > 0 && x < w - 1 && y < h - 1 && marke[p - 1] === besteMarke && marke[p + 1] === besteMarke && marke[p - w] === besteMarke && marke[p + w] === besteMarke;
      if (!innen) rand.push([x, y]);
    }
  }
  const hu = huelle(rand);
  if (hu.length < 4) return null;
  const r = kleinstesRechteck(hu);
  const du = r.umax - r.umin;
  const dv = r.vmax - r.vmin;
  const lang = Math.max(du, dv);
  const kurz = Math.min(du, dv);
  if (kurz < 4) return null;
  const verhaeltnis = lang / kurz;
  if (verhaeltnis < 1.25 || verhaeltnis > 2.0) return null;
  // Eine Karte ist (fast) ein Rechteck und keine zerfranste Fläche
  if (flaeche(hu) / (lang * kurz) < 0.88 || besteGroesse / flaeche(hu) < 0.7) return null;
  const rad = (r.grad * Math.PI) / 180;
  const um = (r.umin + r.umax) / 2;
  const vm = (r.vmin + r.vmax) / 2;
  const cx = um * Math.cos(rad) - vm * Math.sin(rad);
  const cy = um * Math.sin(rad) + vm * Math.cos(rad);
  let winkel = du >= dv ? r.grad : r.grad + 90;
  winkel = ((winkel + 90) % 180 + 180) % 180 - 90;
  if (winkel === -90) winkel = 90;
  return { cx, cy, laenge: lang, breite: kurz, winkel };
}
