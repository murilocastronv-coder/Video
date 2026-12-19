(() => {
  const standalone = navigator.standalone === true || window.matchMedia('(display-mode: standalone)').matches;
  if (window.WebToApk) for (const link of document.querySelectorAll('[data-iphone-install]')) link.remove();
  if (!standalone) return;
  for (const link of document.querySelectorAll('[data-iphone-install]')) link.remove();
  for (const card of document.querySelectorAll('.store-footer')) card.remove();
  const home = document.body?.dataset.iphoneGuide;
  if (['/','/en','/fr','/es'].includes(home)) location.replace(home);
})();
