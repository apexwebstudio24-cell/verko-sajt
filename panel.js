// Panel za uređivanje: srpski jezik latinicom i raspored prilagođen telefonu.
// Klase ispod važe za verziju 3.19.0, koja je upisana u admin.html.

(() => {
  const { CMS } = window;
  if (!CMS) {
    document.body.textContent = 'Panel nije mogao da se učita. Proveri internet, pa osveži stranu.';
    return;
  }

  /* ---------- jezik: Decap ima srpski ćirilicom, ovde ga prebacujemo u latinicu ---------- */

  const SLOVA = { љ: 'lj', њ: 'nj', џ: 'dž', Љ: 'Lj', Њ: 'Nj', Џ: 'Dž' };
  const LAT = [...'abvgdđežzijklmnoprstćufhcčšABVGDĐEŽZIJKLMNOPRSTĆUFHCČŠ'];
  [...'абвгдђежзијклмнопрстћуфхцчшАБВГДЂЕЖЗИЈКЛМНОПРСТЋУФХЦЧШ'].forEach((c, i) => { SLOVA[c] = LAT[i]; });
  const latinica = (x) => (typeof x === 'string'
    ? x.replace(/[\u0400-\u04FF]/g, (z) => SLOVA[z] ?? z)
    : Object.fromEntries(Object.entries(x ?? {}).map(([k, v]) => [k, latinica(v)])));

  const jezik = latinica(CMS.getLocale('sr_Cyrl'));
  jezik.editor.editorToolbar = { ...jezik.editor.editorToolbar, publishing: 'Čuvam...', publish: 'Sačuvaj', published: 'Sačuvano', publishNow: 'Sačuvaj i objavi', backCollection: ' %{collectionLabel}', unsavedChanges: 'Imaš izmene koje nisu sačuvane', changesSaved: 'Sve je sačuvano' };
  jezik.editor.editorControl.field.optional = 'nije obavezno';
  CMS.registerLocale('sr_Latn', jezik);

  /* ---------- raspored: panel je pravljen za računar, klub ga najčešće otvara na telefonu ---------- */

  const stil = document.createElement('style');
  stil.textContent = `
    [class*="PreviewButtonContainer"] { display: none !important; }
    [class*="NestedObjectLabel"] { cursor: pointer; }
    [class*="TopBarContainer"] > [class*="ExpandButtonContainer"] { font-size: 0 !important; }
    :has(> input[type="date"], > input[type="time"]) { flex-wrap: wrap; gap: 8px 14px !important; }
    @media (max-width: 799px) {
      input, textarea, select, [class*="VisualEditor"], [contenteditable] { font-size: 16px !important; }
      [class*="-EditorContainer"], [class*="-ToolbarContainer"] { min-width: 0 !important; width: 100% !important; }
      [class*="ToolbarSectionMeta"], [class*="ToolbarSubSectionLast"], [class*="SidebarContainer"], [class*="ViewControls"] { display: none !important; }
      [class*="ToolbarSectionBackLink"] { flex: 1; min-width: 0; padding-inline: 12px !important; }
      [class*="ToolbarSectionMain"] { flex: none !important; padding: 0 !important; border: 0 !important; }
      [class*="ToolbarSubSectionFirst"] button { margin: 0 10px !important; }
      [class*="CollectionMain"] { padding-left: 0 !important; }
      [class*="NoPreviewContainer"] { border-radius: 0; }
      [class*="ControlPaneContainer"] { padding: 14px 8px 40vh !important; }
      [class*="ControlPaneContainer"] [class*="ControlPaneContainer"] { padding: 0 !important; }
      [class*="SortableListItem"] { padding: 0; }
      [class*="TopBarContainer"] { flex-wrap: wrap; gap: 8px; padding: 10px !important; }
      [class*="AddButton"] { padding: 12px 16px !important; font-size: 15px !important; }
      [class*="StyledListItemTopBar"] { height: 44px !important; }
      [class*="StyledListItemTopBar"] > * { min-width: 48px; height: 44px !important; display: flex; align-items: center; justify-content: center; }
      [class*="NestedObjectLabel"] { padding-top: 0 !important; font-size: 16px; }
    }`;
  document.head.append(stil);

  // I dodir na opis stavke je otvara, ne samo mala strelica.
  document.addEventListener('click', (d) => {
    const opis = d.target.closest('[class*="NestedObjectLabel"]');
    opis?.parentElement.querySelector('[class*="StyledListItemTopBar"] button')?.click();
  });

  /* ---------- slike sa telefona ---------- */

  // Uz ovaj spisak iPhone sam pretvori HEIC u JPG, koji svi pregledači umeju da prikažu.
  document.addEventListener('click', (d) => {
    if (d.target.matches?.('input[type="file"]')) d.target.accept = 'image/jpeg,image/png,image/webp';
  }, true);
  // iPhone svaku sliku iz kamere nazove image.jpg. Zato u ime ide i vreme, da nova slika ne zameni staru.
  document.addEventListener('change', (d) => {
    const polje = d.target;
    if (polje.type !== 'file' || !polje.files?.length) return;
    const sada = new Date().toISOString().replace(/\D/g, '').slice(2, 14);
    const paket = new DataTransfer();
    [...polje.files].forEach((f, k) => {
      const [, ime, nastavak = ''] = /^(.*?)(\.[^.]+)?$/.exec(f.name);
      paket.items.add(new File([f], `${ime}-${sada}${k || ''}${nastavak}`, { type: f.type }));
    });
    polje.files = paket.files;
  }, true);

  CMS.init();
})();
