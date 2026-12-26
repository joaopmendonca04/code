(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const forumId = new URLSearchParams(window.location.search).get('id');
  document.addEventListener('DOMContentLoaded', init);

  function init() {
    const forums = ForumData.loadForums();
    const forum = forums.find((item) => item.id === forumId);
    if (!forum) {
      $('resultsHeader').innerHTML = '<h1 class="text-3xl font-extrabold">Fórum não encontrado</h1><p class="mt-3 text-sm text-slate-200">Não foi possível localizar este debate.</p>';
      return;
    }
    document.title = `Resultados: ${forum.title} | Participação Cidadã`;
    const phaseLabel = forum.status === 'closed' ? 'Fórum encerrado · Síntese demonstrativa' : 'Debate em curso · Indicadores provisórios';
    $('resultsHeader').innerHTML = `<p class="text-xs font-bold uppercase tracking-[.18em] text-teal-200">${phaseLabel}</p><h1 class="mt-3 max-w-4xl text-3xl font-extrabold leading-tight sm:text-4xl">${ForumData.escapeHtml(forum.title)}</h1><p class="mt-4 max-w-3xl text-sm leading-7 text-slate-200">${ForumData.escapeHtml(forum.summary)}</p><p class="mt-5 text-xs text-slate-300">Debate: ${ForumData.formatDate(forum.createdAt)} — ${ForumData.formatDate(forum.closesAt)}</p>`;
    const all = flattenContributions(forum.contributions || []);
    const participants = new Set(all.map((item) => item.authorId).filter(Boolean));
    const reactions = all.reduce((total, item) => total + Object.values(item.reactions || {}).reduce((sum, values) => sum + (Array.isArray(values) ? values.length : 0), 0), 0);
    $('participantsResult').textContent = String(participants.size);
    $('contributionsResult').textContent = String(all.length);
    $('reactionsResult').textContent = String(reactions);
    $('backToForum').href = `detalhe.html?id=${encodeURIComponent(forum.id)}`;
    renderTypes(all);
    renderIslands(all);
    renderProposals(all);
    renderAllContributions(all);
  }

  function flattenContributions(items) {
    const flattened = [];
    items.forEach((item) => {
      flattened.push({ ...item, isReply: false });
      (item.replies || []).forEach((reply) => flattened.push({ ...reply, type: 'reply', island: item.island, isReply: true }));
    });
    return flattened;
  }

  function renderTypes(items) {
    const labels = ForumData.contributionTypes();
    const counts = {};
    items.filter((item) => !item.isReply).forEach((item) => { counts[item.type] = (counts[item.type] || 0) + 1; });
    const entries = Object.entries(labels).map(([key, label]) => [label, counts[key] || 0]);
    const max = Math.max(1, ...entries.map((item) => item[1]));
    $('typeBreakdown').innerHTML = entries.map(([label, count]) => `<div><div class="mb-1.5 flex items-center justify-between gap-3 text-sm"><span class="font-semibold text-slate-700">${ForumData.escapeHtml(label)}</span><span class="font-extrabold text-navy-900">${count}</span></div><div class="h-2 overflow-hidden rounded-full bg-slate-100"><div class="h-full rounded-full bg-lagoon-500" style="width:${(count / max) * 100}%"></div></div></div>`).join('');
  }

  function renderIslands(items) {
    const counts = {};
    items.filter((item) => !item.isReply).forEach((item) => {
      const island = item.island || 'Não indicada / Regional';
      counts[island] = (counts[island] || 0) + 1;
    });
    const entries = Object.entries(counts).sort((a, b) => b[1] - a[1]);
    $('islandBreakdown').innerHTML = entries.length
      ? entries.map(([island, count]) => `<div class="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2.5"><span class="text-sm font-semibold text-slate-700">${ForumData.escapeHtml(island)}</span><span class="rounded-full bg-white px-2.5 py-1 text-xs font-extrabold text-navy-900">${count}</span></div>`).join('')
      : '<p class="text-sm text-slate-500">Não existem dados territoriais.</p>';
  }

  function renderProposals(items) {
    const proposals = items.filter((item) => !item.isReply && item.type === 'proposal');
    $('proposalList').innerHTML = proposals.length
      ? proposals.map((item) => `<article class="rounded-xl border border-slate-200 p-4"><p class="text-xs font-bold text-lagoon-700">${ForumData.escapeHtml(item.island || 'Âmbito não indicado')}</p><p class="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-700">${ForumData.escapeHtml(item.text)}</p></article>`).join('')
      : '<p class="text-sm leading-6 text-slate-500">Não foram identificadas propostas classificadas como solução neste debate.</p>';
  }

  function renderAllContributions(items) {
    $('allContributions').innerHTML = items.length
      ? items.slice().sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt)).map((item) => `<article class="rounded-xl border border-slate-200 p-4"><div class="flex flex-wrap items-center justify-between gap-2"><span class="text-xs font-bold text-navy-900">${ForumData.escapeHtml(item.author || 'Participante')}</span><span class="text-xs text-slate-400">${ForumData.formatDate(item.createdAt)}</span></div><p class="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-700">${ForumData.escapeHtml(item.text)}</p></article>`).join('')
      : '<p class="text-sm text-slate-500">Este fórum não recebeu contributos.</p>';
  }
})();
