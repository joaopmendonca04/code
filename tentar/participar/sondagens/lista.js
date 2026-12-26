(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  let state = 'all';

  function statusInfo(status) {
    if (status === 'open') return { label: 'A decorrer', style: 'bg-emerald-50 text-emerald-800' };
    if (status === 'upcoming') return { label: 'A abrir', style: 'bg-sky-50 text-sky-800' };
    return { label: 'Encerrada', style: 'bg-slate-100 text-slate-600' };
  }

  function renderCard(poll) {
    const status = SondagemData.getStatus(poll);
    const badge = statusInfo(status);
    const dateLabel = status === 'upcoming' ? 'Abre a' : status === 'open' ? 'Termina a' : 'Encerrou a';
    const dateValue = status === 'upcoming' ? poll.opensAt : poll.closesAt;
    const localVote = SondagemData.getVote(poll.id);
    let actionText = status === 'closed' ? 'Ver resultados' : status === 'upcoming' ? 'Ver sondagem' : localVote ? 'Resposta registada' : 'Responder';
    let actionClass = status === 'closed' ? 'bg-slate-700 hover:bg-slate-800' : 'bg-lagoon-600 hover:bg-lagoon-700';
    const href = status === 'closed' ? `resultados.html?id=${encodeURIComponent(poll.id)}` : `responder.html?id=${encodeURIComponent(poll.id)}`;
    return `<article class="flex h-full flex-col rounded-3xl border border-slate-200 bg-white p-6 shadow-card transition hover:-translate-y-0.5 hover:shadow-soft">
      <div class="flex flex-wrap items-center gap-2"><span class="rounded-full bg-lagoon-50 px-3 py-1 text-[11px] font-extrabold text-lagoon-700">${SondagemData.escapeHtml(poll.category)}</span><span class="rounded-full px-3 py-1 text-[11px] font-extrabold ${badge.style}">${badge.label}</span></div>
      <h3 class="mt-4 text-xl font-extrabold leading-7 text-navy-900">${SondagemData.escapeHtml(poll.title)}</h3>
      <p class="mt-3 flex-1 text-sm leading-6 text-slate-600">${SondagemData.escapeHtml(poll.summary)}</p>
      <div class="mt-5 space-y-2 border-t border-slate-100 pt-4 text-xs text-slate-500"><p><strong class="text-slate-700">Entidade promotora:</strong> ${SondagemData.escapeHtml(poll.publisher)}</p><p><strong class="text-slate-700">Âmbito:</strong> ${SondagemData.escapeHtml(poll.scope)}</p><p><strong class="text-slate-700">${dateLabel}:</strong> ${SondagemData.formatDate(dateValue)}</p></div>
      <div class="mt-5 flex flex-wrap items-center justify-between gap-3"><span class="text-xs font-semibold ${localVote ? 'text-emerald-700' : 'text-slate-500'}">${localVote ? 'Já respondeste neste navegador' : poll.allowMultiple ? 'Resposta múltipla' : 'Uma resposta'}</span><a href="${href}" class="inline-flex items-center gap-2 rounded-xl ${actionClass} px-4 py-2.5 text-sm font-bold text-white transition">${actionText} <span aria-hidden="true">→</span></a></div>
    </article>`;
  }

  function render() {
    const search = ($('pollSearch').value || '').trim().toLocaleLowerCase('pt-PT');
    const category = $('categoryFilter').value;
    const results = SondagemData.polls.filter((poll) => {
      const status = SondagemData.getStatus(poll);
      const matchesState = state === 'all' || status === state;
      const matchesCategory = !category || poll.category === category;
      const text = `${poll.title} ${poll.summary} ${poll.publisher} ${poll.category}`.toLocaleLowerCase('pt-PT');
      return matchesState && matchesCategory && (!search || text.includes(search));
    });
    $('pollList').innerHTML = results.length ? results.map(renderCard).join('') : '<div class="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 lg:col-span-2">Não foram encontradas sondagens com estes filtros.</div>';
  }

  function init() {
    const counts = { open: 0, upcoming: 0, closed: 0 };
    const categories = [...new Set(SondagemData.polls.map((poll) => poll.category))].sort((a, b) => a.localeCompare(b, 'pt'));
    categories.forEach((category) => $('categoryFilter').add(new Option(category, category)));
    SondagemData.polls.forEach((poll) => { counts[SondagemData.getStatus(poll)] += 1; });
    $('openCount').textContent = counts.open;
    $('upcomingCount').textContent = counts.upcoming;
    $('closedCount').textContent = counts.closed;
    $('pollSearch').addEventListener('input', render);
    $('categoryFilter').addEventListener('change', render);
    document.querySelectorAll('.stateFilter').forEach((button) => button.addEventListener('click', () => {
      state = button.dataset.state;
      document.querySelectorAll('.stateFilter').forEach((item) => {
        const active = item === button;
        item.className = active ? 'stateFilter rounded-full bg-navy-900 px-4 py-2 text-xs font-bold text-white' : 'stateFilter rounded-full border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100';
        item.setAttribute('aria-pressed', String(active));
      });
      render();
    }));
    render();
  }
  document.addEventListener('DOMContentLoaded', init);
})();
