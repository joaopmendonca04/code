(function () {
  'use strict';
  const P = window.Peticoes;
  const list = document.getElementById('myPetitionsList');
  const items = P.getMyPetitions();
  if (!items.length) {
    list.innerHTML = '<div class="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center"><h2 class="text-lg font-bold text-navy-900">Ainda não criaste nenhuma petição neste navegador.</h2><p class="mt-2 text-sm text-slate-600">Podes começar por criar um rascunho local.</p><a href="criar.html" class="mt-5 inline-flex rounded-xl bg-lagoon-600 px-5 py-3 text-sm font-bold text-white">Criar petição</a></div>';
    return;
  }
  list.innerHTML = items.map(item => `<article class="rounded-2xl border border-slate-200 bg-white p-5 shadow-card"><span class="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800">Rascunho local</span><h2 class="mt-3 text-lg font-extrabold text-navy-900">${P.escapeHTML(item.title)}</h2><p class="mt-2 text-sm text-slate-600">${P.escapeHTML(item.summary)}</p><a href="detalhe.html?id=${encodeURIComponent(item.id)}" class="mt-4 inline-flex text-sm font-bold text-lagoon-700 underline">Ver rascunho →</a></article>`).join('');
})();
