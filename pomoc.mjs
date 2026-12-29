// Male funkcije koje koriste svi ostali fajlovi: tekst, datumi, množina, dimenzije slika.

import fs from 'node:fs';

/* ---------- tekst ---------- */

const ZNACI = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (z) => ZNACI[z]);

export const veliko = (t) => t.charAt(0).toUpperCase() + t.slice(1);
export const spoji = (niz) => niz.filter(Boolean).join('');

const BEZ_KVACICA = { č: 'c', ć: 'c', š: 's', ž: 'z', đ: 'dj', Č: 'c', Ć: 'c', Š: 's', Ž: 'z', Đ: 'dj' };
export const bezKvacica = (t) => String(t ?? '').replace(/[čćšžđČĆŠŽĐ]/g, (z) => BEZ_KVACICA[z]).toLowerCase();

export const slug = (t) =>
  bezKvacica(t).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80) || 'bez-naslova';

/** množina(5, 'gol', 'gola', 'golova') -> 'golova' */
export function mnozina(n, jedan, dva, pet) {
  const d = Math.abs(n) % 10, s = Math.abs(n) % 100;
  if (d === 1 && s !== 11) return jedan;
  if (d >= 2 && d <= 4 && (s < 12 || s > 14)) return dva;
  return pet;
}
export const golova = (n) => `${n} ${mnozina(n, 'gol', 'gola', 'golova')}`;
export const bodova = (n) => `${n} ${mnozina(n, 'bod', 'boda', 'bodova')}`;

/** Redni broj i reč iza njega ostaju u istom redu („13. kola“, „12. mestu“), a reč od jednog slova ne ostaje sama na kraju reda. */
export const vezi = (html) => html.replace(/(<(script|title|style)[\s\S]*?<\/\2>)|>([^<]+)(?=<)/g, (sve, preskoci, _, t) =>
  (preskoci ? sve : `>${t.replace(/(\d\.) (?=[a-zčćšžđ])/g, '$1\u00a0').replace(/(^|[\s(„])([uiaoskUIAOSK]) (?=[\p{L}\d„])/gu, '$1$2\u00a0')}`));

/** Skraćuje tekst na celu reč, za opise u pretrazi. */
export function skrati(t, max = 155) {
  const cist = String(t ?? '').replace(/\s+/g, ' ').trim();
  if (cist.length <= max) return cist;
  return cist.slice(0, max - 1).replace(/\s+\S*$/, '').replace(/[,;:.]+$/, '') + '…';
}

/* ---------- datumi ---------- */

const MESECI = ['januar', 'februar', 'mart', 'april', 'maj', 'jun', 'jul', 'avgust', 'septembar', 'oktobar', 'novembar', 'decembar'];
const DANI = ['nedelja', 'ponedeljak', 'utorak', 'sreda', 'četvrtak', 'petak', 'subota'];

/** '15.11.2026.' -> { g, m, d, iso }, a za prazan ili pogrešan datum null. */
export function datum(t) {
  const n = /^\s*(\d{1,2})\s*\.\s*(\d{1,2})\s*\.\s*(\d{4})\s*\.?\s*$/.exec(String(t ?? ''));
  if (!n) return null;
  const d = +n[1], m = +n[2], g = +n[3];
  const proba = new Date(Date.UTC(g, m - 1, d));
  if (proba.getUTCMonth() !== m - 1 || proba.getUTCDate() !== d) return null;
  return { g, m, d, iso: `${g}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`, dan: DANI[proba.getUTCDay()] };
}
export const mesec = (x) => MESECI[x.m - 1];
export const danMesec = (x) => `${x.d}. ${mesec(x)}`;
export const punDatum = (x) => `${x.d}. ${mesec(x)} ${x.g}.`;
/** Ispred zareza se tačka iza godine ne piše: 15. novembar 2026, 13. kolo */
export const punDatumZarez = (x) => punDatum(x).slice(0, -1);

/** '14:00', '14.00', '14 h' -> '14:00' */
export function vreme(t) {
  const n = /^\s*(\d{1,2})\s*(?:[:.]\s*(\d{2}))?\s*h?\s*$/i.exec(String(t ?? ''));
  if (!n || +n[1] > 23 || +(n[2] ?? 0) > 59) return '';
  return `${n[1].padStart(2, '0')}:${n[2] ?? '00'}`;
}

/** ISO vreme početka u Srbiji, sa ispravnim letnjim ili zimskim pomakom. */
export function pocetak(x, sat) {
  const [h, min] = sat.split(':').map(Number);
  const utc = Date.UTC(x.g, x.m - 1, x.d, h, min);
  const deo = new Intl.DateTimeFormat('en-US', { timeZone: 'Europe/Belgrade', timeZoneName: 'longOffset' })
    .formatToParts(new Date(utc)).find((p) => p.type === 'timeZoneName').value;
  const pomak = deo.replace('GMT', '') || '+00:00';
  const s = pomak[0] === '-' ? -1 : 1, [ph, pm] = pomak.slice(1).split(':').map(Number);
  return { iso: `${x.iso}T${sat}:00${pomak}`, ms: utc - s * (ph * 60 + pm) * 60000 };
}

/* ---------- jednostavan Markdown za tekst vesti ---------- */

const uRedu = (t) => esc(t)
  .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+|\/[^\s)]*|mailto:[^\s)]+)\)/g, '<a href="$2">$1</a>')
  .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
  .replace(/(^|[^*\w])[*_]([^*_]+)[*_](?!\w)/g, '$1<em>$2</em>')
  .replace(/\\\n|\n/g, '<br>');

/** slika(putanja, opis) vraća HTML za sliku iz teksta; bez nje se slike izostavljaju. */
export function tekst(t, slika = () => '') {
  return String(t ?? '').replace(/\r/g, '').trim().split(/\n{2,}/).filter(Boolean).map((b) => {
    const s = /^!\[([^\]]*)\]\(\s*([^\s)]+)(?:\s+"[^"]*")?\s*\)$/.exec(b.trim());
    if (s) return slika(s[2], s[1]);
    if (/^#{1,6}\s/.test(b)) return `<h2>${uRedu(b.replace(/^#{1,6}\s+/, ''))}</h2>`;
    if (/^>\s?/.test(b)) return `<blockquote><p>${uRedu(b.replace(/^>\s?/gm, ''))}</p></blockquote>`;
    if (/^[-*+]\s/.test(b)) return `<ul>${b.split(/\n(?=[-*+]\s)/).map((r) => `<li>${uRedu(r.replace(/^[-*+]\s+/, ''))}</li>`).join('')}</ul>`;
    if (/^\d+\.\s/.test(b)) return `<ol>${b.split(/\n(?=\d+\.\s)/).map((r) => `<li>${uRedu(r.replace(/^\d+\.\s+/, ''))}</li>`).join('')}</ol>`;
    return `<p>${uRedu(b)}</p>`;
  }).join('\n');
}
export const samoTekst = (t) => String(t ?? '').replace(/!\[[^\]]*\]\([^)]*\)/g, '')
  .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/[*_#>`\\]/g, '').replace(/\s+/g, ' ').trim();

/* ---------- dimenzije slike (jpg, png, webp), da se strana ne pomera dok se slike učitavaju ---------- */

export function dimenzije(put) {
  let b;
  try { b = fs.readFileSync(put); } catch { return null; }
  if (b.length < 30) return null;
  if (b.readUInt32BE(0) === 0x89504e47) return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
  if (b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP') {
    const v = b.toString('latin1', 12, 16);
    if (v === 'VP8X') return { w: 1 + b.readUIntLE(24, 3), h: 1 + b.readUIntLE(27, 3) };
    if (v === 'VP8 ') return { w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff };
    if (v === 'VP8L') { const x = b.readUInt32LE(21); return { w: (x & 0x3fff) + 1, h: ((x >> 14) & 0x3fff) + 1 }; }
    return null;
  }
  if (b.readUInt16BE(0) !== 0xffd8) return null;
  let i = 2, okrenuta = false;
  while (i + 9 < b.length) {
    if (b[i] !== 0xff) { i++; continue; }
    const vrsta = b[i + 1];
    if (vrsta === 0xff) { i++; continue; }
    if (vrsta === 0xd8 || (vrsta >= 0xd0 && vrsta <= 0xd7) || vrsta === 0x01) { i += 2; continue; }
    const duzina = b.readUInt16BE(i + 2);
    if (vrsta === 0xe1 && b.toString('latin1', i + 4, i + 8) === 'Exif') okrenuta = exifOkrenuta(b, i + 10, i + 2 + duzina);
    if (vrsta >= 0xc0 && vrsta <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(vrsta)) {
      const h = b.readUInt16BE(i + 5), w = b.readUInt16BE(i + 7);
      return okrenuta ? { w: h, h: w } : { w, h };
    }
    i += 2 + duzina;
  }
  return null;
}

/** Telefon često snimi sliku položeno i samo upiše da je treba okrenuti. */
function exifOkrenuta(b, pocetakTiff, kraj) {
  try {
    const mali = b.toString('latin1', pocetakTiff, pocetakTiff + 2) === 'II';
    const u16 = (p) => (mali ? b.readUInt16LE(p) : b.readUInt16BE(p));
    const u32 = (p) => (mali ? b.readUInt32LE(p) : b.readUInt32BE(p));
    const ifd = pocetakTiff + u32(pocetakTiff + 4), n = u16(ifd);
    for (let k = 0; k < n && ifd + 2 + k * 12 + 12 <= kraj; k++) {
      const p = ifd + 2 + k * 12;
      if (u16(p) === 0x0112) return u16(p + 8) >= 5;
    }
  } catch { /* bez podatka o orijentaciji */ }
  return false;
}
