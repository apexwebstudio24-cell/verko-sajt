// Pravi ceo sajt FK Verko i stavlja ga u folder dist/.
//
//   node build.mjs             ovo pokreće Netlify posle svake izmene u panelu
//   node build.mjs --pregled   isti sajt u folderu pregled/, radi i kad se otvori sa diska
//
// Nema instalacije ni dodatnih paketa, dovoljan je Node 18 ili noviji.

import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { esc, dimenzije, pocetak, slug, vezi } from './pomoc.mjs';
import { ucitaj } from './podaci.mjs';
import { strana, timovi } from './delovi.mjs';
import * as stranice from './stranice.mjs';

const KOREN = path.dirname(fileURLToPath(import.meta.url));
const PREGLED = process.argv.includes('--pregled');
const NETLIFY = process.env.NETLIFY === 'true' && !PREGLED;
const IZLAZ = path.join(KOREN, PREGLED ? 'pregled' : 'dist');
const ADRESA = (process.env.URL || 'https://fkverko.netlify.app').replace(/^http:/, 'https:').replace(/\/+$/, '');

const izvor = (f) => path.join(KOREN, f);
const fajlovi = fs.readdirSync(KOREN);
const upisi = (put, sadrzaj) => { const f = path.join(IZLAZ, put); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, sadrzaj); };
const kopiraj = (od, put) => upisi(put, fs.readFileSync(izvor(od)));
const otisak = (b) => createHash('sha256').update(b).digest('hex').slice(0, 8);

fs.rmSync(IZLAZ, { recursive: true, force: true });
fs.rmSync(izvor('funkcije'), { recursive: true, force: true });

let podaci;
try { podaci = ucitaj(KOREN); } catch (e) { console.error(`\n${e.message}\n`); process.exit(1); }
const upozorenja = podaci.upozorenja;

/* ---------- slova, slike, stil i skripta: u imenu nose otisak sadržaja, pa se keširaju zauvek ---------- */

const naSajtu = new Map();
function sredstvo(ime) {
  if (naSajtu.has(ime)) return naSajtu.get(ime);
  let b = fs.readFileSync(izvor(ime));
  if (ime === 'stil.css') b = Buffer.from(String(b).replace(/url\("([^"]+)"\)/g, (_, f) => `url("..${sredstvo(f)}")`));
  const { name, ext } = path.parse(ime);
  const folder = ext === '.woff2' ? 'fontovi' : ['.css', '.js'].includes(ext) ? 'kod' : 'slike';
  const put = `/${folder}/${name}.${otisak(b)}${ext}`;
  upisi(put, b);
  naSajtu.set(ime, put);
  return put;
}

const BEZ_OTISKA = /^(favicon.*|og-image\.jpg|site\.webmanifest|raspored\.ics)$/;
const mere = new Map();
const mera = (ime) => { if (!mere.has(ime)) mere.set(ime, dimenzije(izvor(ime))); return mere.get(ime); };

/** Slika koja ne postoji u projektu ne sme da ostavi polomljeno mesto na strani. */
function proveriSliku(put, gdeJe) {
  if (!put || /^https?:/.test(put)) return put;
  if (!/\.(jpe?g|png|webp|avif|gif|svg)$/i.test(put)) { upozorenja.push(`${gdeJe}: ${put} nije slika koju svi pregledači umeju da prikažu (treba JPG ili PNG), pa je izostavljena.`); return ''; }
  if (fs.existsSync(izvor(decodeURIComponent(put)))) return put;
  upozorenja.push(`${gdeJe}: slika ${put} ne postoji, pa je izostavljena.`);
  return '';
}
for (const i of podaci.igraci) i.slika = proveriSliku(i.slika, i.ime);
for (const v of podaci.vesti) v.slika = proveriSliku(v.slika, v.naslov);
for (const x of podaci.sponzori) x.logo = proveriSliku(x.logo, x.naziv);
podaci.galerija = podaci.galerija.filter((x) => proveriSliku(x.slika, 'Galerija'));

/** Gotove manje verzije slike: slika-ekipa.jpg ima slika-ekipa-800.webp, -1400 i -2200.
    Uz „plava“ traži verziju u kojoj su samo naši igrači u boji: slika-ekipa-plava-1000.webp i -2200. */
function verzije(put, plava = false) {
  const name = path.parse(put).name + (plava ? '-plava' : '');
  return fajlovi.map((f) => new RegExp(`^${name}-(\\d+)\\.webp$`).exec(f)).filter(Boolean)
    .map((n) => ({ ime: n[0], w: +n[1] })).sort((a, b) => a.w - b.w);
}

/* ---------- ono što šabloni dobijaju ---------- */

function sajt(put) {
  const dubina = put.split('/').length - 2;
  const doKorena = '../'.repeat(dubina) || './';
  const rel = (p) => (PREGLED ? doKorena + p.replace(/^\//, '') : p);
  const s = {
    p: podaci, adresa: ADRESA, pregled: PREGLED, godina: new Date().getFullYear(),
    u: (p) => (PREGLED ? `${doKorena}${p.replace(/^\//, '')}${p.endsWith('/') ? 'index.html' : ''}` : p),
    ima: (p) => Boolean(proveriSliku(p, `Strana ${put}`)),
    f: (ime) => rel(BEZ_OTISKA.test(ime) ? `/${ime}` : sredstvo(ime)),
    omer: (p) => { const m = mera(decodeURIComponent(p)); return m ? Math.round((m.w / m.h) * 1000) / 1000 : 1.5; },
    puna: (p) => {
      if (/^https?:/.test(p)) return esc(p);
      const v = verzije(p);
      if (v.length) return s.f(v.at(-1).ime);
      return NETLIFY ? cdn(p, Math.min(2000, mera(decodeURIComponent(p))?.w ?? 2000)) : rel(esc(p));
    },
    slika(p, { alt = '', sizes = '100vw', klasa = '', prioritet = false, plava = false } = {}) {
      const osnovno = `alt="${esc(alt)}"${klasa ? ` class="${klasa}"` : ''}${prioritet ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async"`;
      if (/^https?:/.test(p)) return `<img src="${esc(p)}" ${osnovno}>`;
      const plave = plava ? verzije(p, true) : [], v = plave.length ? plave : verzije(p);
      const m = mera(plave.length ? plave.at(-1).ime : decodeURIComponent(p)), wh = m ? ` width="${m.w}" height="${m.h}"` : '';
      if (v.length) {
        const srednja = v[Math.min(1, v.length - 1)];
        return `<img src="${s.f(srednja.ime)}" srcset="${v.map((x) => `${s.f(x.ime)} ${x.w}w`).join(', ')}" sizes="${sizes}"${wh} ${osnovno}>`;
      }
      if (NETLIFY && /\.(jpe?g|png|webp|avif)$/i.test(p)) {
        const sirine = [480, 900, 1500].filter((w) => !m || w < m.w); if (!sirine.length) sirine.push(m.w);
        return `<img src="${cdn(p, sirine[Math.min(1, sirine.length - 1)])}" srcset="${sirine.map((w) => `${cdn(p, w)} ${w}w`).join(', ')}" sizes="${sizes}"${wh} ${osnovno}>`;
      }
      return `<img src="${rel(esc(p))}"${wh} ${osnovno}>`;
    },
    grb: (verzija, sirina) => `<img class="grb" src="${s.f(`grb-${verzija}.webp`)}" width="${sirina}" height="${Math.round((sirina * 1430) / 1086)}" alt="">`,
  };
  return s;
}
/** Slike dodate kroz panel Netlify sam smanjuje, pa može da se ubaci i velika fotografija sa telefona. */
const cdn = (p, w) => `/.netlify/images?url=${encodeURIComponent(p)}&amp;w=${w}&amp;q=72`;

/* ---------- pisanje strana ---------- */

const mapaSajta = [];
function napisi(put, napravi) {
  const s = sajt(put), x = napravi(s);
  let html = vezi(strana(s, { ...x, put }));
  if (PREGLED) html = html.replace(/href="(\/[^"/][^"]*|\/)"/g, (_, p) => `href="${s.u(p)}"`); // linkovi iz teksta vesti
  upisi(put.endsWith('/') ? `${put}index.html` : put, html);
  if (x.indeks !== false) mapaSajta.push(put);
}

napisi('/', stranice.pocetna);
napisi('/klub/', stranice.klub);
napisi('/tim/', stranice.ekipa);
for (const i of podaci.igraci) napisi(`/tim/${i.slug}/`, (s) => stranice.profil(s, i));
napisi('/utakmice/', stranice.utakmice);
napisi('/tabela/', stranice.tabelaStrana);
napisi('/vesti/', stranice.vesti);
for (const v of podaci.vesti) napisi(`/vesti/${v.slug}/`, (s) => stranice.vest(s, v));
napisi('/galerija/', stranice.galerija);
napisi('/kontakt/', stranice.kontakt);
napisi('/404.html', stranice.nemaStrane);

/* ---------- kalendar sa utakmicama kojima se zna termin ---------- */

const zaKalendar = podaci.raspored.filter((m) => m.d && m.sat);
if (zaKalendar.length) {
  const utc = (ms) => new Date(ms).toISOString().replace(/[-:]|\.\d{3}/g, '');
  const t = (x) => String(x).replace(/([,;\\])/g, '\\$1');
  upisi('raspored.ics', ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//FK Verko//Raspored//SR', 'X-WR-CALNAME:FK Verko', ...zaKalendar.flatMap((m) => {
    const { ms } = pocetak(m.d, m.sat);
    return ['BEGIN:VEVENT', `UID:${m.d.iso}-${slug(timovi(m))}@fk-verko`, `DTSTAMP:${utc(Date.now())}`, `DTSTART:${utc(ms)}`, `DTEND:${utc(ms + 2 * 3600e3)}`,
      `SUMMARY:${t(timovi(m))}`, ...(m.mesto ? [`LOCATION:${t(m.mesto)}`] : []), 'END:VEVENT'];
  }), 'END:VCALENDAR', ''].join('\r\n'));
}

/* ---------- ostali fajlovi ---------- */

for (const f of fajlovi) {
  if (/^(favicon.*\.(png|ico)|og-image\.jpg)$/.test(f)) kopiraj(f, f);
  if (/^slika-.*\.(jpe?g|png)$/.test(f)) kopiraj(f, f); // da ih panel prikaže u pregledu
}
if (fs.existsSync(izvor('images'))) fs.cpSync(izvor('images'), path.join(IZLAZ, 'images'), { recursive: true });

upisi('site.webmanifest', JSON.stringify({
  name: 'FK Verko', short_name: 'FK Verko', lang: 'sr-Latn', start_url: PREGLED ? './index.html' : '/', display: 'browser', background_color: '#020d33', theme_color: '#020d33',
  icons: [192, 512].map((n) => ({ src: `favicon-${n}.png`, sizes: `${n}x${n}`, type: 'image/png' })),
}, null, 2));

// Google potvrda preko datoteke: u panelu piše samo njeno ime, google….html
const googleDatoteka = /^google[0-9a-f]{8,}\.html$/.test(podaci.klub.googleDatoteka) ? podaci.klub.googleDatoteka : '';
if (googleDatoteka && !PREGLED) upisi(googleDatoteka, `google-site-verification: ${googleDatoteka}`);

if (!PREGLED) {
  kopiraj('admin.html', 'admin/index.html');
  kopiraj('panel.js', 'admin/panel.js');
  let panel = fs.readFileSync(izvor('config.yml'), 'utf8').replace(/https:\/\/fkverko\.netlify\.app/g, ADRESA);
  if (process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET) { // prijava preko prijava.mjs, umesto one ugrađene u Netlify
    panel = panel.replace(/^( {2}branch: .*)$/m, `$1\n  base_url: ${ADRESA}\n  auth_endpoint: oauth/auth`);
    fs.mkdirSync(izvor('funkcije'));
    fs.copyFileSync(izvor('prijava.mjs'), izvor('funkcije/prijava.mjs'));
  }
  upisi('admin/config.yml', panel);
  upisi('robots.txt', `User-agent: *\nDisallow: /admin/\n\nSitemap: ${ADRESA}/sitemap.xml\n`);
  upisi('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${mapaSajta.map((p) => `  <url><loc>${ADRESA}${p}</loc></url>`).join('\n')}\n</urlset>\n`);
}

console.log(`FK Verko: napravljeno ${mapaSajta.length + 1} strana u ${path.basename(IZLAZ)}/ (${podaci.igraci.length} igrača, ${podaci.rezultati.length} rezultata, ${podaci.vesti.length} vesti).`);
if (upozorenja.length) console.log(`Obrati pažnju:\n - ${upozorenja.join('\n - ')}`);
