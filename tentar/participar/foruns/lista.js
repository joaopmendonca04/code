(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const ISLANDS = ['Regional', 'Santa Maria', 'São Miguel', 'Terceira', 'Graciosa', 'São Jorge', 'Faial', 'Pico', 'Flores', 'Corvo'];
  const SUGGESTIONS_KEY = 'participacao_acores_sugestoes_foruns_v1';
  let forums = [];
  let activeStatus = 'all';

  document.addEventListener('DOMContentLoaded', init);

  function init() {
    if (!window.ForumData) return;
    forums = ForumData.loadForums();
    populateTopicFilter();
    renderAll();
    bindEvents();
  }

  function bindEvents() {
    ['forumSearch', 'topicFilter', 'islandFilter'].forEach((id) => $(id).addEventListener(id === 'forumSearch' ? 'input' : 'change', renderForums));
    document.querySelectorAll('.statusFilter').forEach((button) => {
      button.addEventListener('click', () => {
        activeStatus = button.dataset.status;
        document.querySelectorAll('.statusFilter').forEach((item) => {
          const active = item === button;
          item.className = active
            ? 'statusFilter rounded-full bg-navy-900 px-4 py-2 text-xs font-bold text-white'
            : 'statusFilter rounded-full border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100';
          item.setAttribute('aria-pressed', String(active));
        });
        renderForums();
      });
    });
    $('suggestionForm').addEventListener('submit', submitSuggestion);
    const menuToggle = $('menuToggle');
    if (menuToggle) menuToggle.addEventListener('click', () => {
      const menu = $('mobileMenu');
      const open = menu.classList.toggle('hidden') === false;
      menuToggle.setAttribute('aria-expanded', String(open));
      menuToggle.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
    });
    window.addEventListener('storage', (event) => {
      if (event.key === ForumData.STORAGE_KEY) { forums = ForumData.loadForums(); renderAll(); }
    });
  }

  function populateTopicFilter() {
    const topics = [...new Set(forums.map((forum) => forum.category).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pt'));
    $('topicFilter').innerHTML = '<option value="">Todos os temas</option>' + topics.map((topic) => `<option value="${ForumData.escapeHtml(topic)}">${ForumData.escapeHtml(topic)}</option>`).join('');
  }

  function renderAll() {
    renderStats();
    renderForums();
  }

  function renderStats() {
    $('openCount').textContent = String(forums.filter((forum) => forum.status !== 'closed').length);
    $('closedCount').textContent = String(forums.filter((forum) => forum.status === 'closed').length);
    $('contributionCount').textContent = String(forums.reduce((total, forum) => total + countContributions(forum.contributions), 0));
  }

  function countContributions(items = []) {
    return items.reduce((total, item) => total + 1 + (Array.isArray(item.replies) ? item.replies.length : 0), 0);
  }

  function renderForums() {
    const term = ForumData.normalise($('forumSearch').value);
    const topic = $('topicFilter').value;
    const island = $('islandFilter').value;
    const filtered = forums.filter((forum) => {
      const daysLeft = ForumData.daysRemaining(forum.closesAt);
      let matchesStatus = activeStatus === 'all';
      if (activeStatus === 'closed') matchesStatus = forum.status === 'closed';
      if (activeStatus === 'closing') matchesStatus = forum.status === 'closing' || (forum.status === 'open' && daysLeft !== null && daysLeft >= 0 && daysLeft <= 5);
      if (activeStatus === 'open') matchesStatus = forum.status === 'open' && (daysLeft === null || daysLeft > 5);
      const matchesTopic = !topic || forum.category === topic;
      // Fóruns de âmbito regional também aparecem quando se filtra uma ilha específica.
      const matchesIsland = !island || forum.island === island || forum.island === 'Regional';
      const haystack = ForumData.normalise(`${forum.title} ${forum.summary} ${forum.category} ${forum.island}`);
      return matchesStatus && matchesTopic && matchesIsland && (!term || haystack.includes(term));
    }).sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)) || new Date(b.createdAt) - new Date(a.createdAt));

    const container = $('forumList');
    if (!filtered.length) {
      container.innerHTML = '<div class="col-span-full rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center"><h3 class="font-extrabold text-navy-900">Não foram encontrados fóruns</h3><p class="mt-2 text-sm text-slate-500">Experimenta alterar os filtros ou a pesquisa.</p><button id="clearForumFilters" type="button" class="mt-4 rounded-xl bg-navy-900 px-4 py-2.5 text-sm font-bold text-white">Limpar filtros</button></div>';
      $('clearForumFilters').addEventListener('click', () => {
        $('forumSearch').value = '';
        $('topicFilter').value = '';
        $('islandFilter').value = '';
        activeStatus = 'all';
        document.querySelector('[data-status="all"]').click();
      });
      return;
    }
    container.innerHTML = filtered.map(renderForumCard).join('');
  }

  function renderForumCard(forum) {
    const status = ForumData.statusInfo(forum);
    const contributionCount = countContributions(forum.contributions);
    const participantIds = new Set();
    (forum.contributions || []).forEach((item) => {
      if (item.authorId) participantIds.add(item.authorId);
      (item.replies || []).forEach((reply) => { if (reply.authorId) participantIds.add(reply.authorId); });
    });
    const days = ForumData.daysRemaining(forum.closesAt);
    const deadline = forum.status === 'closed'
      ? `Encerrado em ${ForumData.formatDate(forum.closesAt)}`
      : days === 0 ? 'Termina hoje' : days === 1 ? 'Termina amanhã' : `Termina dentro de ${days} dias`;
    const target = forum.status === 'closed'
      ? `resultados.html?id=${encodeURIComponent(forum.id)}`
      : `detalhe.html?id=${encodeURIComponent(forum.id)}`;
    const action = forum.status === 'closed' ? 'Consultar síntese' : 'Entrar no debate';
    return `
      <article class="relative flex h-full flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white p-6 shadow-card transition hover:-translate-y-0.5 hover:shadow-soft">
        ${forum.featured && forum.status !== 'closed' ? '<span class="absolute right-5 top-5 rounded-full bg-sand-50 px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-amber-800">Em destaque</span>' : ''}
        <div class="flex flex-wrap items-center gap-2 pr-20 sm:pr-24"><span class="rounded-full bg-lagoon-50 px-3 py-1 text-[11px] font-extrabold text-lagoon-700">${ForumData.escapeHtml(forum.category)}</span><span class="rounded-full px-3 py-1 text-[11px] font-extrabold ${status.classes}">${status.label}</span></div>
        <h3 class="mt-4 text-xl font-extrabold leading-7 text-navy-900">${ForumData.escapeHtml(forum.title)}</h3>
        <p class="mt-3 flex-1 text-sm leading-6 text-slate-600">${ForumData.escapeHtml(forum.summary)}</p>
        <div class="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-slate-100 pt-4 text-xs text-slate-500"><span class="inline-flex items-center gap-1.5"><span aria-hidden="true">⌖</span>${ForumData.escapeHtml(forum.island || 'Regional')}</span><span>${contributionCount} contributos</span><span>${participantIds.size} participantes</span></div>
        <div class="mt-4 flex flex-wrap items-center justify-between gap-3"><span class="text-xs font-semibold ${forum.status === 'closed' ? 'text-slate-500' : 'text-amber-700'}">${ForumData.escapeHtml(deadline)}</span><a href="${target}" class="inline-flex items-center gap-2 rounded-xl bg-navy-900 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-navy-800">${action} <span aria-hidden="true">→</span></a></div>
      </article>`;
  }

  function submitSuggestion(event) {
    event.preventDefault();
    const title = $('suggestionTitle').value.trim();
    const topic = $('suggestionTopic').value;
    const island = $('suggestionIsland').value;
    const reason = $('suggestionReason').value.trim();
    if (title.length < 8 || reason.length < 20) return showSuggestionMessage('Indica um título com pelo menos 8 caracteres e uma explicação com pelo menos 20 caracteres.', false);
    let suggestions = [];
    try { suggestions = JSON.parse(localStorage.getItem(SUGGESTIONS_KEY) || '[]'); } catch (error) { suggestions = []; }
    suggestions.push({ id: ForumData.createId('sugestao'), title, topic, island, reason, createdAt: new Date().toISOString(), status: 'pending' });
    try {
      localStorage.setItem(SUGGESTIONS_KEY, JSON.stringify(suggestions));
      $('suggestionForm').reset();
      showSuggestionMessage('Sugestão guardada neste navegador. Nesta versão, ainda não é enviada à equipa da plataforma.', true);
    } catch (error) {
      showSuggestionMessage('Não foi possível guardar a sugestão neste navegador. Verifica o espaço disponível.', false);
    }
  }

  function showSuggestionMessage(message, success) {
    const box = $('suggestionMessage');
    box.textContent = message;
    box.className = success
      ? 'rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900'
      : 'rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-900';
  }
})();
