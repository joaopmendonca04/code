(function () {
  'use strict';
  const P = window.Peticoes;
  const container = document.getElementById('petitionsList');
  const search = document.getElementById('searchPetitions');
  const theme = document.getElementById('filterTheme');
  const island = document.getElementById('filterIsland');
  const state = document.getElementById('filterState');
  const empty = document.getElementById('emptyState');

  function progressMarkup(count) {
    const pct = Math.min(100, Math.round((count / P.THRESHOLD) * 100));
    const reached = count >= P.THRESHOLD;
    return `<div class="mt-4"><div class="mb-2 flex items-center justify-between gap-3"><span class="text-sm font-bold text-navy-900">Contagem demonstrativa: ${count.toLocaleString('pt-PT')} / ${P.THRESHOLD}</span><span class="text-xs font-semibold ${reached ? 'text-lagoon-700' : 'text-slate-500'}">${reached ? 'Limiar atingido' : `${P.THRESHOLD - count} em falta`}</span></div><div class="h-2.5 overflow-hidden rounded-full bg-slate-100"><div class="h-full rounded-full ${reached ? 'bg-lagoon-600' : 'bg-sky-600'}" style="width:${pct}%"></div></div></div>`;
  }

  function card(petition) {
    const count = P.countFor(petition);
    const reached = count >= P.THRESHOLD;
    const badge = reached
      ? '<span class="rounded-full bg-lagoon-50 px-3 py-1 text-xs font-bold text-lagoon-700">Limiar de referência atingido</span>'
      : '<span class="rounded-full bg-sky-50 px-3 py-1 text-xs font-bold text-sky-700">A recolher assinaturas</span>';
    return `<article class="flex h-full flex-col rounded-3xl border border-slate-200 bg-white p-6 shadow-card transition hover:-translate-y-1 hover:shadow-soft">
      <div class="flex flex-wrap items-center justify-between gap-2">${badge}<span class="text-xs font-medium text-slate-500">${P.escapeHTML(petition.theme)} · ${P.escapeHTML(petition.island)}</span></div>
      <h3 class="mt-4 text-xl font-extrabold leading-snug text-navy-900">${P.escapeHTML(petition.title)}</h3>
      <p class="mt-3 flex-1 text-sm leading-6 text-slate-600">${P.escapeHTML(petition.summary)}</p>
      <div class="mt-4 border-t border-slate-100 pt-4"><p class="text-xs text-slate-500">Destinatário: <span class="font-semibold text-slate-700">${P.escapeHTML(petition.addressee)}</span></p>${progressMarkup(count)}
      <div class="mt-5 flex flex-wrap items-center justify-between gap-3"><span class="text-xs text-slate-500">Prazo: ${P.formatDate(petition.deadline)}</span><a href="detalhe.html?id=${encodeURIComponent(petition.id)}" class="inline-flex items-center gap-2 rounded-xl bg-navy-900 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-navy-800">Ver petição <span aria-hidden="true">→</span></a></div></div>
    </article>`;
  }

  function render() {
    const q = P.slugify(search.value);
    const selectedTheme = theme.value;
    const selectedIsland = island.value;
    const selectedState = state.value;
    const filtered = P.loadPetitions().filter(item => {
      const count = P.countFor(item);
      const reached = count >= P.THRESHOLD;
      const matchText = !q || P.slugify([item.title, item.summary, item.addressee, item.theme, item.island].join(' ')).includes(q);
      const matchTheme = !selectedTheme || item.theme === selectedTheme;
      const matchIsland = !selectedIsland || item.island === selectedIsland;
      const matchState = !selectedState || (selectedState === 'atingido' ? reached : !reached);
      return matchText && matchTheme && matchIsland && matchState;
    });
    container.innerHTML = filtered.map(card).join('');
    empty.classList.toggle('hidden', filtered.length > 0);
    document.getElementById('resultCount').textContent = `${filtered.length} ${filtered.length === 1 ? 'petição encontrada' : 'petições encontradas'}`;
  }

  [search, theme, island, state].forEach(el => el.addEventListener(el === search ? 'input' : 'change', render));
  document.getElementById('clearFilters').addEventListener('click', () => {
    search.value = ''; theme.value = ''; island.value = ''; state.value = ''; render();
  });
  render();
})();
