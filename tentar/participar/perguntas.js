/*
 * Perguntas aos Deputados — protótipo de frontend.
 *
 * ATENÇÃO: este ficheiro usa localStorage apenas para demonstração.
 * Não autentica cidadãos, não impede manipulação de votos e não envia perguntas.
 * Em produção, a seleção mensal, a contagem de apoios, a moderação e o envio
 * têm de ser feitos/verificados no servidor.
 */
(() => {
  'use strict';

  const REQUIRED_SUPPORTS = 10;
  const QUESTIONS_KEY = 'participacao-acores.questions.v1';
  const VISITOR_KEY = 'participacao-acores.demo-visitor.v1';
  const FEATURED_KEY_PREFIX = 'participacao-acores.featured.';
  const $ = (id) => document.getElementById(id);

  const demoDeputies = [
    { id: 'demo-deputy-1', nome: 'Deputado de demonstração 1', partido: 'Grupo de exemplo A', circulo: 'Ilha de exemplo', foto: '' },
    { id: 'demo-deputy-2', nome: 'Deputado de demonstração 2', partido: 'Grupo de exemplo B', circulo: 'Ilha de exemplo', foto: '' },
    { id: 'demo-deputy-3', nome: 'Deputado de demonstração 3', partido: 'Grupo de exemplo C', circulo: 'Ilha de exemplo', foto: '' },
    { id: 'demo-deputy-4', nome: 'Deputado de demonstração 4', partido: 'Grupo de exemplo D', circulo: 'Ilha de exemplo', foto: '' }
  ];

  let deputies = [];
  let featuredDeputies = [];
  let questions = [];
  let visitorId = '';
  let demoMode = false;
  let activeFilter = 'all';

  document.addEventListener('DOMContentLoaded', initialise);

  async function initialise() {
    setupNavigation();
    setupForm();
    setupFilters();
    visitorId = getOrCreateVisitorId();
    questions = loadQuestions();
    $('cycleLabel').textContent = `Ciclo mensal · ${formatMonth(new Date())}`;

    await loadDeputies();
    featuredDeputies = selectFeaturedDeputies(deputies);
    renderFeaturedDeputies();
    renderDeputyOptions();
    renderQuestions();
    renderStats();
    updatePrototypeNotice();
  }

  function setupNavigation() {
    const toggle = $('menuToggle');
    const menu = $('mobileMenu');
    if (toggle && menu) {
      toggle.addEventListener('click', () => {
        const opening = menu.classList.contains('hidden');
        menu.classList.toggle('hidden');
        toggle.setAttribute('aria-expanded', String(opening));
        toggle.setAttribute('aria-label', opening ? 'Fechar menu' : 'Abrir menu');
      });
    }
  }

  function setupForm() {
    $('showQuestionForm').addEventListener('click', () => {
      $('questionFormPanel').classList.remove('hidden');
      $('questionFormPanel').scrollIntoView({ behavior: 'smooth', block: 'center' });
      $('deputySelect').focus({ preventScroll: true });
    });

    const closeForm = () => {
      $('questionFormPanel').classList.add('hidden');
      clearFormMessage();
    };
    $('hideQuestionForm').addEventListener('click', closeForm);
    $('cancelQuestion').addEventListener('click', closeForm);

    $('questionText').addEventListener('input', () => {
      $('characterCount').textContent = `${$('questionText').value.length}/500`;
    });

    $('questionForm').addEventListener('submit', (event) => {
      event.preventDefault();
      createQuestion();
    });

    $('questionsList').addEventListener('click', (event) => {
      const button = event.target.closest('[data-support-id]');
      if (button) supportQuestion(button.dataset.supportId);
    });
  }

  function setupFilters() {
    document.querySelectorAll('.filterButton').forEach((button) => {
      button.addEventListener('click', () => {
        activeFilter = button.dataset.filter;
        document.querySelectorAll('.filterButton').forEach((item) => {
          const active = item === button;
          item.className = active
            ? 'filterButton rounded-full bg-navy-900 px-4 py-2 text-xs font-bold text-white'
            : 'filterButton rounded-full border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100';
        });
        renderQuestions();
      });
    });
    $('questionSearch').addEventListener('input', renderQuestions);
  }

  async function loadDeputies() {
    try {
      const response = await fetch('../deputados.json', { cache: 'no-store' });
      if (!response.ok) throw new Error(`Não foi possível carregar deputados.json (${response.status}).`);
      const data = await response.json();
      if (!Array.isArray(data)) throw new Error('O ficheiro deputados.json não contém uma lista.');

      deputies = data.map((item, index) => ({
        id: String(item.id ?? item.numero ?? `deputado-${index + 1}`),
        nome: String(item.nome ?? item.name ?? `Deputado ${index + 1}`),
        partido: String(item.partido ?? item.grupo_parlamentar ?? 'Partido não indicado'),
        circulo: String(item.circulo ?? item.circulo_eleitoral ?? 'Círculo não indicado'),
        foto: safeImageUrl(item.foto ?? item.fotografia ?? '')
      })).filter((item) => item.nome.trim());

      if (deputies.length === 0) throw new Error('Não foram encontrados deputados no ficheiro.');
      demoMode = false;
    } catch (error) {
      console.warn('Modo de demonstração ativo:', error.message);
      deputies = demoDeputies.slice();
      demoMode = true;
    }
  }

  function selectFeaturedDeputies(list) {
    if (list.length <= 4) return list.slice();
    const monthKey = getMonthKey(new Date());
    const storageKey = `${FEATURED_KEY_PREFIX}${monthKey}`;

    try {
      const storedIds = JSON.parse(localStorage.getItem(storageKey) || 'null');
      if (Array.isArray(storedIds) && storedIds.length === 4) {
        const stored = storedIds.map((id) => list.find((person) => person.id === id));
        if (stored.every(Boolean)) return stored;
      }
    } catch (error) {
      console.warn('Não foi possível ler a seleção mensal guardada.', error);
    }

    // Ordenação pseudo-aleatória, estável durante o mês e igual para a mesma lista.
    const ordered = list
      .map((person) => ({ person, score: hashString(`${monthKey}:${person.id}`) }))
      .sort((a, b) => a.score - b.score)
      .map((item) => item.person);

    // Primeira passagem: tentar escolher grupos partidários diferentes.
    const selected = [];
    const usedParties = new Set();
    for (const person of ordered) {
      const party = normalise(person.partido);
      if (!usedParties.has(party)) {
        selected.push(person);
        usedParties.add(party);
      }
      if (selected.length === 4) break;
    }
    // Segunda passagem: preencher os lugares que faltarem.
    for (const person of ordered) {
      if (selected.length === 4) break;
      if (!selected.some((item) => item.id === person.id)) selected.push(person);
    }

    try { localStorage.setItem(storageKey, JSON.stringify(selected.map((item) => item.id))); }
    catch (error) { console.warn('Não foi possível guardar a seleção mensal.', error); }
    return selected;
  }

  function renderFeaturedDeputies() {
    const container = $('featuredDeputies');
    if (!featuredDeputies.length) {
      container.innerHTML = '<p class="col-span-full rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-600">Não existem deputados disponíveis para apresentar.</p>';
      return;
    }

    container.innerHTML = featuredDeputies.map((deputy, index) => {
      const image = deputy.foto
        ? `<img src="${escapeHtml(deputy.foto)}" alt="Fotografia de ${escapeHtml(deputy.nome)}" class="h-20 w-20 shrink-0 rounded-2xl object-cover object-top bg-slate-100">`
        : `<div class="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-lagoon-50 text-2xl font-extrabold text-lagoon-700" aria-hidden="true">${escapeHtml(initials(deputy.nome))}</div>`;
      return `
        <article class="rounded-2xl border border-slate-200 bg-white p-4 shadow-card transition hover:-translate-y-0.5 hover:shadow-soft">
          <div class="flex items-center gap-3">${image}<div class="min-w-0"><p class="text-[10px] font-extrabold uppercase tracking-[.16em] text-lagoon-700">Em destaque ${index + 1}</p><h3 class="mt-1 line-clamp-2 text-sm font-extrabold leading-5 text-navy-900">${escapeHtml(deputy.nome)}</h3><p class="mt-1 truncate text-xs text-slate-500">${escapeHtml(deputy.partido)}</p></div></div>
          <div class="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3"><span class="truncate text-xs text-slate-500">${escapeHtml(deputy.circulo)}</span><button type="button" data-ask-deputy="${escapeHtml(deputy.id)}" class="shrink-0 text-xs font-extrabold text-lagoon-700 hover:text-lagoon-600">Perguntar →</button></div>
        </article>`;
    }).join('');

    container.querySelectorAll('[data-ask-deputy]').forEach((button) => {
      button.addEventListener('click', () => {
        $('deputySelect').value = button.dataset.askDeputy;
        $('questionFormPanel').classList.remove('hidden');
        $('questionFormPanel').scrollIntoView({ behavior: 'smooth', block: 'center' });
        $('deputySelect').focus({ preventScroll: true });
      });
    });
  }

  function renderDeputyOptions() {
    const select = $('deputySelect');
    const featuredIds = new Set(featuredDeputies.map((person) => person.id));
    const featured = deputies.filter((person) => featuredIds.has(person.id));
    const others = deputies.filter((person) => !featuredIds.has(person.id));
    const options = [
      '<option value="">Seleciona um deputado</option>',
      '<optgroup label="Deputados em destaque este mês">',
      ...featured.map(deputyOption),
      '</optgroup>'
    ];
    if (others.length) options.push('<optgroup label="Todos os restantes deputados">', ...others.map(deputyOption), '</optgroup>');
    select.innerHTML = options.join('');
  }

  function deputyOption(person) {
    return `<option value="${escapeHtml(person.id)}">${escapeHtml(person.nome)} — ${escapeHtml(person.partido)}</option>`;
  }

  function createQuestion() {
    clearFormMessage();
    const deputyId = $('deputySelect').value;
    const topic = $('topicSelect').value;
    const text = $('questionText').value.trim().replace(/\s+/g, ' ');
    const deputy = deputies.find((person) => person.id === deputyId);

    if (!deputy) return showFormMessage('Seleciona um deputado.', 'error');
    if (!topic) return showFormMessage('Seleciona o tema da pergunta.', 'error');
    if (text.length < 20 || text.length > 500) return showFormMessage('A pergunta deve ter entre 20 e 500 caracteres.', 'error');

    const duplicate = questions.some((question) => question.deputyId === deputyId && question.status !== 'answered' && normalise(question.text) === normalise(text));
    if (duplicate) return showFormMessage('Já existe uma pergunta igual dirigida a este deputado. Consulta a lista antes de criar outra.', 'error');

    const question = {
      id: createId(),
      deputyId: deputy.id,
      deputyName: deputy.nome,
      deputyParty: deputy.partido,
      topic,
      text,
      authorId: visitorId,
      createdAt: new Date().toISOString(),
      supports: [],
      status: 'voting',
      qualifiedAt: null,
      sentAt: null,
      answer: null,
      answeredAt: null
    };

    questions.unshift(question);
    saveQuestions();
    $('questionForm').reset();
    $('characterCount').textContent = '0/500';
    showFormMessage('A tua pergunta foi adicionada ao protótipo. Neste momento só fica guardada neste navegador.', 'success');
    renderQuestions();
    renderStats();
    $('questionsList').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function supportQuestion(questionId) {
    const question = questions.find((item) => item.id === questionId);
    if (!question) return;
    if (question.authorId === visitorId) return;
    if (question.supports.includes(visitorId)) return;
    if (question.status !== 'voting') return;

    question.supports.push(visitorId);
    if (question.supports.length >= REQUIRED_SUPPORTS) {
      question.status = 'qualified';
      question.qualifiedAt = new Date().toISOString();
    }
    saveQuestions();
    renderQuestions();
    renderStats();
  }

  function renderQuestions() {
    const container = $('questionsList');
    const searchTerm = normalise($('questionSearch').value);
    const filtered = questions
      .filter((question) => activeFilter === 'all' || (activeFilter === 'answered' ? question.status === 'answered' : question.status === activeFilter))
      .filter((question) => !searchTerm || normalise(`${question.text} ${question.deputyName} ${question.topic}`).includes(searchTerm))
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    if (!filtered.length) {
      const message = questions.length === 0
        ? 'Ainda não existem perguntas. Sê a primeira pessoa a colocar uma questão.'
        : 'Não foram encontradas perguntas para este filtro ou pesquisa.';
      container.innerHTML = `<div class="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center"><div class="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-lagoon-50 text-2xl text-lagoon-700" aria-hidden="true">?</div><h3 class="mt-4 font-extrabold text-navy-900">Ainda sem perguntas nesta vista</h3><p class="mt-2 text-sm text-slate-500">${escapeHtml(message)}</p><button type="button" id="emptySubmitButton" class="mt-5 rounded-xl bg-lagoon-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-lagoon-700">Submeter uma pergunta</button></div>`;
      $('emptySubmitButton').addEventListener('click', () => {
        $('questionFormPanel').classList.remove('hidden');
        $('questionFormPanel').scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
      return;
    }

    container.innerHTML = filtered.map(renderQuestionCard).join('');
  }

  function renderQuestionCard(question) {
    const supportCount = question.supports.length;
    const remaining = Math.max(0, REQUIRED_SUPPORTS - supportCount);
    const progress = Math.min(100, (supportCount / REQUIRED_SUPPORTS) * 100);
    const isAuthor = question.authorId === visitorId;
    const hasSupported = question.supports.includes(visitorId);
    const isVoting = question.status === 'voting';
    const status = statusPresentation(question.status);
    let actionText = 'Apoiar pergunta';
    let actionDisabled = false;
    if (isAuthor) { actionText = 'A tua pergunta'; actionDisabled = true; }
    else if (hasSupported) { actionText = 'Já apoiaste'; actionDisabled = true; }
    else if (!isVoting) { actionText = 'Objetivo atingido'; actionDisabled = true; }

    const answerBlock = question.status === 'answered' && question.answer
      ? `<div class="mt-4 rounded-xl border border-emerald-100 bg-emerald-50 p-4"><p class="text-xs font-extrabold uppercase tracking-wider text-emerald-800">Resposta do deputado</p><p class="mt-2 whitespace-pre-wrap text-sm leading-6 text-emerald-950">${escapeHtml(question.answer)}</p>${question.answeredAt ? `<p class="mt-2 text-xs text-emerald-700">Respondida em ${escapeHtml(formatDate(question.answeredAt))}</p>` : ''}</div>`
      : '';

    const qualifiedNote = question.status === 'qualified' || question.status === 'sent' || question.status === 'answered'
      ? `<p class="mt-2 text-xs leading-5 text-emerald-800">${question.status === 'qualified' ? 'A pergunta atingiu os dez apoios adicionais e está pronta para encaminhamento.' : question.status === 'sent' ? 'A pergunta foi registada como enviada ao deputado.' : 'A pergunta recebeu uma resposta.'}</p>`
      : `<p class="mt-2 text-xs text-slate-500">${remaining === 1 ? 'Falta 1 apoio adicional.' : `Faltam ${remaining} apoios adicionais.`}</p>`;

    return `
      <article class="rounded-2xl border border-slate-200 bg-white p-5 shadow-card sm:p-6">
        <div class="flex flex-wrap items-center justify-between gap-2"><div class="flex flex-wrap items-center gap-2"><span class="rounded-full bg-lagoon-50 px-3 py-1 text-[11px] font-extrabold text-lagoon-700">${escapeHtml(question.topic)}</span><span class="text-xs text-slate-400">${escapeHtml(formatDate(question.createdAt))}</span></div><span class="rounded-full px-3 py-1 text-[11px] font-extrabold ${status.classes}">${status.label}</span></div>
        <h3 class="mt-4 text-base font-bold leading-7 text-navy-900 sm:text-lg">${escapeHtml(question.text)}</h3>
        <div class="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500"><span>Para: <strong class="text-slate-700">${escapeHtml(question.deputyName)}</strong></span><span>${escapeHtml(question.deputyParty || '')}</span></div>
        <div class="mt-5 grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end">
          <div><div class="flex items-center justify-between gap-3"><span class="text-sm font-extrabold text-navy-900">${supportCount} / ${REQUIRED_SUPPORTS} apoios</span><span class="text-xs font-semibold text-slate-500">${Math.round(progress)}%</span></div><div class="mt-2 h-2.5 overflow-hidden rounded-full bg-slate-100"><div class="meter-fill h-full rounded-full bg-lagoon-500" style="width:${progress}%"></div></div>${qualifiedNote}</div>
          <button type="button" data-support-id="${escapeHtml(question.id)}" ${actionDisabled ? 'disabled' : ''} class="rounded-xl px-5 py-3 text-sm font-extrabold transition ${actionDisabled ? 'cursor-not-allowed bg-slate-100 text-slate-400' : 'bg-navy-900 text-white hover:bg-navy-800'}">${actionText}</button>
        </div>
        ${answerBlock}
        ${question.status === 'qualified' ? '<p class="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-xs leading-5 text-emerald-900">Nota: neste protótipo, a qualificação não envia automaticamente a pergunta. O encaminhamento real será integrado numa fase posterior.</p>' : ''}
      </article>`;
  }

  function renderStats() {
    $('totalQuestions').textContent = String(questions.length);
    $('votingQuestions').textContent = String(questions.filter((item) => item.status === 'voting').length);
    $('qualifiedQuestions').textContent = String(questions.filter((item) => ['qualified', 'sent', 'answered'].includes(item.status)).length);
  }

  function updatePrototypeNotice() {
    const notice = $('prototypeNotice');
    const demoText = demoMode
      ? ' O ficheiro deputados.json não foi encontrado ou não pôde ser lido: os quatro nomes apresentados são fictícios e servem apenas para testar a interface.'
      : ' Os deputados são carregados do ficheiro deputados.json, mas a seleção e as perguntas continuam a funcionar apenas neste navegador.';
    notice.innerHTML = `<div class="flex gap-3"><span class="mt-0.5 text-lg" aria-hidden="true">ⓘ</span><div><strong>Protótipo de demonstração.</strong> As perguntas e os apoios ficam guardados apenas neste navegador. Ainda não existe autenticação de cidadãos nem envio real de perguntas aos deputados. Não introduzas dados pessoais ou sensíveis.${escapeHtml(demoText)}</div></div>`;
  }

  function loadQuestions() {
    try {
      const saved = JSON.parse(localStorage.getItem(QUESTIONS_KEY) || '[]');
      return Array.isArray(saved) ? saved.filter(isValidQuestion) : [];
    } catch (error) {
      console.warn('Não foi possível ler as perguntas guardadas.', error);
      return [];
    }
  }

  function saveQuestions() {
    try { localStorage.setItem(QUESTIONS_KEY, JSON.stringify(questions)); }
    catch (error) { showFormMessage('Não foi possível guardar a pergunta neste navegador. Verifica o espaço disponível.', 'error'); }
  }

  function isValidQuestion(question) {
    return question && typeof question.id === 'string' && typeof question.text === 'string' && Array.isArray(question.supports);
  }

  function getOrCreateVisitorId() {
    try {
      let id = localStorage.getItem(VISITOR_KEY);
      if (!id) {
        id = createId();
        localStorage.setItem(VISITOR_KEY, id);
      }
      return id;
    } catch (error) {
      return createId();
    }
  }

  function statusPresentation(status) {
    const map = {
      voting: { label: 'A recolher apoios', classes: 'bg-amber-50 text-amber-800' },
      qualified: { label: '10 apoios · pronta para encaminhamento', classes: 'bg-emerald-50 text-emerald-800' },
      sent: { label: 'Enviada ao deputado', classes: 'bg-sky-50 text-sky-800' },
      answered: { label: 'Respondida', classes: 'bg-violet-50 text-violet-800' }
    };
    return map[status] || map.voting;
  }

  function showFormMessage(message, type) {
    const box = $('formMessage');
    box.textContent = message;
    box.className = type === 'success'
      ? 'rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm leading-5 text-emerald-900'
      : 'rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm leading-5 text-rose-900';
  }

  function clearFormMessage() {
    const box = $('formMessage');
    box.textContent = '';
    box.className = 'hidden rounded-xl p-3 text-sm leading-5';
  }

  function formatMonth(date) {
    return new Intl.DateTimeFormat('pt-PT', { month: 'long', year: 'numeric' }).format(date);
  }

  function formatDate(value) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return 'Data não disponível';
    return new Intl.DateTimeFormat('pt-PT', { day: '2-digit', month: 'short', year: 'numeric' }).format(date);
  }

  function getMonthKey(date) {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
  }

  function hashString(value) {
    let hash = 2166136261;
    for (let index = 0; index < value.length; index += 1) {
      hash ^= value.charCodeAt(index);
      hash = Math.imul(hash, 16777619);
    }
    return hash >>> 0;
  }

  function createId() {
    if (window.crypto && typeof window.crypto.randomUUID === 'function') return window.crypto.randomUUID();
    return `q-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  }

  function initials(name) {
    return String(name).trim().split(/\s+/).slice(0, 2).map((part) => part.charAt(0)).join('').toUpperCase() || 'D';
  }

  function normalise(value) {
    return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  }

  function safeImageUrl(value) {
    const text = String(value || '').trim();
    if (!text) return '';
    try {
      const url = new URL(text, window.location.href);
      if (url.protocol === 'https:' || url.protocol === 'http:') return url.href;
      return '';
    } catch (error) { return ''; }
  }

  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, (character) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[character]);
  }
})();
