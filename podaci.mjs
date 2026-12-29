// Čita data-*.json (to menja panel) i iz njih računa sve što sajt prikazuje:
// ishode, bilans, strelce, linije tima. Ništa se ne dopisuje: šta nije uneto, ne prikazuje se.

import fs from 'node:fs';
import path from 'node:path';
import { bezKvacica, datum, slug, vreme } from './pomoc.mjs';

export const KLUB = 'Verko';
export const jeVerko = (ime) => /^\s*(fk\s+)?verko\s*$/i.test(String(ime ?? ''));

/* ---------- pozicije ----------
   Zone su u metrima na terenu 105 x 68, napad ide udesno: [x, y, širina, visina]. */

const ULOGE = {
  golman: { linija: 'golmani', zone: [[1.5, 24, 9, 20]] },
  stoper: { linija: 'odbrana', zone: [[14, 20, 16, 28]] },
  bek: { linija: 'odbrana', zone: [[14, 3, 28, 12], [14, 53, 28, 12]] },
  'defanzivni vezni': { linija: 'vezni', zone: [[32, 20, 13, 28]] },
  'centralni vezni': { linija: 'vezni', zone: [[45, 17, 16, 34]] },
  'ofanzivni vezni': { linija: 'vezni', zone: [[63, 20, 14, 28]] },
  vezni: { linija: 'vezni', zone: [[40, 17, 26, 34]] },
  krilo: { linija: 'napad', zone: [[62, 3, 28, 12], [62, 53, 28, 12]] },
  spic: { linija: 'napad', zone: [[84, 21, 14, 26]] },
  napadac: { linija: 'napad', zone: [[66, 4, 32, 60]] }, // kad se zna samo da igra u napadu
};
const DRESOVI = { plavi: 'dres.webp', zeleni: 'dres-zeleni.webp', narandzasti: 'dres-narandzasti.webp' };
export const LINIJE = [
  { id: 'golmani', naziv: 'Golmani' },
  { id: 'odbrana', naziv: 'Odbrana' },
  { id: 'vezni', naziv: 'Vezni red' },
  { id: 'napad', naziv: 'Napad' },
];

const upozorenja = [];
const upozori = (t) => upozorenja.push(t);
const broj = (v) => (v === '' || v === null || v === undefined || Number.isNaN(Number(v)) ? null : Number(v));
const cist = (v) => String(v ?? '').trim();
const lista = (v) => (Array.isArray(v) ? v.filter((x) => x && typeof x === 'object') : []);

export function ucitaj(koren) {
  const citaj = (ime) => {
    const f = path.join(koren, `data-${ime}.json`);
    if (!fs.existsSync(f)) return {};
    try { return JSON.parse(fs.readFileSync(f, 'utf8')) ?? {}; }
    catch (e) { throw new Error(`data-${ime}.json nije ispravan (${e.message}). Sajt ostaje na prethodnoj verziji.`); }
  };

  /* igrači */
  const zauzeti = new Set();
  const jedinstven = (s) => { let x = s, n = 2; while (zauzeti.has(x)) x = `${s}-${n++}`; zauzeti.add(x); return x; };
  const igraci = lista(citaj('igraci').igraci).filter((i) => cist(i.ime)).map((i) => {
    const ime = cist(i.ime).replace(/\s+/g, ' ');
    const uloge = cist(i.pozicija).split(',').map((u) => u.trim()).filter(Boolean);
    const poznate = uloge.map((u) => ULOGE[bezKvacica(u)]).filter(Boolean);
    if (uloge.length !== poznate.length) upozori(`Igrač ${ime}: pozicija „${i.pozicija}“ nije sa spiska, pa se ne vidi na terenu.`);
    const reci = ime.split(' ');
    return {
      ime, slug: jedinstven(slug(ime)),
      licno: reci.length > 1 ? reci[0] : '', prezime: reci.length > 1 ? reci.slice(1).join(' ') : ime,
      pozicija: uloge.map((u, k) => (k ? u.toLowerCase() : u[0].toUpperCase() + u.slice(1).toLowerCase())).join(', '),
      linija: poznate[0]?.linija ?? 'vezni', zone: poznate.flatMap((p) => p.zone),
      dres: DRESOVI[bezKvacica(cist(i.dres))] ?? (poznate[0]?.linija === 'golmani' ? DRESOVI.zeleni : DRESOVI.plavi),
      broj: broj(i.broj), golovi: broj(i.golovi) ?? 0, nastupi: broj(i.nastupi), asistencije: broj(i.asistencije),
      slika: cist(i.slika), opis: cist(i.opis),
    };
  });
  // na sajtu idu po liniji, pa po broju na dresu; ko još nema broj ide na kraj svoje linije
  const red = (i) => LINIJE.findIndex((l) => l.id === i.linija) * 1000 + (i.broj ?? 999);
  igraci.sort((a, b) => red(a) - red(b));
  igraci.forEach((i, k) => {
    const isti = i.broj !== null && igraci.slice(k + 1).find((x) => x.broj === i.broj);
    if (isti) upozori(`Broj ${i.broj} imaju i ${i.ime} i ${isti.ime}.`);
  });
  const strelci = igraci.filter((i) => i.golovi > 0).sort((a, b) => b.golovi - a.golovi);

  /* odigrane utakmice, najnovija prva */
  const rezultati = lista(citaj('rezultati').rezultati).map((m) => {
    const domacin = cist(m.domacin), gost = cist(m.gost), gd = broj(m.golovi_domacin), gg = broj(m.golovi_gost), d = datum(m.datum);
    if (!domacin || !gost || gd === null || gg === null) { upozori(`Preskočen nepotpun rezultat: ${domacin || '?'} – ${gost || '?'}`); return null; }
    if (!d) upozori(`Rezultat ${domacin} – ${gost}: datum „${m.datum ?? ''}“ nije u obliku 22.11.2026.`);
    const kodKuce = jeVerko(domacin);
    if (!kodKuce && !jeVerko(gost)) { upozori(`Preskočena utakmica bez Verka: ${domacin} – ${gost}`); return null; }
    const nasi = kodKuce ? gd : gg, njihovi = kodKuce ? gg : gd;
    return {
      domacin: ime(domacin), gost: ime(gost), gd, gg, d, kodKuce, nasi, njihovi,
      protivnik: ime(kodKuce ? gost : domacin), kolo: broj(m.kolo), strelci: cist(m.strelci),
      ishod: nasi > njihovi ? 'pobeda' : nasi < njihovi ? 'poraz' : 'nereseno',
    };
  }).filter(Boolean);
  rezultati.sort((a, b) => (b.d?.iso ?? '').localeCompare(a.d?.iso ?? ''));
  rezultati.forEach((m, k) => { m.id = m.kolo ? `kolo-${m.kolo}` : `utakmica-${rezultati.length - k}`; });

  /* raspored: utakmica koja već ima rezultat sama nestaje odavde */
  const u = citaj('utakmice');
  const zakazane = lista(u.raspored).length ? lista(u.raspored) : (u.naredna ? [u.naredna] : []);
  const raspored = zakazane.map((m) => {
    const domacin = ime(cist(m.domacin)), gost = ime(cist(m.gost));
    if (!domacin || !gost) return null;
    const d = datum(m.datum), sat = vreme(m.vreme);
    if (cist(m.datum) && !d) upozori(`Raspored ${domacin} – ${gost}: datum „${m.datum}“ nije u obliku 7.3.2027.`);
    return {
      domacin, gost, d, sat: d ? sat : '', mesto: cist(m.mesto), takmicenje: cist(m.takmicenje), kolo: broj(m.kolo),
      kodKuce: jeVerko(domacin), protivnik: jeVerko(domacin) ? gost : domacin,
    };
  }).filter(Boolean).filter((m) => !rezultati.some((r) => r.domacin === m.domacin && r.gost === m.gost && (!m.d || !r.d || r.d.iso === m.d.iso)));
  raspored.sort((a, b) => (a.d?.iso ?? '9999').localeCompare(b.d?.iso ?? '9999'));

  /* tabela */
  const t = citaj('tabela');
  const tabela = lista(t.redovi).filter((r) => cist(r.klub)).map((r) => {
    const x = Object.fromEntries(['mesto', 'odigrano', 'pobede', 'nereseno', 'porazi', 'dati', 'primljeni', 'bodovi'].map((k) => [k, broj(r[k]) ?? 0]));
    x.klub = ime(cist(r.klub)); x.nas = jeVerko(x.klub); x.razlika = x.dati - x.primljeni;
    if (x.odigrano !== x.pobede + x.nereseno + x.porazi) upozori(`Tabela, ${x.klub}: broj utakmica se ne slaže sa zbirom pobeda, nerešenih i poraza.`);
    return x;
  }).sort((a, b) => a.mesto - b.mesto);

  /* vesti: redosled je kao u panelu, prva je glavna */
  const vestiZauzete = new Set();
  const vesti = lista(citaj('vesti').vesti).filter((v) => cist(v.naslov)).map((v) => {
    let s = slug(v.naslov), n = 2; while (vestiZauzete.has(s)) s = `${slug(v.naslov)}-${n++}`; vestiZauzete.add(s);
    if (cist(v.datum) && !datum(v.datum)) upozori(`Vest „${v.naslov}“: datum nije u obliku 22.11.2026.`);
    return { naslov: cist(v.naslov), slug: s, d: datum(v.datum), uvod: cist(v.uvod), tekst: cist(v.tekst), slika: cist(v.slika), opisSlike: cist(v.opis_slike) };
  });

  const klub = citaj('klub');
  const osoba = (x) => ({ ime: cist(x.ime), pozicija: cist(x.pozicija), klub: cist(x.iz_kluba || x.u_klub), datum: datum(x.datum) });
  const tr = citaj('transferi');

  return {
    klub: {
      sezona: cist(klub.sezona), osnovan: broj(klub.osnovan) ?? 2014, stadion: cist(klub.stadion), boje: cist(klub.boje),
      trening: cist(klub.trening), adresa: cist(klub.adresa), mapa: cist(klub.mapa), instagram: cist(klub.instagram),
      telefon: cist(klub.telefon), mejl: cist(klub.mejl), oKlubu: cist(klub.o_klubu),
      googleDatoteka: /google[0-9a-f]{8,}\.html/.exec(cist(klub.google))?.[0] ?? '',
      google: (/content=["']([\w-]+)/.exec(cist(klub.google)) ?? /^([\w-]+)$/.exec(cist(klub.google)))?.[1] ?? '',
    },
    igraci, strelci, rezultati, raspored,
    tabela, tabelaNapomena: cist(t.napomena), vesti,
    uprava: lista(citaj('uprava').uprava).filter((x) => cist(x.ime)).map((x) => ({ ime: cist(x.ime), uloga: cist(x.uloga) })),
    galerija: lista(citaj('galerija').slike).filter((x) => cist(x.slika)).map((x) => ({ slika: cist(x.slika), opis: cist(x.opis), autor: cist(x.autor) })),
    pojacanja: lista(tr.pojacanja).map(osoba).filter((x) => x.ime), odlasci: lista(tr.odlasci).map(osoba).filter((x) => x.ime),
    sponzori: lista(citaj('sponzori').sponzori).filter((x) => cist(x.naziv)).map((x) => ({ naziv: cist(x.naziv), logo: cist(x.logo), link: cist(x.link) })),
    upozorenja,
  };
}

/** Naš klub se svuda piše isto, kako god da je unet. */
function ime(t) { return jeVerko(t) ? KLUB : t; }

export function bilans(utakmice) {
  const z = { odigrano: 0, pobeda: 0, nereseno: 0, poraz: 0, dati: 0, primljeni: 0, bodovi: 0 };
  for (const m of utakmice) { z.odigrano++; z[m.ishod]++; z.dati += m.nasi; z.primljeni += m.njihovi; }
  z.bodovi = z.pobeda * 3 + z.nereseno;
  return z;
}
