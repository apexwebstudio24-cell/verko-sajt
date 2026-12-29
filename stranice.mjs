// Sadržaj svake strane. Svaka funkcija vraća ono što strana() iz delovi.mjs pretvara u gotov HTML.

import { esc, bezKvacica, spoji, veliko, punDatum, punDatumZarez, mesec, golova, mnozina, skrati, samoTekst, tekst, pocetak } from './pomoc.mjs';
import { LINIJE, bilans } from './podaci.mjs';
import { dres, teren, karticaIgraca, popuni, prelaz, par, redUtakmice, timovi, termin, tabela, strelciLista, vestVelika, vestMala, sponzori, vrh, nalog, ISHOD } from './delovi.mjs';

const LIGA = 'Međuopštinska liga „Pocerina“';

/* ---------- podaci za Google ---------- */

const tim = (s) => ({
  '@type': 'SportsTeam', '@id': `${s.adresa}/#klub`, name: 'FK Verko', alternateName: ['ФК Верко', 'Fudbalski klub Verko'], sport: 'Soccer',
  url: `${s.adresa}/`, logo: `${s.adresa}/favicon-512.png`, foundingDate: String(s.p.klub.osnovan),
  location: { '@type': 'Place', name: s.p.klub.stadion || 'Suvo Selo', address: { '@type': 'PostalAddress', addressLocality: 'Suvo Selo', addressCountry: 'RS' } },
  memberOf: { '@type': 'SportsOrganization', name: LIGA }, ...(s.p.klub.instagram ? { sameAs: [s.p.klub.instagram] } : {}),
});
const mrvice = (s, ...put) => ({
  '@type': 'BreadcrumbList',
  itemListElement: [['FK Verko', '/'], ...put].map(([name, l], k) => ({ '@type': 'ListItem', position: k + 1, name, item: s.adresa + l })),
});
const dogadjaj = (s, m) => ({
  '@type': 'SportsEvent', name: timovi(m), sport: 'Soccer', startDate: m.sat ? pocetak(m.d, m.sat).iso : m.d.iso, eventStatus: 'https://schema.org/EventScheduled',
  location: { '@type': 'Place', name: m.mesto || (m.kodKuce ? 'Suvo Selo' : m.domacin), address: { '@type': 'PostalAddress', addressLocality: m.mesto || (m.kodKuce ? 'Suvo Selo' : m.domacin), addressCountry: 'RS' } },
  homeTeam: { '@type': 'SportsTeam', name: m.domacin }, awayTeam: { '@type': 'SportsTeam', name: m.gost },
});

/* ---------- početna ---------- */

/** „Međuopštinska liga „Pocerina“ 2026/27“ -> „u Međuopštinskoj ligi „Pocerina““ */
const uLigi = (sezona) => {
  const ime = sezona.replace(/\s*\d{4}\/\d{2,4}\.?\s*$/, '');
  return /^Međuopštinska liga /.test(ime) ? ` Ove sezone u ${ime.replace('Međuopštinska liga', 'Međuopštinskoj ligi')}.` : ime ? ` Ova sezona: ${ime}.` : '';
};
const oznakaSezone = (sezona) => /\d{4}\/\d{2}/.exec(sezona)?.[0] ?? '';

export function pocetna(s) {
  const { klub, igraci, strelci, rezultati, raspored, tabela: redovi, tabelaNapomena, vesti, uprava, galerija: slike } = s.p;
  const sledeca = raspored[0], poslednja = rezultati[0], sezona = oznakaSezone(klub.sezona);
  const trener = uprava.find((x) => /trener/i.test(x.uloga)), predsednica = uprava.find((x) => /predsedni/i.test(x.uloga));
  const najbolji = strelci.filter((i) => i.golovi === strelci[0].golovi);

  const susreti = spoji([
    sledeca && `<li class="kart"><h2>Sledeća utakmica</h2>${par(s, sledeca, 'vs')}<p>${esc(sledeca.mesto ? `${sledeca.mesto}, ${termin(sledeca)}` : veliko(termin(sledeca)))}</p></li>`,
    poslednja && `<li class="kart"><a href="${s.u('/utakmice/')}#${poslednja.id}"><h2>Poslednja utakmica</h2>${par(s, poslednja, `${poslednja.gd} : ${poslednja.gg}`)}<p>${spoji([poslednja.kolo ? `${poslednja.kolo}. kolo${poslednja.d ? ', ' : ''}` : '', poslednja.d ? punDatum(poslednja.d) : '']) || ISHOD[poslednja.ishod]}</p></a></li>`,
    strelci.length && `<li class="kart kart-plavi"><a href="${s.u(najbolji.length === 1 ? `/tim/${najbolji[0].slug}/` : '/tim/')}"><h2>${najbolji.length === 1 ? 'Najbolji strelac' : 'Najbolji strelci'}</h2><p class="kart-broj"><b>${strelci[0].golovi}</b> <span>${najbolji.length === 1 ? `${esc(najbolji[0].licno)} <br>${esc(najbolji[0].prezime)}` : najbolji.length < 4 ? najbolji.map((i) => esc(i.prezime)).join(' <br>') : `${najbolji.length} ${mnozina(najbolji.length, 'igrač', 'igrača', 'igrača')}`}</span></p><p>${mnozina(strelci[0].golovi, 'gol', 'gola', 'golova')}${najbolji.length > 1 ? ' po igraču' : ''} u prvenstvu${sezona ? ` ${sezona}` : ''}</p></a></li>`,
  ]);

  const nase = redovi.findIndex((x) => x.nas);
  const od = Math.max(0, Math.min(nase - 2, redovi.length - 5));
  const isecak = nase >= 0 ? redovi.slice(od, od + 5) : redovi.slice(0, 5);
  const [glavna, ...ostale] = vesti;
  // na početnoj su prvo strelci, pa ostali igrači, da traka nikad nije prazna
  const uTraci = [...strelci, ...igraci.filter((i) => !i.golovi)].slice(0, 12);

  const telo = spoji([
    `<section class="naslovna" id="klub" aria-labelledby="naslov">
<picture><source media="(min-width: 56.25rem), (min-width: 40rem) and (max-height: 31rem) and (orientation: landscape)" srcset="${s.f('heroj-siroko-1400.webp')} 1400w, ${s.f('heroj-siroko-2400.webp')} 2400w" sizes="100vw" width="2400" height="1301"><img src="${s.f('heroj-uspravno-620.webp')}" srcset="${s.f('heroj-uspravno-620.webp')} 620w, ${s.f('heroj-uspravno-820.webp')} 820w, ${s.f('heroj-uspravno-1100.webp')} 1100w" sizes="100vw" width="1100" height="1990" alt="Aleksandar Pantelić s leđa, vodi loptu na terenu u Suvom Selu" fetchpriority="high"></picture>
<div class="okvir"><h1 id="naslov">Ponos Suvog Sela</h1>
<p>Fudbalski klub Verko igra od ${klub.osnovan}. godine.${esc(uLigi(klub.sezona))}</p>
<p class="dugmad"><a class="dugme belo" href="${s.u('/tim/')}">Upoznaj ekipu</a><a href="${s.u('/utakmice/')}">Rezultati i raspored</a></p></div>
</section>`,
    susreti && `<section class="susreti" id="utakmice" aria-label="Utakmice"><div class="okvir"><ul class="niz">${susreti}</ul></div></section>`,

    glavna && `<section class="odeljak" id="vesti" aria-labelledby="vesti-naslov"><div class="okvir">
<div class="uz-naslov"><h2 id="vesti-naslov">Vesti</h2><a href="${s.u('/vesti/')}">Sve vesti</a></div>
<div class="vesti-pocetna">${vestVelika(s, glavna)}${ostale.length ? `<ul>${ostale.slice(0, 2).map((v) => vestMala(s, v)).join('')}</ul>` : ''}</div>
</div></section>`,

    igraci.length && `<section class="nasi" id="tim" aria-labelledby="ekipa-naslov">
${s.slika('/slika-ekipa.jpg', { alt: 'Cela ekipa FK Verko sa stručnim štabom pred golom u Suvom Selu', sizes: '100vw', plava: true, klasa: 'nasi-foto' })}
<div class="okvir nasi-uvod"><div><h2 id="ekipa-naslov">${igraci.length} ${mnozina(igraci.length, 'igrač', 'igrača', 'igrača')}, jedan grb</h2>${trener || predsednica ? `<p>${veliko(spoji([trener && `trener ${esc(trener.ime)}`, trener && predsednica && ', ', predsednica && `${esc(predsednica.uloga.toLowerCase())} ${esc(predsednica.ime)}`]))}.</p>` : ''}</div><a class="dugme belo" href="${s.u('/tim/')}">Cela ekipa</a></div>
<div class="traka"><ul class="igraci niz">${uTraci.map((i) => karticaIgraca(s, i)).join('')}</ul></div>
</section>`,

    (isecak.length || strelci.length) && `<section class="odeljak" id="tabela"><div class="okvir dva-stupca">
${isecak.length ? `<div><div class="uz-naslov"><h2>Tabela</h2><a href="${s.u('/tabela/')}">Cela tabela</a></div>${tabela(s, isecak, { opis: `Deo tabele oko Verka. ${tabelaNapomena}`, kratka: true })}${tabelaNapomena ? `<p class="napomena">${esc(tabelaNapomena)}</p>` : ''}</div>` : ''}
${strelci.length ? `<div><div class="uz-naslov"><h2>Strelci</h2></div>${strelciLista(s, strelci.slice(0, 5))}</div>` : ''}
</div></section>`,

    slike.length && `<section class="odeljak polje" id="galerija" aria-labelledby="galerija-naslov"><div class="okvir">
<div class="uz-naslov"><h2 id="galerija-naslov">Galerija</h2><a href="${s.u('/galerija/')}">Sve fotografije</a></div>
${mozaik(s, slike.slice(0, 5), 'kratka')}
</div></section>`,

    sponzori(s),
  ]);

  return {
    put: '/', telo, klasa: 'pocetna',
    naslov: 'FK Verko Suvo Selo | Rezultati, tabela i ekipa',
    opis: 'Fudbalski klub Verko iz Suvog Sela: sledeća utakmica, rezultati i tabela Međuopštinske lige „Pocerina“, igrači, vesti i fotografije.',
    jsonld: [tim(s), { '@type': 'WebSite', name: 'FK Verko', url: `${s.adresa}/`, inLanguage: 'sr-Latn' }, ...raspored.filter((m) => m.d).map((m) => dogadjaj(s, m))],
  };
}

/* ---------- klub ---------- */

export function klub(s) {
  const { klub: k, uprava } = s.p;
  const karta = [
    ['Osnovan', `${k.osnovan}.`], ['Sedište', k.adresa], ['Stadion', k.stadion], ['Klupske boje', k.boje], ['Takmičenje', k.sezona],
  ].filter(([, v]) => v);
  const telo = `${vrh('Klub iz Suvog Sela', { foto: s.slika('/slika-igrac-17.jpg', { alt: 'Milan Petrović šutira loptu na utakmici', sizes: '100vw', prioritet: true, plava: true }), klasa: 'vrh-klub' })}
<section class="odeljak"><div class="okvir klub-uvod">
<div class="proza veliko">${tekst(k.oKlubu)}</div>
<dl class="karta">${karta.map(([a, b]) => `<div><dt>${a}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl>
</div></section>
<section class="tamno" aria-labelledby="dres-naslov"><div class="okvir dres-deo">
<img class="dres-foto" src="${s.f('dres-krupno-880.webp')}" srcset="${s.f('dres-krupno-520.webp')} 520w, ${s.f('dres-krupno-880.webp')} 880w" sizes="(min-width: 900px) 48vw, 100vw" width="880" height="940" alt="Leđa dresa: FK Verko, broj 10 i Suvo Selo, pri dnu tri pruge boje maline" loading="lazy" decoding="async">
<div><h2 id="dres-naslov">Grb i dres</h2>
<div class="grb-opis">${s.grb(200, 110)}<p>Na plavo-belom štitu su lopta, ime kluba i uspravne pruge.</p></div>
<p>Dres je plav, sa tri pruge boje maline koje se pri dnu raspadaju u kose crte. Na leđima su ime kluba, broj igrača i ime sela, sve ćirilicom.</p></div>
</div></section>
${uprava.length ? `<section class="odeljak" aria-labelledby="uprava-naslov"><div class="okvir"><div class="uz-naslov"><h2 id="uprava-naslov">Ko vodi klub</h2></div><ul class="uprava u-redu">${uprava.map(osoba).join('')}</ul></div></section>` : ''}
${sponzori(s)}`;
  return {
    put: '/klub/', telo, naslov: 'O klubu: istorija, grb i dres | FK Verko Suvo Selo',
    opis: skrati(`FK Verko iz Suvog Sela osnovan je ${k.osnovan}. godine. Priča o klubu, grb, dres, uprava i stadion.`),
    jsonld: [tim(s), mrvice(s, ['Klub', '/klub/'])],
  };
}

/* ---------- ekipa ---------- */

const osoba = (x) => `<li><b>${esc(x.ime)}</b> <span>${esc(x.uloga)}</span></li>`;
const osobaTransfera = (x, rec) => `<li><b>${esc(x.ime)}</b> <span>${esc(spoji([x.pozicija, x.klub ? `${x.pozicija ? ', ' : ''}${rec} ${x.klub}` : '']))}</span></li>`;

export function ekipa(s) {
  const { igraci, uprava, pojacanja, odlasci, klub: k } = s.p;
  const linije = LINIJE.map((l) => ({ ...l, igraci: igraci.filter((i) => i.linija === l.id) })).filter((l) => l.igraci.length);
  const sezonaOznaka = oznakaSezone(k.sezona);
  const telo = `${vrh('Ekipa', { klasa: 'vrh-ekipa', opis: igraci.length ? `${igraci.length} ${mnozina(igraci.length, 'igrač', 'igrača', 'igrača')}${sezonaOznaka ? ` u sezoni ${sezonaOznaka}` : ''}` : 'Spisak igrača stiže uskoro.', foto: s.slika('/slika-ekipa.jpg', { alt: 'Cela ekipa FK Verko sa stručnim štabom pred golom u Suvom Selu', sizes: '100vw', prioritet: true, plava: true }) })}
${igraci.length ? `<section class="odeljak" aria-labelledby="igraci-naslov"><div class="okvir">
<h2 class="skriveno" id="igraci-naslov">Igrači</h2>
<div class="filteri" role="group" aria-label="Prikaži igrače po liniji" data-filter="linija" hidden><button type="button" data-vrednost="" aria-pressed="true">Svi</button>${linije.map((l) => `<button type="button" data-vrednost="${l.id}" aria-pressed="false">${l.naziv}</button>`).join('')}</div>
${linije.map((l) => `<section class="linija" data-linija="${l.id}" aria-labelledby="l-${l.id}"><h3 id="l-${l.id}">${l.naziv}</h3><ul class="igraci">${l.igraci.map((i) => karticaIgraca(s, i)).join('\n')}</ul></section>`).join('\n')}
</div></section>` : ''}
<section class="odeljak polje"><div class="okvir tri-stupca">
${uprava.length ? `<div><h2>Uz ekipu</h2><ul class="uprava">${uprava.map(osoba).join('')}</ul></div>` : ''}
<div><h2>Pojačanja</h2>${pojacanja.length ? `<ul class="uprava">${pojacanja.map((x) => osobaTransfera(x, 'iz kluba')).join('')}</ul>` : '<p>Za sada nema novih igrača.</p>'}</div>
<div><h2>Odlasci</h2>${odlasci.length ? `<ul class="uprava">${odlasci.map((x) => osobaTransfera(x, 'u klub')).join('')}</ul>` : '<p>Za sada nema odlazaka.</p>'}</div>
</div></section>`;
  return {
    put: '/tim/', telo, naslov: `Igrači i stručni štab${sezonaOznaka ? ` ${sezonaOznaka}` : ''} | FK Verko Suvo Selo`,
    opis: `Ekipa FK Verko iz Suvog Sela: ${igraci.length} ${mnozina(igraci.length, 'igrač', 'igrača', 'igrača')} sa ${igraci.some((i) => i.broj !== null) ? 'brojevima, ' : ''}pozicijama i golovima, trener, uprava, pojačanja i odlasci.`,
    jsonld: [{ ...tim(s), athlete: igraci.map((i) => ({ '@type': 'Person', name: i.ime, url: `${s.adresa}/tim/${i.slug}/` })), ...(uprava.find((x) => /trener/i.test(x.uloga)) ? { coach: { '@type': 'Person', name: uprava.find((x) => /trener/i.test(x.uloga)).ime } } : {}) }, mrvice(s, ['Ekipa', '/tim/'])],
  };
}

/* ---------- profil igrača ---------- */

const U_LINIJI = { golmani: 'Još na golu', odbrana: 'Još u odbrani', vezni: 'Još u veznom redu', napad: 'Još u napadu' };

export function profil(s, i) {
  const { igraci, rezultati, strelci, klub: k } = s.p;
  const ukupno = bilans(rezultati).dati;
  const k0 = igraci.indexOf(i), pre = igraci[(k0 - 1 + igraci.length) % igraci.length], posle = igraci[(k0 + 1) % igraci.length];
  const uLiniji = igraci.filter((x) => x.linija === i.linija && x !== i);
  const najbolji = strelci.length && i.golovi === strelci[0].golovi && strelci.filter((x) => x.golovi === i.golovi).length === 1;
  const brojke = [
    ['Golovi', i.golovi, !i.golovi ? '' : najbolji ? 'Najbolji strelac ekipe' : ukupno >= i.golovi ? `Od ${ukupno} ${mnozina(ukupno, 'gola', 'gola', 'golova')} ekipe` : ''],
    ['Utakmice', i.nastupi, ''], ['Asistencije', i.asistencije, ''],
  ].filter(([, v]) => v !== null);
  const imaBrojke = brojke.some(([, v]) => v > 0); // same nule nisu podatak koji nešto govori
  const naSlikama = s.p.galerija.filter((x) => bezKvacica(x.opis).includes(bezKvacica(i.ime))); // u opisu slike piše njegovo ime i prezime
  const slikaOG = i.slika || naSlikama[0]?.slika || '/og-image.jpg';
  const telo = `<header class="vrh vrh-profil" style="${popuni(i.prezime)}"><div class="okvir">
<div class="profil-ime"><p class="nazad"><a href="${s.u('/tim/')}">Cela ekipa</a></p><h1>${i.licno ? `<span>${esc(i.licno)}</span> ` : ''}<b${/^[ČĆŠŽ]/.test(i.prezime) ? ' class="kvacica"' : ''}>${esc(i.prezime)}</b></h1><p class="vrh-opis">${esc(i.broj === null ? i.pozicija : spoji([`Broj ${i.broj}`, i.pozicija && `, ${i.pozicija.toLowerCase()}`]))}</p></div>
<div class="profil-lik${i.slika ? ' sa-slikom' : ''}" style="${prelaz(i)}">${i.slika ? `${s.slika(i.slika, { alt: `${i.ime}, FK Verko`, sizes: '(min-width: 900px) 42vw, 100vw', prioritet: true })}${i.broj !== null ? `<span class="igrac-broj" aria-hidden="true">${i.broj}</span>` : ''}` : dres(s, i)}</div>
</div></header>
<section class="odeljak"><div class="okvir">
${naSlikama.length ? `<div class="na-terenu"><h2>Na terenu</h2>${mozaik(s, naSlikama, 'profil')}</div>` : ''}
<div class="profil">
${imaBrojke || i.opis ? `<div>${imaBrojke ? `<h2>U prvenstvu</h2><dl class="brojke">${brojke.map(([a, b, c]) => `<div><dt>${a}</dt><dd><b>${b}</b>${c ? ` <span>${c}</span>` : ''}</dd></div>`).join('')}</dl><p class="napomena">${esc(k.sezona)}${rezultati[0]?.kolo ? `, posle ${rezultati[0].kolo}. kola` : ''}</p>` : ''}${i.opis ? `<div class="proza">${tekst(i.opis)}</div>` : ''}</div>` : ''}
${i.zone.length ? `<div><h2>Gde igra</h2>${teren(i.zone)}</div>` : ''}
</div></div></section>
<section class="odeljak polje"><div class="okvir">
${uLiniji.length ? `<div class="uz-naslov"><h2>${U_LINIJI[i.linija]}</h2></div><ul class="saigraci">${uLiniji.map((x) => `<li><a href="${s.u(`/tim/${x.slug}/`)}">${x.broj !== null ? `<b>${x.broj}</b> ` : ''}${esc(x.ime)}</a></li>`).join('')}</ul>` : ''}
<nav class="pre-posle" aria-label="Drugi igrači"><a href="${s.u(`/tim/${pre.slug}/`)}"><span>Prethodni</span> ${esc(pre.ime)}</a><a href="${s.u(`/tim/${posle.slug}/`)}"><span>Sledeći</span> ${esc(posle.ime)}</a></nav>
</div></section>`;
  return {
    put: `/tim/${i.slug}/`, telo, tip: 'profile', naslov: `${i.ime}${i.pozicija ? `, ${i.pozicija.split(',')[0].toLowerCase()}` : ''} | FK Verko Suvo Selo`,
    opis: skrati(`${i.ime}, ${i.broj !== null ? `broj ${i.broj} u ekipi ` : ''}FK Verko iz Suvog Sela. Pozicija: ${i.pozicija.toLowerCase()}. ${i.golovi ? `${golova(i.golovi)} u prvenstvu.` : ''} ${k.sezona}.`),
    slikaOG,
    jsonld: [{ '@type': 'ProfilePage', mainEntity: { '@type': 'Person', name: i.ime, ...(slikaOG === '/og-image.jpg' ? {} : { image: /^https?:/.test(slikaOG) ? slikaOG : s.adresa + slikaOG }), jobTitle: `Fudbaler, ${i.pozicija.toLowerCase()}`, memberOf: { '@type': 'SportsTeam', name: 'FK Verko', url: `${s.adresa}/` }, url: `${s.adresa}/tim/${i.slug}/` } }, mrvice(s, ['Ekipa', '/tim/'], [i.ime, `/tim/${i.slug}/`])],
  };
}

/* ---------- utakmice ---------- */

export function utakmice(s) {
  const { rezultati, raspored, klub: k } = s.p;
  const [sledeca, ...ostale] = raspored;
  const meseci = [];
  for (const m of rezultati) {
    const kljuc = m.d ? `${mesec(m.d)} ${m.d.g}.` : 'Bez datuma';
    if (meseci.at(-1)?.kljuc !== kljuc) meseci.push({ kljuc, lista: [] });
    meseci.at(-1).lista.push(m);
  }
  const kutija = (naslov, b) => `<div><h3>${naslov}</h3><p class="bilans-bod"><b>${b.bodovi}</b> ${mnozina(b.bodovi, 'bod', 'boda', 'bodova')}</p><p>${b.pobeda} ${mnozina(b.pobeda, 'pobeda', 'pobede', 'pobeda')}, ${b.nereseno} ${mnozina(b.nereseno, 'nerešena', 'nerešene', 'nerešenih')}, ${b.poraz} ${mnozina(b.poraz, 'poraz', 'poraza', 'poraza')}</p><p>Golovi ${b.dati}:${b.primljeni}</p></div>`;
  const sat = raspored.some((m) => m.d && m.sat);
  const telo = `${vrh('Utakmice', { opis: esc(k.sezona), klasa: 'sa-karticom vrh-utakmice', foto: s.slika('/slika-duel.jpg', { alt: 'Igrači FK Verko u duelu za loptu', sizes: '100vw', prioritet: true, plava: true }) })}
<section class="preko" id="raspored" aria-labelledby="raspored-naslov"><div class="okvir">
<div class="kart sledeca"><h2 id="raspored-naslov">${sledeca ? 'Sledeća utakmica' : 'Raspored'}</h2>
${sledeca ? `${par(s, sledeca, sledeca.sat || 'vs')}<div><p>${esc(spoji([sledeca.takmicenje, sledeca.kolo ? `, ${sledeca.kolo}. kolo` : '', sledeca.mesto ? `${sledeca.takmicenje || sledeca.kolo ? ', ' : ''}${sledeca.mesto}` : '']))}</p><p><b>${sledeca.d ? esc(veliko(termin(sledeca))) : 'Termin još nije objavljen.'}</b></p>
${sledeca.kodKuce && k.mapa ? `<a class="dugme" href="${esc(k.mapa)}">Kako do stadiona</a>` : ''}</div>` : '<p>Raspored još nije objavljen. Čim stigne, pisaće ovde.</p>'}</div>
${ostale.length ? `<ul class="raspored">${ostale.map((m) => `<li><p>${esc(veliko(termin(m)))}</p><p><b>${esc(timovi(m))}</b></p><p>${esc(m.mesto)}</p></li>`).join('')}</ul>` : ''}
${sat ? `<p class="kalendar"><a href="${s.f('raspored.ics')}">Dodaj utakmice u kalendar telefona</a></p>` : ''}
</div></section>
${rezultati.length ? `<section class="odeljak" id="rezultati" aria-labelledby="rezultati-naslov"><div class="okvir">
<div class="uz-naslov"><h2 id="rezultati-naslov">Rezultati</h2></div>
<div class="filteri" role="group" aria-label="Prikaži utakmice" data-filter="gde" hidden><button type="button" data-vrednost="" aria-pressed="true">Sve</button><button type="button" data-vrednost="kuca" aria-pressed="false">Kod kuće</button><button type="button" data-vrednost="gosti" aria-pressed="false">U gostima</button></div>
<p class="filter-zbir" aria-live="polite" hidden></p>
${meseci.map((x) => `<section class="mesec"><h3>${x.kljuc}</h3><ul class="utakmice">${x.lista.map((m) => redUtakmice(s, m)).join('\n')}</ul></section>`).join('\n')}
</div></section>
<section class="odeljak bilans-deo" aria-labelledby="bilans-naslov"><div class="okvir"><div class="uz-naslov"><h2 id="bilans-naslov">Gde osvajamo bodove</h2></div><div class="bilans">${kutija('Kod kuće', bilans(rezultati.filter((m) => m.kodKuce)))}${kutija('U gostima', bilans(rezultati.filter((m) => !m.kodKuce)))}</div></div></section>` : ''}`;
  return {
    put: '/utakmice/', telo, naslov: 'Rezultati i raspored utakmica | FK Verko Suvo Selo',
    opis: skrati(`Svi rezultati FK Verko u sezoni, sledeća utakmica i raspored. ${k.sezona}.${rezultati[0] ? ` Poslednje: ${timovi(rezultati[0])} ${rezultati[0].gd}:${rezultati[0].gg}.` : ''}`),
    jsonld: [mrvice(s, ['Utakmice', '/utakmice/']), ...raspored.filter((m) => m.d).map((m) => dogadjaj(s, m))],
  };
}

/* ---------- tabela ---------- */

export function tabelaStrana(s) {
  const { tabela: redovi, tabelaNapomena } = s.p;
  const nas = redovi.find((x) => x.nas);
  const telo = `${vrh('Tabela', { opis: esc(tabelaNapomena), klasa: 'sa-karticom vrh-tabela', foto: s.slika('/slika-igrac-10.jpg', { alt: 'Aleksandar Pantelić na terenu u Suvom Selu', sizes: '100vw', prioritet: true, plava: true }) })}
<section class="preko"><div class="okvir">
<div class="kart kart-tabela">${redovi.length ? tabela(s, redovi, { opis: tabelaNapomena }) : '<p>Tabela još nije objavljena.</p>'}</div>
<p class="napomena">Ut odigrano, P pobede, N nerešeno, I izgubljeno, GR gol-razlika, Bod bodovi.</p>
${s.p.rezultati.length ? `<p><a class="dugme" href="${s.u('/utakmice/')}#rezultati">Svi rezultati Verka</a></p>` : ''}
</div></section>`;
  return {
    put: '/tabela/', telo, naslov: 'Tabela: Međuopštinska liga „Pocerina“ | FK Verko',
    opis: skrati(`Tabela Međuopštinske lige „Pocerina“${nas ? `. Verko je ${nas.mesto}. sa ${nas.bodovi} ${mnozina(nas.bodovi, 'bodom', 'boda', 'bodova')}` : ''}. Bodovi, golovi i gol-razlika svih ${redovi.length} ekipa.`),
    jsonld: [mrvice(s, ['Tabela', '/tabela/'])],
  };
}

/* ---------- vesti ---------- */

export function vesti(s) {
  const [glavna, ...ostale] = s.p.vesti;
  const telo = `${vrh('Vesti', { opis: 'Najave, izveštaji i novosti iz kluba.' })}
<section class="odeljak"><div class="okvir vesti-strana">
${glavna ? `${vestVelika(s, glavna, { nivo: 'h2', prioritet: true })}${ostale.length ? `<ul>${ostale.map((v) => vestMala(s, v, { nivo: 'h2' })).join('')}</ul>` : ''}` : '<p>Trenutno nema vesti.</p>'}
</div></section>`;
  return {
    put: '/vesti/', telo, naslov: 'Vesti iz kluba | FK Verko Suvo Selo', opis: 'Najave, izveštaji i novosti iz FK Verko, fudbalskog kluba iz Suvog Sela.',
    jsonld: [mrvice(s, ['Vesti', '/vesti/'])],
  };
}

export function vest(s, v) {
  const ostale = s.p.vesti.filter((x) => x !== v).slice(0, 3);
  const opis = skrati(v.uvod || samoTekst(v.tekst) || v.naslov);
  const telo = `<article class="clanak">
${vrh(esc(v.naslov), { klasa: `vrh-clanak${v.slika ? ' sa-karticom' : ''}`, opis: v.d ? `<time datetime="${v.d.iso}">${punDatum(v.d)}</time>` : '', pre: `<p class="nazad"><a href="${s.u('/vesti/')}">Sve vesti</a></p>` })}
<div class="okvir clanak-telo${v.slika ? ' preko' : ''}">
${v.slika ? `<figure>${s.slika(v.slika, { alt: v.opisSlike, sizes: '(min-width: 1100px) 1000px, 100vw', prioritet: true })}</figure>` : ''}
<div class="proza">${v.uvod ? `<p class="uvod">${esc(v.uvod)}</p>` : ''}${tekst(v.tekst, (put, alt) => (s.ima(put) ? `<figure>${s.slika(put, { alt, sizes: '(min-width: 700px) 650px, 100vw' })}</figure>` : ''))}
<p><button type="button" class="dugme podeli" hidden>Podeli vest</button></p></div>
</div></article>
${ostale.length ? `<section class="odeljak polje" aria-labelledby="jos-naslov"><div class="okvir vesti-strana"><div class="uz-naslov"><h2 id="jos-naslov">Još vesti</h2></div><ul>${ostale.map((x) => vestMala(s, x)).join('')}</ul></div></section>` : ''}`;
  return {
    put: `/vesti/${v.slug}/`, telo, tip: 'article', naslov: `${v.naslov} | FK Verko`, opis, slikaOG: v.slika || '/og-image.jpg',
    jsonld: [{
      '@type': 'NewsArticle', headline: v.naslov, description: opis, image: [/^https?:/.test(v.slika) ? v.slika : s.adresa + (v.slika || '/og-image.jpg')],
      ...(v.d ? { datePublished: v.d.iso } : {}), author: { '@type': 'Organization', name: 'FK Verko', url: `${s.adresa}/` },
      publisher: { '@type': 'Organization', name: 'FK Verko', logo: { '@type': 'ImageObject', url: `${s.adresa}/favicon-512.png` } }, mainEntityOfPage: `${s.adresa}/vesti/${v.slug}/`,
    }, mrvice(s, ['Vesti', '/vesti/'], [v.naslov, `/vesti/${v.slug}/`])],
  };
}

/* ---------- galerija ---------- */

/** Dodir otvara fotografiju preko celog ekrana, u punoj boji. Vrste: cela galerija, „kratka“ na početnoj i „profil“ sa natpisom ispod slike. */
const VELICINE = { profil: ['(min-width: 900px) 46vw, 100vw'], '': ['(min-width: 900px) 60vw, 100vw', '(min-width: 900px) 32vw, 50vw'] };
const mozaik = (s, slike, vrsta = '') => `<ul class="galerija${vrsta ? ` galerija-${vrsta}` : ''}">${slike.map((x, k) => `<li style="--r:${s.omer(x.slika)}"><a href="${s.puna(x.slika)}" data-opis="${esc(x.opis)}"${x.autor ? ` data-autor="${esc(x.autor)}"` : ''}>${s.slika(x.slika, { alt: x.opis, sizes: (VELICINE[vrsta] ?? VELICINE['']).at(k ? -1 : 0), prioritet: !vrsta && k === 0, plava: Boolean(vrsta) })}</a>${vrsta === 'profil' ? `<p class="napomena" aria-hidden="true">${esc(x.opis)}</p>` : ''}</li>`).join('\n')}</ul>`;

export function galerija(s) {
  const { galerija: slike } = s.p;
  const telo = `${vrh('Galerija', { opis: 'Dodirni fotografiju za veći prikaz.' })}
<section class="odeljak"><div class="okvir">
${slike.length ? mozaik(s, slike) : '<p>Fotografije stižu uskoro.</p>'}
${s.p.klub.instagram ? `<p class="napomena">Klub je i na Instagramu: <a class="isto" href="${esc(s.p.klub.instagram)}">${esc(nalog(s.p.klub.instagram))}</a></p>` : ''}
</div></section>`;
  return {
    put: '/galerija/', telo, naslov: 'Fotografije ekipe i utakmica | FK Verko Suvo Selo', opis: 'Fotografije FK Verko: ekipa, utakmice i teren u Suvom Selu.',
    slikaOG: slike[0]?.slika || '/og-image.jpg', jsonld: [mrvice(s, ['Galerija', '/galerija/'])],
  };
}

/* ---------- kontakt ---------- */

export function kontakt(s) {
  const { klub: k, uprava } = s.p;
  const tel = k.telefon.replace(/[^\d+]/g, '');
  const telo = `${vrh('Kontakt', { opis: 'Piši klubu, dođi na utakmicu ili na trening.' })}
<section class="odeljak"><div class="okvir kontakt">
<div class="kontakt-glavni"><h2>Piši nam</h2>
${k.instagram ? `<p>Najbrže odgovaramo na Instagramu.</p><p><a class="dugme belo isto" href="${esc(k.instagram)}">${esc(nalog(k.instagram))}</a></p>` : ''}
${k.telefon ? `<p>Telefon<br><a class="krupno" href="tel:${esc(tel)}">${esc(k.telefon)}</a></p>` : ''}
${k.mejl ? `<p>Mejl<br><a class="krupno isto" href="mailto:${esc(k.mejl)}">${esc(k.mejl)}</a></p>` : ''}
${!k.instagram && !k.telefon && !k.mejl ? '<p>Kontakt će uskoro biti objavljen.</p>' : ''}</div>
<div><h2>Gde igramo</h2><p>${esc(k.stadion ? `Stadion ${k.stadion}` : k.adresa)}</p>${k.mapa ? `<p><a class="dugme" href="${esc(k.mapa)}">Otvori na mapi</a></p>` : ''}</div>
<div><h2>Hoćeš da igraš?</h2><p>${esc(k.trening)}</p></div>
${uprava.length ? `<div class="kontakt-uprava"><h2>Ko vodi klub</h2><ul class="uprava">${uprava.map(osoba).join('')}</ul></div>` : ''}
</div></section>
${sponzori(s)}`;
  return {
    put: '/kontakt/', telo, naslov: 'Kontakt i mapa do terena | FK Verko Suvo Selo', opis: 'Kako da kontaktiraš FK Verko iz Suvog Sela: Instagram, mapa do stadiona, treninzi i sponzorstvo.',
    jsonld: [tim(s), mrvice(s, ['Kontakt', '/kontakt/'])],
  };
}

/* ---------- 404 ---------- */

export function nemaStrane(s) {
  return {
    put: '/404.html', indeks: false, naslov: 'Strana ne postoji | FK Verko', opis: 'Ova strana ne postoji. Vrati se na početnu stranu FK Verko.',
    telo: vrh('Lopta je otišla u aut', {
      klasa: 'aut', foto: s.slika('/slika-igrac-17.jpg', { alt: '', sizes: '100vw', prioritet: true, plava: true }),
      opis: `Ova strana ne postoji ili je premeštena.</p><p class="dugmad"><a class="dugme belo" href="${s.u('/')}">Nazad na početnu</a><a href="${s.u('/utakmice/')}">Rezultati</a>`,
    }),
  };
}
