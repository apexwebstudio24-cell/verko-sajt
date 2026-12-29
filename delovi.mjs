// Delovi koji se ponavljaju na više strana: okvir strane, zaglavlje, podnožje, dres i kartica igrača,
// grbovi, utakmica, tabela, vest, sponzori.

import { esc, danMesec, punDatum, golova, mnozina } from './pomoc.mjs';
import { jeVerko, KLUB } from './podaci.mjs';

export const ISHOD = { pobeda: 'Pobeda', nereseno: 'Nerešeno', poraz: 'Poraz' };

/* ---------- grbovi ---------- */

const inicijali = (ime) => {
  const reci = ime.replace(/[^\p{L}\s-]/gu, ' ').split(/[\s-]+/).filter(Boolean);
  return (reci.length > 1 ? reci.slice(0, 2).map((x) => x[0]).join('') : (reci[0] ?? ime).slice(0, 2)).toUpperCase();
};
/** Naš grb, a za ostale klubove neutralan štit sa početnim slovima. */
export const znak = (s, ime) => (jeVerko(ime) ? s.grb(200, 76)
  : `<svg class="stit" viewBox="0 0 76 100" aria-hidden="true" focusable="false"><path d="M5 13 38 4l33 9v45c0 18-15 29-33 38C20 87 5 76 5 58Z"/><text x="38" y="58" text-anchor="middle">${esc(inicijali(ime))}</text></svg>`);

/* ---------- dres i kartica igrača ---------- */

// Širina svakog slova u našim slovima za naslove (u stotim delovima veličine), latinica pa ćirilica.
// Iz toga se računa veličina kojom prezime na profilu tačno popuni red.
const SLOVA = {
  A: [75, 75], B: [75, 73], C: [78, 86], Č: [78, 78], Ć: [78, 93], D: [80, 84], Đ: [80, 90], E: [67, 67], F: [65, 105], G: [79, 61], H: [83, 72], I: [34, 84],
  J: [66, 66], K: [75, 74], L: [61, 84], M: [103, 103], N: [80, 83], O: [84, 84], P: [72, 83], R: [74, 72], S: [72, 77], Š: [72, 117], T: [68, 68], U: [79, 75],
  V: [74, 75], Z: [65, 74], Ž: [65, 111], a: [69, 69], b: [72, 73], c: [67, 73], č: [67, 65], ć: [67, 69], d: [72, 72], đ: [72, 69], e: [68, 67], f: [39, 98],
  g: [72, 53], h: [70, 61], i: [30, 71], j: [32, 32], k: [66, 67], l: [30, 69], m: [109, 87], n: [70, 70], o: [72, 72], p: [72, 70], r: [43, 72], s: [64, 67],
  š: [64, 103], t: [41, 61], u: [70, 61], v: [60, 67], z: [60, 64], ž: [60, 100], ' ': [25, 25], '-': [35, 35],
};
const DVOSLOVI = { Lj: 115, Nj: 118, Dž: 83, lj: 102, nj: 101, dž: 70 };
const RAZMAK = 2.2; // koliko su slova u naslovima zbijena
const sirine = (rec) => {
  const zbir = (niz) => niz.reduce((a, b) => a + b - RAZMAK, 0);
  return [zbir([...rec].map((z) => SLOVA[z]?.[0] ?? 75)),
    zbir((rec.match(/[Ll][Jj]|[Nn][Jj]|[Dd][Žž]|./gu) ?? []).map((z) => DVOSLOVI[z[0] + z.slice(1).toLowerCase()] ?? SLOVA[z]?.[1] ?? 80))];
};
export function popuni(rec) {
  const [lat, cir] = sirine(rec).map((x) => Math.round(1e5 / x) / 10);
  return `--lat:${lat};--cir:${cir}`;
}
/** Širina najduže reči u imenu, da se na uskoj kartici ne prelomi usred reči. */
const najduza = (ime) => Math.round(Math.max(...ime.split(/[\s-]+/).flatMap(sirine)) * 0.95) / 100;
export const prelaz = (i) => `view-transition-name:igrac-${i.slug}`;

/** Dres s leđa kao pravi: prezime, broj i Suvo Selo. Golmani imaju svoj, zeleni ili narandžasti. Dok se broj ne upiše u panelu, na njegovom mestu je grb. */
export function dres(s, i) {
  const t = i.prezime.toUpperCase(), sirina = Math.max(...sirine(t)); // da stane i kad se prebaci na ćirilicu
  return `<svg class="dres${i.dres === 'dres.webp' ? '' : ' dres-golman'}" viewBox="0 0 450 466" aria-hidden="true" focusable="false"><image href="${s.f(i.dres)}" width="450" height="466"/>
<text x="225" y="104" text-anchor="middle" font-size="${Math.round(Math.min(38, 25500 / sirina) * 10) / 10}">${esc(t)}</text>${i.broj !== null
    ? `<text class="dres-broj" x="225" y="${i.broj > 9 ? 246 : 248}" text-anchor="middle">${i.broj}</text>` : `<image href="${s.f('grb-200.webp')}" x="177" y="124" width="96" height="126"/>`}
<text class="dres-selo" x="225" y="291" text-anchor="middle">СУВО СЕЛО</text></svg>`;
}

export function karticaIgraca(s, i) {
  return `<li class="igrac" data-linija="${i.linija}"><a${i.slika ? ' class="sa-slikom"' : ''} href="${s.u(`/tim/${i.slug}/`)}" style="--rec:${najduza(i.ime)};${prelaz(i)}">
${i.slika ? `${s.slika(i.slika, { alt: '', sizes: '(min-width: 900px) 240px, 46vw' })}${i.broj !== null ? `<span class="igrac-broj"><span class="skriveno">Broj </span>${i.broj}</span>` : ''}` : `${dres(s, i)}${i.broj !== null ? `<span class="skriveno">Broj ${i.broj}</span>` : ''}`}
<span class="igrac-ime">${esc(i.ime)}</span> <span class="igrac-uloga">${esc(i.pozicija)}</span>${i.golovi ? ` <span class="igrac-golovi">${golova(i.golovi)}</span>` : ''}
</a></li>`;
}

/* ---------- teren sa zonama u kojima igrač igra ---------- */

export const teren = (zone) => `<svg class="teren" viewBox="-2 -2 109 72" aria-hidden="true" focusable="false">
${zone.map(([x, y, w, h]) => `<rect class="zona" x="${x}" y="${y}" width="${w}" height="${h}" rx="3"/>`).join('')}
<path d="M0 0h105v68H0zM52.5 0v68M0 13.8h16.5v40.4H0M105 13.8H88.5v40.4H105M0 24.8h5.5v18.4H0M105 24.8h-5.5v18.4h5.5M16.5 26.7a9.15 9.15 0 0 1 0 14.6M88.5 26.7a9.15 9.15 0 0 0 0 14.6M43.35 34a9.15 9.15 0 1 0 18.3 0a9.15 9.15 0 1 0-18.3 0"/></svg>`;

/* ---------- utakmice ---------- */

export const timovi = (m) => `${m.domacin} – ${m.gost}`;

/** Dva grba sa imenima, a između rezultat ili „vs“. */
export const par = (s, m, sredina) => `<p class="par"><span>${znak(s, m.domacin)}${esc(m.domacin)}</span> <b>${sredina}</b> <span>${znak(s, m.gost)}${esc(m.gost)}</span></p>`;

const redTima = (s, ime, golovi, nas) => `<p class="utakmica-tim${nas ? ' nas' : ''}">${znak(s, ime)}<span>${esc(ime)}</span> <b>${golovi}</b></p>`;
export const redUtakmice = (s, m) => `<li class="utakmica" id="${m.id}" data-gde="${m.kodKuce ? 'kuca' : 'gosti'}" data-ishod="${m.ishod}" data-golovi="${m.nasi}:${m.njihovi}">
<p class="utakmica-kad">${[m.d ? `<time datetime="${m.d.iso}">${danMesec(m.d)}</time>` : '', m.kolo ? `${m.kolo}. kolo` : ''].filter(Boolean).join(', ')}</p><p class="ishod ishod-${m.ishod}">${ISHOD[m.ishod]}</p>
${redTima(s, m.domacin, m.gd, m.kodKuce)}${redTima(s, m.gost, m.gg, !m.kodKuce)}
${m.strelci ? `<p class="utakmica-strelci">Strelci za ${KLUB}: ${esc(m.strelci)}</p>` : ''}</li>`;

/** Kad je termin poznat, piše kad se igra; dok nije, piše da nije objavljen. */
export function termin(m) {
  if (!m.d) return 'termin još nije objavljen';
  return `${m.d.dan} ${punDatum(m.d)}${m.sat ? ` u ${m.sat}` : ''}`;
}

/* ---------- tabela i strelci ---------- */

export function tabela(s, redovi, { opis, kratka = false }) {
  const razlika = (n) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0');
  const sire = (t) => (kratka ? '' : t);
  return `<table class="tabela${kratka ? '' : ' tabela-cela'}">
<caption class="skriveno">${esc(opis)}</caption>
<thead><tr><th scope="col"><span class="skriveno">Mesto</span></th><th scope="col" class="klub">Klub</th><th scope="col"><abbr title="Odigrano utakmica">Ut</abbr></th>${sire('<th scope="col" class="sire"><abbr title="Pobede">P</abbr></th><th scope="col" class="sire"><abbr title="Nerešeno">N</abbr></th><th scope="col" class="sire"><abbr title="Izgubljeno">I</abbr></th><th scope="col" class="sire">Golovi</th>')}<th scope="col"><abbr title="Gol-razlika">GR</abbr></th><th scope="col"><abbr title="Bodovi">Bod</abbr></th></tr></thead>
<tbody>${redovi.map((x) => `<tr${x.nas ? ' class="nas"' : ''}><td>${x.mesto}</td><th scope="row" class="klub"><span>${znak(s, x.klub)}<span>${esc(x.klub)}${sire(`<small>${x.pobede} P, ${x.nereseno} N, ${x.porazi} I</small>`)}</span></span></th><td>${x.odigrano}</td>${sire(`<td class="sire">${x.pobede}</td><td class="sire">${x.nereseno}</td><td class="sire">${x.porazi}</td><td class="sire">${x.dati}:${x.primljeni}</td>`)}<td>${razlika(x.razlika)}</td><td><b>${x.bodovi}</b></td></tr>`).join('\n')}</tbody></table>`;
}

export const strelciLista = (s, lista) => `<ol class="strelci">${lista.map((i) => `<li><a href="${s.u(`/tim/${i.slug}/`)}" style="--u:${Math.round((i.golovi / lista[0].golovi) * 100)}%"><span>${esc(i.ime)}</span> <b>${i.golovi}<span class="skriveno"> ${mnozina(i.golovi, 'gol', 'gola', 'golova')}</span></b></a></li>`).join('')}</ol>`;

/* ---------- vesti ---------- */

const dana = (v) => (v.d ? `<time datetime="${v.d.iso}">${punDatum(v.d)}</time>` : '');

/** Velika vest: naslov stoji preko fotografije. */
export const vestVelika = (s, v, { nivo = 'h3', prioritet = false } = {}) => `<article class="vest-velika${v.slika ? '' : ' bez-slike'}"><a href="${s.u(`/vesti/${v.slug}/`)}">
${v.slika ? s.slika(v.slika, { alt: v.opisSlike, sizes: '(min-width: 900px) 62vw, 100vw', plava: true, prioritet }) : ''}<div><${nivo}>${esc(v.naslov)}</${nivo}>${dana(v)}</div></a></article>`;

export const vestMala = (s, v, { nivo = 'h3' } = {}) => `<li class="vest${v.slika ? '' : ' bez-slike'}"><a href="${s.u(`/vesti/${v.slug}/`)}">
${v.slika ? s.slika(v.slika, { alt: v.opisSlike, sizes: '(min-width: 900px) 34vw, (min-width: 640px) 46vw, 256px', plava: true }) : ''}<div><${nivo}>${esc(v.naslov)}</${nivo}>${dana(v)}</div></a></li>`;

/* ---------- sponzori ---------- */

export function sponzori(s) {
  const { sponzori: lista, klub } = s.p;
  const poziv = klub.instagram
    ? `<a class="dugme belo" href="${esc(klub.instagram)}">Piši nam na Instagram</a>` : `<a class="dugme belo" href="${s.u('/kontakt/')}">Javi se klubu</a>`;
  return `<section class="sponzori" id="sponzori" aria-labelledby="sponzori-naslov"><div class="okvir">
<div><h2 id="sponzori-naslov">${lista.length ? 'Uz Verko su' : 'Budi uz Verko'}</h2><p>${lista.length ? 'Hvala svima koji pomažu klubu. Ima mesta za još.' : 'Mesto za sponzora je slobodno. Tvoj logo može da stoji ovde, na svakoj strani sajta.'}</p></div>${poziv}
${lista.length ? `<ul class="sponzori-lista">${lista.map((x) => {
    const sadrzaj = x.logo ? s.slika(x.logo, { alt: x.naziv, sizes: '240px' }) : `<span>${esc(x.naziv)}</span>`;
    return `<li>${x.link ? `<a href="${esc(x.link)}" rel="sponsored noopener">${sadrzaj}</a>` : sadrzaj}</li>`;
  }).join('')}</ul>` : ''}
</div></section>`;
}

/* ---------- okvir strane ---------- */

const MENI = [
  ['/klub/', 'Klub'], ['/tim/', 'Ekipa'], ['/utakmice/', 'Utakmice'], ['/tabela/', 'Tabela'],
  ['/vesti/', 'Vesti'], ['/galerija/', 'Galerija'], ['/kontakt/', 'Kontakt'],
];
const aktivna = (put, link) => (put === link ? ' aria-current="page"' : put.startsWith(link) ? ' aria-current="true"' : '');
const stavke = (s, put) => MENI.map(([l, n]) => `<li><a href="${s.u(l)}"${aktivna(put, l)}>${n}</a></li>`).join('');
export const nalog = (link) => `@${link.replace(/[?#].*$/, '').replace(/\/+$/, '').split('/').pop()}`;

/** Zaglavlje strane: naslov preko fotografije, a bez nje na plavoj površini sa grbom u pozadini. */
export const vrh = (naslov, { opis = '', klasa = '', foto = '', pre = '' } = {}) => `<header class="vrh${foto ? ' vrh-foto' : ''}${klasa ? ` ${klasa}` : ''}">
${foto}<div class="okvir">${pre}<h1>${naslov}</h1>${opis ? `<p class="vrh-opis">${opis}</p>` : ''}</div></header>`;

const IKS = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" aria-hidden="true"><path d="M4 4l16 16M20 4 4 20"/></svg>';

export function strana(s, { put, naslov, opis, telo, slikaOG = '/og-image.jpg', tip = 'website', jsonld = [], indeks = true, klasa = '' }) {
  const { klub } = s.p;
  const puna = (p) => (/^https?:/.test(p) ? p : s.adresa + p);
  const ld = jsonld.map((x) => `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', ...x }).replace(/</g, '\\u003c')}</script>`).join('\n');
  return `<!DOCTYPE html>
<html lang="sr-Latn">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(naslov)}</title>${s.pregled && put === '/' ? '\n<meta name="claude:search" content="Pregled sajta fudbalskog kluba FK Verko iz Suvog Sela pre objavljivanja. Ima početnu stranu, klub, ekipu sa profilima igrača, utakmice, tabelu, vesti, galeriju i kontakt. Velike fotografije u plavoj boji grba, na kojima su samo igrači Verka u punoj boji.">' : ''}
<meta name="description" content="${esc(opis)}">
${indeks && !s.pregled ? `<link rel="canonical" href="${esc(s.adresa + put)}">` : '<meta name="robots" content="noindex">'}
${klub.google && put === '/' && !s.pregled ? `<meta name="google-site-verification" content="${esc(klub.google)}">\n` : ''}<meta name="theme-color" content="#020d33">
<link rel="icon" href="${s.f('favicon.ico')}" sizes="any">
<link rel="icon" type="image/png" sizes="32x32" href="${s.f('favicon-32.png')}">
<link rel="apple-touch-icon" href="${s.f('favicon-180.png')}">
${s.pregled ? '' : `<link rel="manifest" href="${s.f('site.webmanifest')}">`}
<link rel="preload" as="font" type="font/woff2" href="${s.f('font-latinica.woff2')}" crossorigin>
<link rel="preload" as="font" type="font/woff2" href="${s.f('font-kvacice.woff2')}" crossorigin>
<link rel="stylesheet" href="${s.f('stil.css')}">
<meta property="og:site_name" content="FK Verko">
<meta property="og:locale" content="sr_RS">
<meta property="og:type" content="${tip}">
<meta property="og:title" content="${esc(naslov)}">
<meta property="og:description" content="${esc(opis)}">
<meta property="og:url" content="${esc(s.adresa + put)}">
<meta property="og:image" content="${esc(puna(slikaOG))}">
${slikaOG === '/og-image.jpg' ? '<meta property="og:image:width" content="1200">\n<meta property="og:image:height" content="630">\n<meta property="og:image:alt" content="FK Verko, ponos Suvog Sela. Aleksandar Pantelić vodi loptu.">' : ''}
<meta name="twitter:card" content="summary_large_image">
${ld}
<script>document.documentElement.classList.add('js')</script>
<script src="${s.f('skripta.js')}" defer></script>
</head>
<body${klasa ? ` class="${klasa}"` : ''}>
<a class="preskoci" href="#sadrzaj">Pređi na sadržaj</a>
<header class="zaglavlje">
<div class="okvir">
<a class="ime-kluba" href="${s.u('/')}"${put === '/' ? ' aria-current="page"' : ''}>${s.grb(200, 66)}<span>FK Verko</span></a>
<nav class="glavni" aria-label="Glavni meni"><ul>${stavke(s, put)}</ul></nav>
<a class="meni-dugme" href="#podnozje" aria-haspopup="dialog"><span class="skriveno">Meni</span><svg viewBox="0 0 22 16" width="22" height="16" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M2 2h18M2 8h18M2 14h12"/></svg></a>
</div>
</header>
<main id="sadrzaj">
${telo}
</main>
<footer class="podnozje" id="podnozje">
<div class="okvir">
<div class="podnozje-klub">${s.grb(200, 110)}<p><b>FK Verko</b>Fudbalski klub iz Suvog Sela, od ${klub.osnovan}.</p></div>
<nav aria-label="Meni u podnožju"><ul>${stavke(s, put)}</ul></nav>
<div class="podnozje-veze" id="kontakt">
${klub.mapa ? `<p>${esc(klub.adresa)}<br><a href="${esc(klub.mapa)}">Otvori na mapi</a></p>` : `<p>${esc(klub.adresa)}</p>`}
${klub.instagram ? `<p>Instagram<br><a class="isto" href="${esc(klub.instagram)}">${esc(nalog(klub.instagram))}</a></p>` : ''}
<button type="button" class="pismo isto" lang="sr-Cyrl">Ћирилица</button>
</div>
<div class="podnozje-dno"><p>© ${s.godina} FK Verko</p><p>Izrada sajta: <a class="isto" href="https://www.instagram.com/apexwebstudio24">APEX WEB STUDIO</a></p></div>
</div>
</footer>
<dialog class="meni" id="meni" aria-label="Meni">
<div class="meni-vrh"><a class="ime-kluba" href="${s.u('/')}">${s.grb(200, 66)}<span>FK Verko</span></a><button type="button" class="zatvori" aria-label="Zatvori meni">${IKS}</button></div>
<ul class="meni-stavke">${stavke(s, put)}</ul>
<div class="meni-dno">${klub.instagram ? `<a class="isto" href="${esc(klub.instagram)}">Instagram</a>` : ''}<button type="button" class="pismo isto" lang="sr-Cyrl">Ћирилица</button></div>
</dialog>
</body>
</html>
`;
}
