// Prijava u panel preko GitHub-a, kao mala Netlify funkcija.
//
// Radi samo ako su u Netlify podešavanjima (Environment variables) upisani GITHUB_CLIENT_ID
// i GITHUB_CLIENT_SECRET. Ako nisu, panel koristi prijavu ugrađenu u Netlify, kao i ranije.
// Tajni ključ ostaje na serveru: pregledač dobije samo dozvolu osobe koja se prijavila.

import { randomBytes } from 'node:crypto';

export const config = { path: ['/oauth/auth', '/oauth/callback'] };

const KOLACIC = 'panel_prijava';
const kolacic = (vrednost, sekundi) => `${KOLACIC}=${vrednost}; Path=/oauth; Max-Age=${sekundi}; HttpOnly; Secure; SameSite=Lax`;

export default async function prijava(zahtev) {
  const url = new URL(zahtev.url);
  const { GITHUB_CLIENT_ID: id, GITHUB_CLIENT_SECRET: tajna } = process.env;
  if (!id || !tajna) return javi('error', { message: 'Prijava nije podešena. Vidi UPUTSTVO.txt.' });
  const povratak = `${url.origin}/oauth/callback`;

  if (url.pathname === '/oauth/auth') {
    const state = randomBytes(24).toString('base64url');
    const github = new URL('https://github.com/login/oauth/authorize');
    github.search = new URLSearchParams({ client_id: id, redirect_uri: povratak, scope: 'public_repo', state });
    return new Response(null, { status: 302, headers: { location: String(github), 'set-cookie': kolacic(state, 600), 'cache-control': 'no-store' } });
  }

  const state = url.searchParams.get('state');
  const poslat = new RegExp(`(?:^|;\\s*)${KOLACIC}=([\\w-]+)`).exec(zahtev.headers.get('cookie') ?? '')?.[1];
  if (!state || state !== poslat) return javi('error', { message: 'Prijava je istekla. Probaj ponovo.' });
  const kod = url.searchParams.get('code');
  if (!kod) return javi('error', { message: 'GitHub nije odobrio prijavu.' });

  try {
    const odgovor = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST', headers: { accept: 'application/json', 'content-type': 'application/json' },
      body: JSON.stringify({ client_id: id, client_secret: tajna, code: kod, redirect_uri: povratak }),
    });
    const { access_token: token, error } = await odgovor.json();
    if (token) return javi('success', { token, provider: 'github' });
    return javi('error', { message: `GitHub je odbio prijavu (${error ?? odgovor.status}).` });
  } catch {
    return javi('error', { message: 'GitHub trenutno ne odgovara. Probaj ponovo.' });
  }
}

/** Mali prozor javi ishod panelu koji ga je otvorio. Poruka ide samo na adresu ovog sajta. */
function javi(ishod, podaci) {
  const poruka = JSON.stringify(`authorization:github:${ishod}:${JSON.stringify(podaci)}`).replace(/</g, '\\u003c');
  return new Response(`<!doctype html><html lang="sr-Latn"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Prijava</title>
<p style="font:18px/1.5 system-ui;margin:2rem">${ishod === 'success' ? 'Prijava je uspela. Ovaj prozor se zatvara sam.' : podaci.message}</p>
<script>
addEventListener('message', (d) => { if (d.origin === location.origin) opener.postMessage(${poruka}, location.origin); }, { once: true });
opener?.postMessage('authorizing:github', location.origin);
</script></html>`, { status: ishod === 'success' ? 200 : 400, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'set-cookie': kolacic('', 0) } });
}
