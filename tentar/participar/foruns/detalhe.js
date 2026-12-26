(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const visitorId = ForumData.getVisitorId();
  const params = new URLSearchParams(window.location.search);
  const forumId = params.get('id');
  let forums = [];
  let forum = null;

  const reactionLabels = { agree: 'Concordo', disagree: 'Discordo', relevant: 'Relevante' };

  document.addEventListener('DOMContentLoaded', init);

  function init() {
    forums = ForumData.loadForums();
    forum = forums.find((item) => item.id === forumId);
    bindEvents();
    if (!forum) {
      $('forumHeader').innerHTML = '<div class="p-8"><h1 class="text-2xl font-extrabold text-navy-900">Fórum não encontrado</h1><p class="mt-2 text-sm text-slate-600">O debate que procuras não existe ou já não está disponível nesta versão.</p><a href="index.html" class="mt-5 inline-flex rounded-xl bg-navy-900 px-4 py-2.5 text-sm font-bold text-white">Ver todos os fóruns</a></div>';
      $('contributionComposer').classList.add('hidden');
      $('contributionsList').innerHTML = '';
      $('forumStats').classList.add('hidden');
      return;
    }
    renderAll();
  }

  function bindEvents() {
    $('contributionForm').addEventListener('submit', submitContribution);
    $('contributionText').addEventListener('input', () => { $('contributionCounter').textContent = `${$('contributionText').value.length}/1200`; });
    $('typeFilter').addEventListener('change', renderContributions);
    $('islandContributionFilter').addEventListener('change', renderContributions);
    $('sortFilter').addEventListener('change', renderContributions);
    $('contributionsList').addEventListener('click', handleContributionClick);
    $('contributionsList').addEventListener('submit', handleReplySubmit);
    const menuToggle = $('menuToggle');
    if (menuToggle) menuToggle.addEventListener('click', () => {
      const menu = $('mobileMenu');
      const open = menu.classList.toggle('hidden') === false;
      menuToggle.setAttribute('aria-expanded', String(open));
      menuToggle.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
    });
    window.addEventListener('storage', (event) => {
      if (event.key === ForumData.STORAGE_KEY) {
        forums = ForumData.loadForums();
        forum = forums.find((item) => item.id === forumId);
        if (forum) renderAll();
      }
    });
  }

  function renderAll() {
    renderHeader();
    renderStats();
    renderContributions();
  }

  function renderHeader() {
    const status = ForumData.statusInfo(forum);
    const days = ForumData.daysRemaining(forum.closesAt);
    const closed = forum.status === 'closed';
    $('forumStatusTop').textContent = status.label;
    $('forumStatusTop').className = `rounded-full px-3 py-1 text-xs font-extrabold ${status.classes}`;
    document.title = `${forum.title} | Fóruns — Participação Cidadã`;
    $('forumHeader').innerHTML = `
      <div class="h-2 bg-lagoon-500"></div>
      <div class="p-6 sm:p-8">
        <div class="flex flex-wrap items-center gap-2"><span class="rounded-full bg-lagoon-50 px-3 py-1 text-[11px] font-extrabold text-lagoon-700">${ForumData.escapeHtml(forum.category)}</span><span class="rounded-full px-3 py-1 text-[11px] font-extrabold ${status.classes}">${status.label}</span><span class="text-xs text-slate-400">Âmbito: ${ForumData.escapeHtml(forum.island || 'Regional')}</span></div>
        <h1 class="mt-4 max-w-4xl text-3xl font-extrabold leading-tight tracking-tight text-navy-900 sm:text-4xl">${ForumData.escapeHtml(forum.title)}</h1>
        <p class="mt-4 max-w-3xl text-sm leading-7 text-slate-600">${ForumData.escapeHtml(forum.context)}</p>
        <div class="mt-6 rounded-2xl border border-lagoon-100 bg-lagoon-50 p-5"><p class="text-xs font-extrabold uppercase tracking-[.16em] text-lagoon-700">Questão central</p><p class="mt-2 text-lg font-bold leading-7 text-navy-900">${ForumData.escapeHtml(forum.question)}</p></div>
        <div class="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-500"><span>Publicado em ${ForumData.formatDate(forum.createdAt)}</span><span>${closed ? `Participação encerrada em ${ForumData.formatDate(forum.closesAt)}` : days === 0 ? 'Último dia de participação' : days === 1 ? 'Termina amanhã' : `Termina dentro de ${days} dias`}</span></div>
        ${closed ? '<div class="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm leading-6 text-slate-700">Este fórum está encerrado. Já não é possível publicar novos contributos, mas podes consultar a discussão e a síntese descritiva.</div>' : ''}
      </div>`;
    if (closed) {
      $('contributionComposer').innerHTML = '<div class="rounded-2xl border border-slate-200 bg-slate-50 p-5"><h2 class="font-extrabold text-navy-900">Participação encerrada</h2><p class="mt-2 text-sm leading-6 text-slate-600">Este fórum já não recebe novos contributos. A discussão continua disponível para consulta.</p><a href="resultados.html?id=' + encodeURIComponent(forum.id) + '" class="mt-4 inline-flex rounded-xl bg-navy-900 px-4 py-2.5 text-sm font-bold text-white hover:bg-navy-800">Consultar síntese e resultados</a></div>';
      $('resultsLink').classList.remove('hidden');
      $('resultsLink').href = `resultados.html?id=${encodeURIComponent(forum.id)}`;
    }
  }

  function getParticipants() {
    const ids = new Set();
    (forum.contributions || []).forEach((item) => {
      if (item.authorId) ids.add(item.authorId);
      (item.replies || []).forEach((reply) => { if (reply.authorId) ids.add(reply.authorId); });
    });
    return ids.size;
  }

  function countAllContributions() {
    return (forum.contributions || []).reduce((total, item) => total + 1 + (item.replies || []).length, 0);
  }

  function renderStats() {
    $('participantTotal').textContent = String(getParticipants());
    $('contributionTotal').textContent = String(countAllContributions());
    $('contributionSummary').textContent = `${countAllContributions()} contributos de ${getParticipants()} participantes neste protótipo.`;
    $('forumDeadline').textContent = forum.status === 'closed' ? `Encerrado em ${ForumData.formatDate(forum.closesAt)}` : `Até ${ForumData.formatDate(forum.closesAt)}`;
  }

  function renderContributions() {
    const type = $('typeFilter').value;
    const island = $('islandContributionFilter').value;
    const sort = $('sortFilter').value;
    let contributions = (forum.contributions || []).filter((item) => (!type || item.type === type) && (!island || item.island === island));
    contributions = contributions.slice().sort((a, b) => {
      if (sort === 'relevant') return reactionTotal(b) - reactionTotal(a) || new Date(b.createdAt) - new Date(a.createdAt);
      return new Date(b.createdAt) - new Date(a.createdAt);
    });
    const container = $('contributionsList');
    if (!contributions.length) {
      container.innerHTML = '<div class="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center"><h3 class="font-extrabold text-navy-900">Ainda não existem contributos nesta seleção</h3><p class="mt-2 text-sm text-slate-500">Experimenta alterar os filtros ou publica o primeiro contributo.</p></div>';
      return;
    }
    container.innerHTML = contributions.map(renderContribution).join('');
  }

  function reactionTotal(item) {
    const reactions = item.reactions || {};
    return ['agree', 'disagree', 'relevant'].reduce((total, key) => total + (Array.isArray(reactions[key]) ? reactions[key].length : 0), 0);
  }

  function renderContribution(item) {
    const types = ForumData.contributionTypes();
    const reactions = item.reactions || { agree: [], disagree: [], relevant: [] };
    const replyList = (item.replies || []).map((reply) => `
      <div class="ml-4 border-l-2 border-slate-200 py-2 pl-4 sm:ml-7">
        <div class="flex flex-wrap items-center gap-2"><span class="text-xs font-bold text-navy-900">${ForumData.escapeHtml(reply.author || 'Participante')}</span><span class="text-[11px] text-slate-400">${ForumData.formatDate(reply.createdAt)}</span></div>
        <p class="mt-1 whitespace-pre-wrap text-sm leading-6 text-slate-600">${ForumData.escapeHtml(reply.text)}</p>
      </div>`).join('');
    const selected = (key) => Array.isArray(reactions[key]) && reactions[key].includes(visitorId);
    return `
      <article class="rounded-2xl border border-slate-200 bg-white p-5 shadow-card sm:p-6" data-contribution-id="${ForumData.escapeHtml(item.id)}">
        <div class="flex flex-wrap items-center justify-between gap-2"><span class="rounded-full bg-slate-100 px-3 py-1 text-[11px] font-extrabold text-slate-600">${ForumData.escapeHtml(types[item.type] || 'Contributo')}</span><span class="text-xs text-slate-400">${ForumData.formatDate(item.createdAt)}</span></div>
        <div class="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500"><span class="font-bold text-navy-900">${ForumData.escapeHtml(item.author || 'Participante')}</span><span>${ForumData.escapeHtml(item.island || 'Âmbito regional não indicado')}</span></div>
        <p class="mt-3 whitespace-pre-wrap text-sm leading-7 text-slate-700">${ForumData.escapeHtml(item.text)}</p>
        <div class="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4"><div class="flex flex-wrap gap-2">${renderReactionButton(item.id, 'agree', 'Concordo', reactions.agree || [], selected('agree'))}${renderReactionButton(item.id, 'disagree', 'Discordo', reactions.disagree || [], selected('disagree'))}${renderReactionButton(item.id, 'relevant', 'Relevante', reactions.relevant || [], selected('relevant'))}</div><button type="button" data-reply-toggle="${ForumData.escapeHtml(item.id)}" class="text-xs font-extrabold text-lagoon-700 hover:text-lagoon-600">Responder (${(item.replies || []).length})</button></div>
        ${replyList ? `<div class="mt-3 space-y-1">${replyList}</div>` : ''}
        <form data-reply-form="${ForumData.escapeHtml(item.id)}" class="mt-3 hidden rounded-xl bg-slate-50 p-3"><label class="block"><span class="mb-1.5 block text-xs font-bold text-slate-600">A tua resposta</span><textarea name="replyText" required minlength="10" maxlength="500" rows="2" class="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-lagoon-600" placeholder="Responde com respeito e mantém-te no tema…"></textarea></label><div class="mt-2 flex justify-end"><button type="submit" class="rounded-lg bg-navy-900 px-4 py-2 text-xs font-bold text-white hover:bg-navy-800">Publicar resposta</button></div></form>
      </article>`;
  }

  function renderReactionButton(id, key, label, values, active) {
    const styles = active ? 'border-lagoon-500 bg-lagoon-50 text-lagoon-800' : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50';
    return `<button type="button" data-react="${key}" data-contribution="${ForumData.escapeHtml(id)}" aria-pressed="${active}" class="rounded-full border px-3 py-1.5 text-[11px] font-bold ${styles}">${label} · ${values.length}</button>`;
  }

  function handleContributionClick(event) {
    const reactionButton = event.target.closest('[data-react]');
    if (reactionButton) {
      toggleReaction(reactionButton.dataset.contribution, reactionButton.dataset.react);
      return;
    }
    const replyButton = event.target.closest('[data-reply-toggle]');
    if (replyButton) {
      const form = [...document.querySelectorAll('[data-reply-form]')].find((item) => item.dataset.replyForm === replyButton.dataset.replyToggle);
      if (form) {
        form.classList.toggle('hidden');
        if (!form.classList.contains('hidden')) form.querySelector('textarea').focus();
      }
    }
  }

  function toggleReaction(contributionId, reactionKey) {
    const item = forum.contributions.find((entry) => entry.id === contributionId);
    if (!item || !['agree', 'disagree', 'relevant'].includes(reactionKey)) return;
    item.reactions = item.reactions || { agree: [], disagree: [], relevant: [] };
    Object.keys(item.reactions).forEach((key) => {
      if (!Array.isArray(item.reactions[key])) item.reactions[key] = [];
    });
    const wasSelected = item.reactions[reactionKey].includes(visitorId);
    ['agree', 'disagree', 'relevant'].forEach((key) => {
      item.reactions[key] = item.reactions[key].filter((id) => id !== visitorId);
    });
    if (!wasSelected) item.reactions[reactionKey].push(visitorId);
    persistAndRender();
  }

  function handleReplySubmit(event) {
    const form = event.target.closest('[data-reply-form]');
    if (!form) return;
    event.preventDefault();
    const contributionId = form.dataset.replyForm;
    const text = new FormData(form).get('replyText').toString().trim();
    if (text.length < 10 || text.length > 500) return;
    const item = forum.contributions.find((entry) => entry.id === contributionId);
    if (!item) return;
    item.replies = Array.isArray(item.replies) ? item.replies : [];
    item.replies.push({ id: ForumData.createId('resposta'), author: 'Tu (neste navegador)', authorId: visitorId, text, createdAt: new Date().toISOString() });
    persistAndRender();
  }

  function submitContribution(event) {
    event.preventDefault();
    if (forum.status === 'closed') return;
    const type = $('contributionType').value;
    const island = $('contributionIsland').value;
    const text = $('contributionText').value.trim();
    if (text.length < 30 || text.length > 1200) return showMessage('O contributo deve ter entre 30 e 1200 caracteres.', false);
    forum.contributions.unshift({
      id: ForumData.createId('contributo'),
      author: 'Tu (neste navegador)',
      authorId: visitorId,
      type,
      island,
      text,
      createdAt: new Date().toISOString(),
      reactions: { agree: [], disagree: [], relevant: [] },
      replies: []
    });
    $('contributionForm').reset();
    $('contributionCounter').textContent = '0/1200';
    showMessage('Contributo publicado neste protótipo. Só fica visível neste navegador.', true);
    persistAndRender();
  }

  function persistAndRender() {
    forums = forums.map((item) => item.id === forum.id ? forum : item);
    const saved = ForumData.saveForums(forums);
    if (!saved) showMessage('Não foi possível guardar a alteração neste navegador.', false);
    renderStats();
    renderContributions();
  }

  function showMessage(message, success) {
    const box = $('contributionMessage');
    box.textContent = message;
    box.className = success
      ? 'rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900'
      : 'rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-900';
  }
})();
