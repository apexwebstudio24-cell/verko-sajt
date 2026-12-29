// Sitne funkcije na sajtu. Bez ovog fajla sve strane i dalje rade: meni vodi na podnožje,
// fotografije su obični linkovi, a liste su prikazane cele.

const nadji = (s, u = document) => u.querySelector(s);
const sve = (s, u = document) => [...u.querySelectorAll(s)];
const bezPokreta = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- ćirilica i latinica ---------- */

const DVA = { dž: 'џ', Dž: 'Џ', DŽ: 'Џ', lj: 'љ', Lj: 'Љ', LJ: 'Љ', nj: 'њ', Nj: 'Њ', NJ: 'Њ' };
const LAT = 'abcčćdđefghijklmnoprsštuvzžABCČĆDĐEFGHIJKLMNOPRSŠTUVZŽ';
const CIR = 'абцчћдђефгхијклмнопрсштувзжАБЦЧЋДЂЕФГХИЈКЛМНОПРСШТУВЗЖ';
const JEDNO = Object.fromEntries([...LAT].map((l, i) => [l, [...CIR][i]]));
const uCirilicu = (t) => t.replace(/d[žŽ]|D[žŽ]|l[jJ]|L[jJ]|n[jJ]|N[jJ]/g, (z) => DVA[z] ?? z).replace(/[a-zčćđšžA-ZČĆĐŠŽ]/g, (z) => JEDNO[z] ?? z);

let cirilica = false;
const latinicni = new WeakMap();
const ATRIBUTI = ['aria-label', 'alt', 'title'];

function pismo(koren) {
  const setac = document.createTreeWalker(koren, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => (n.parentElement?.closest('.isto, script, style') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
  });
  while (setac.nextNode()) {
    const n = setac.currentNode;
    if (cirilica) {
      if (!latinicni.has(n)) latinicni.set(n, n.data);
      n.data = uCirilicu(latinicni.get(n));
    } else if (latinicni.has(n)) { n.data = latinicni.get(n); latinicni.delete(n); }
  }
  for (const e of sve(ATRIBUTI.map((a) => `[${a}]`).join(), koren)) {
    if (e.closest('.isto')) continue;
    for (const a of ATRIBUTI) {
      if (!e.hasAttribute(a)) continue;
      const cuvar = `lat${a.replace('-', '')}`;
      if (cirilica) { e.dataset[cuvar] ??= e.getAttribute(a); e.setAttribute(a, uCirilicu(e.dataset[cuvar])); }
      else if (e.dataset[cuvar] !== undefined) { e.setAttribute(a, e.dataset[cuvar]); delete e.dataset[cuvar]; }
    }
  }
}
const naslovStrane = document.title;
function postaviPismo(cir) {
  cirilica = cir;
  document.documentElement.lang = cir ? 'sr-Cyrl' : 'sr-Latn';
  document.title = cir ? uCirilicu(naslovStrane) : naslovStrane;
  pismo(document.body);
  for (const b of sve('.pismo')) { b.textContent = cir ? 'Latinica' : 'Ћирилица'; b.lang = cir ? 'sr-Latn' : 'sr-Cyrl'; }
}
/** Tekst koji se menja dok je strana otvorena ide ovuda, da bude u izabranom pismu. */
const upisi = (e, t) => { e.textContent = t; if (cirilica) pismo(e); };

try { if (localStorage.getItem('pismo') === 'cir') postaviPismo(true); } catch { /* bez pamćenja */ }
for (const b of sve('.pismo')) {
  b.addEventListener('click', () => {
    postaviPismo(!cirilica);
    try { localStorage.setItem('pismo', cirilica ? 'cir' : 'lat'); } catch { /* bez pamćenja */ }
  });
}

/* ---------- zaglavlje: providno na vrhu, plavo čim se krene ---------- */

const zaglavlje = nadji('.zaglavlje');
const osvezi = () => zaglavlje.classList.toggle('puno', scrollY > 12);
addEventListener('scroll', osvezi, { passive: true });
osvezi();

/* ---------- prozori preko cele strane ---------- */

function otvori(prozor) {
  document.documentElement.style.overflow = 'hidden';
  prozor.showModal();
}
const pustiStranu = () => { document.documentElement.style.overflow = ''; };

const meni = nadji('#meni');
if (meni?.showModal) {
  const dugme = nadji('.meni-dugme');
  dugme.setAttribute('role', 'button');
  dugme.addEventListener('click', (d) => { d.preventDefault(); otvori(meni); });
  dugme.addEventListener('keydown', (d) => { if (d.key === ' ') { d.preventDefault(); otvori(meni); } });
  nadji('.zatvori', meni).addEventListener('click', () => meni.close());
  meni.addEventListener('click', (d) => { if (d.target.closest('a')) meni.close(); });
  meni.addEventListener('close', pustiStranu);
  matchMedia('(min-width: 56.25rem)').addEventListener('change', () => meni.open && meni.close());
}

/* ---------- filteri ---------- */

const mnozina = (n, a, b, c) => { const d = n % 10, s = n % 100; return d === 1 && s !== 11 ? a : d >= 2 && d <= 4 && (s < 12 || s > 14) ? b : c; };

function zbir(polje) {
  const redovi = sve('.utakmica:not([hidden])');
  const broj = (i) => redovi.filter((r) => r.dataset.ishod === i).length;
  const golovi = redovi.map((r) => r.dataset.golovi.split(':').map(Number)).reduce((z, g) => [z[0] + g[0], z[1] + g[1]], [0, 0]);
  const n = redovi.length, p = broj('pobeda'), r = broj('nereseno'), g = broj('poraz');
  upisi(polje, `${n} ${mnozina(n, 'utakmica', 'utakmice', 'utakmica')}: ${p} ${mnozina(p, 'pobeda', 'pobede', 'pobeda')}, ${r} ${mnozina(r, 'nerešena', 'nerešene', 'nerešenih')}, ${g} ${mnozina(g, 'poraz', 'poraza', 'poraza')}, golovi ${golovi.join(':')}`);
  polje.hidden = false;
}

for (const grupa of sve('.filteri')) {
  const kljuc = grupa.dataset.filter, polje = nadji('.filter-zbir');
  const primeni = (vrednost) => {
    for (const b of sve('button', grupa)) b.setAttribute('aria-pressed', String(b.dataset.vrednost === vrednost));
    for (const e of sve(kljuc === 'linija' ? '.linija' : '.utakmica')) e.hidden = Boolean(vrednost) && e.dataset[kljuc] !== vrednost;
    for (const m of sve('.mesec')) m.hidden = !nadji('.utakmica:not([hidden])', m);
    if (polje) zbir(polje);
  };
  grupa.hidden = false;
  grupa.addEventListener('click', (d) => { const b = d.target.closest('button'); if (b) primeni(b.dataset.vrednost); });
  if (polje) zbir(polje);
}

/* ---------- strelice uz traku sa igračima ---------- */

for (const traka of sve('.traka')) {
  const niz = nadji('.niz', traka), strelice = document.createElement('div');
  strelice.className = 'strelice';
  strelice.innerHTML = [['-1', 'Prethodni igrači', 'M15 4 7 12l8 8'], ['1', 'Sledeći igrači', 'm9 4 8 8-8 8']].map(([p, ime, d]) => `<button type="button" data-pomak="${p}" aria-label="${ime}"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg></button>`).join('');
  traka.append(strelice);
  const stanje = () => {
    const kraj = niz.scrollWidth - niz.clientWidth;
    strelice.hidden = kraj < 8;
    strelice.firstChild.disabled = niz.scrollLeft < 8;
    strelice.lastChild.disabled = niz.scrollLeft > kraj - 8;
  };
  strelice.addEventListener('click', (d) => {
    const b = d.target.closest('button');
    if (b) niz.scrollBy({ left: Number(b.dataset.pomak) * niz.clientWidth * 0.75, behavior: bezPokreta ? 'instant' : 'smooth' });
  });
  niz.addEventListener('scroll', stanje, { passive: true });
  addEventListener('resize', stanje);
  requestAnimationFrame(stanje);
}

/* ---------- fotografije preko celog ekrana ---------- */

const galerija = nadji('.galerija');
if (galerija && 'showModal' in HTMLDialogElement.prototype) {
  const linkovi = sve('a', galerija);
  let prozor, traka, brojac;

  const napravi = () => {
    prozor = document.createElement('dialog');
    prozor.className = 'svetlo';
    prozor.setAttribute('aria-label', 'Fotografije');
    prozor.innerHTML = '<button type="button" class="zatvori" aria-label="Zatvori fotografije"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" aria-hidden="true"><path d="M4 4l16 16M20 4 4 20"/></svg></button><div class="svetlo-traka" tabindex="-1"></div><div class="svetlo-komande"><button type="button" data-pomak="-1">Prethodna</button><span aria-live="polite"></span><button type="button" data-pomak="1">Sledeća</button></div>';
    traka = nadji('.svetlo-traka', prozor);
    brojac = nadji('.svetlo-komande span', prozor);
    for (const a of linkovi) {
      const f = document.createElement('figure'), i = document.createElement('img'), o = document.createElement('figcaption');
      i.src = a.href; i.alt = a.dataset.opis; i.loading = 'lazy'; i.decoding = 'async';
      o.textContent = a.dataset.opis + (a.dataset.autor ? `. Foto: ${a.dataset.autor}` : '');
      f.append(i, o); traka.append(f);
    }
    document.body.append(prozor);
    if (cirilica) pismo(prozor);
    const sada = () => Math.round(traka.scrollLeft / traka.clientWidth);
    const idi = (k, glatko = !bezPokreta) => traka.scrollTo({ left: Math.max(0, Math.min(linkovi.length - 1, k)) * traka.clientWidth, behavior: glatko ? 'smooth' : 'instant' });
    prozor.idi = idi;
    const stanje = () => {
      const k = sada();
      upisi(brojac, `${k + 1} od ${linkovi.length}`);
      nadji('[data-pomak="-1"]', prozor).disabled = k === 0;
      nadji('[data-pomak="1"]', prozor).disabled = k === linkovi.length - 1;
    };
    prozor.stanje = stanje;
    traka.addEventListener('scroll', stanje, { passive: true });
    prozor.addEventListener('click', (d) => {
      const b = d.target.closest('[data-pomak]');
      if (b) idi(sada() + Number(b.dataset.pomak));
      if (d.target.closest('.zatvori')) prozor.close();
    });
    prozor.addEventListener('keydown', (d) => {
      if (d.key === 'ArrowRight') { d.preventDefault(); idi(sada() + 1); }
      if (d.key === 'ArrowLeft') { d.preventDefault(); idi(sada() - 1); }
    });
    prozor.addEventListener('close', () => { pustiStranu(); linkovi[prozor.odakle]?.focus(); });
    addEventListener('resize', () => { if (prozor.open) idi(sada(), false); });
  };

  linkovi.forEach((a, k) => a.addEventListener('click', (d) => {
    if (d.metaKey || d.ctrlKey || d.shiftKey) return;
    d.preventDefault();
    if (!prozor) napravi();
    prozor.odakle = k;
    otvori(prozor);
    prozor.idi(k, false);
    prozor.stanje();
  }));
}

/* ---------- deljenje vesti ---------- */

const podeli = nadji('.podeli');
if (podeli && (navigator.share || navigator.clipboard)) {
  podeli.hidden = false;
  podeli.addEventListener('click', async () => {
    const link = nadji('link[rel="canonical"]')?.href ?? location.href;
    try {
      if (navigator.share) await navigator.share({ title: document.title, url: link });
      else { await navigator.clipboard.writeText(link); upisi(podeli, 'Link je kopiran'); }
    } catch { /* korisnik je odustao */ }
  });
}
