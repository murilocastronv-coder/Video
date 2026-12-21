(() => {
  'use strict';
  const panel = document.querySelector('[data-aurora-share]');
  if (!panel) return;

  const share = panel.querySelector('[data-share-native]');
  const copy = panel.querySelector('[data-share-copy]');
  const field = panel.querySelector('[data-share-url]');
  const status = panel.querySelector('[data-share-status]');
  if (!copy || !field || !status) return;

  // The hero link carries the canonical campaign, not a save, player ID, or tracking code.
  const link = 'https://muriloarts.art/eternal-monsters-online';
  const title = 'Eternal Monsters Online';
  const text = 'Bora jogar Eternal Monsters Online? Explore a Vila Aurora, capture criaturas e encare os desafios da semana. É grátis e roda direto no navegador, no celular ou no PC.';
  field.value = link;

  const local = {
    pt: {
      copied: 'Link copiado.',
      manual: 'Selecione e copie o endereço acima.',
      failed: 'O menu de compartilhamento não abriu. Você pode copiar o link.',
    },
    en: {
      copied: 'Link copied.',
      manual: 'Select and copy the address above.',
      failed: 'The share menu could not open. You can copy the link.',
    },
    fr: {
      copied: 'Lien copié.',
      manual: 'Sélectionnez et copiez l’adresse ci-dessus.',
      failed: 'Le menu de partage ne s’est pas ouvert. Vous pouvez copier le lien.',
    },
    es: {
      copied: 'Enlace copiado.',
      manual: 'Selecciona y copia la dirección de arriba.',
      failed: 'No se pudo abrir el menú para compartir. Puedes copiar el enlace.',
    },
  };
  const locale = (document.documentElement.lang || 'pt').toLowerCase().split('-')[0];
  const strings = Object.hasOwn(local, locale) ? local[locale] : local.pt;
  const report = (message) => { status.textContent = message; };

  const selectLink = () => {
    field.focus();
    field.select();
    field.setSelectionRange?.(0, link.length);
  };

  const legacyCopy = () => {
    selectLink();
    try { return document.execCommand?.('copy') === true; }
    catch { return false; }
  };

  copy.hidden = false;
  copy.addEventListener('click', async () => {
    report('');
    try {
      if (!navigator.clipboard?.writeText) throw new Error('clipboard unavailable');
      await navigator.clipboard.writeText(link);
      report(strings.copied);
    } catch {
      const copied = legacyCopy();
      if (copied) copy.focus();
      report(copied ? strings.copied : strings.manual);
    }
  });

  if (share && typeof navigator.share === 'function') {
    share.hidden = false;
    share.addEventListener('click', async () => {
      report('');
      try { await navigator.share({ title, text, url: link }); }
      catch (error) {
        if (error?.name !== 'AbortError') report(strings.failed);
      }
    });
  }
})();
