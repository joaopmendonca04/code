(() => {
  const API_URL = '/api/agenda';
  const state = { payload: null, tab: 'calendar' };
  const $ = (id) => document.getElementById(id);
  const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

  function formatDate(dateString) {
    if (!dateString) return { day: '—', month: '', year: '' };
    const date = new Date(`${dateString}T12:00:00`);
    if (Number.isNaN(date.getTime())) return { day: '—', month: '', year: '' };
    return { day: new Intl.DateTimeFormat('pt-PT', { day: '2-digit' }).format(date), month: new Intl.DateTimeFormat('pt-PT', { month: 'short' }).format(date).replace('.', ''), year: new Intl.DateTimeFormat('pt-PT', { year: 'numeric' }).format(date) };
  }
  function formatDateLong(dateString) {
    if (!dateString) return 'Data não indicada';
    const date = new Date(`${dateString}T12:00:00`);
    return Number.isNaN(date.getTime()) ? dateString : new Intl.DateTimeFormat('pt-PT', { day: 'numeric', month: 'long', year: 'numeric' }).format(date);
  }
  function formatUpdated(iso) {
    if (!iso) return 'Sem atualização';
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return 'Sem atualização';
    return new Intl.DateTimeFormat('pt-PT', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }).format(date);
  }
  function classifyType(event) {
    const text = `${event.type || ''} ${event.title || ''}`.toLowerCase();
    if (text.includes('plenário') || text.includes('período legislativo') || text.includes('sessão plenária')) return 'plenário';
    if (text.includes('comissão') || text.includes('audição')) return 'comissão';
    if (text.includes('presidente') || text.includes('presidência') || text.includes('vice-presidente')) return 'presidência';
    return 'outro';
  }
  function typeLabel(type) {
    return ({ plenário: 'Plenário', comissão: 'Comissão', presidência: 'Presidência', outro: 'Outro' })[type] || 'Atividade parlamentar';
  }
  function getFilteredEvents() {
    const events = state.payload?.events || [];
    const search = $('searchInput').value.trim().toLocaleLowerCase('pt-PT');
    const type = $('typeFilter').value;
    const period = $('periodFilter').value;
    const today = new Date().toISOString().slice(0, 10);
    return events.filter((event) => {
      const eventType = classifyType(event);
      if (type !== 'all' && eventType !== type) return false;
      if (search && !`${event.title} ${event.description || ''} ${event.type || ''} ${event.location || ''}`.toLocaleLowerCase('pt-PT').includes(search)) return false;
      if (period === 'upcoming' && event.date && event.date < today) return false;
      if (period === 'past' && event.date && event.date >= today) return false;
      return true;
    }).sort((a,b) => `${a.date || '9999'} ${a.time || ''}`.localeCompare(`${b.date || '9999'} ${b.time || ''}`));
  }
  function renderEvents() {
    const list = $('eventsList');
    const events = getFilteredEvents();
    $('eventSummary').textContent = `${events.length} ${events.length === 1 ? 'registo encontrado' : 'registos encontrados'} nas fontes oficiais.`;
    if (!events.length) {
      list.innerHTML = `<div class="empty-state"><strong>Não foram encontrados eventos.</strong><span>Experimenta alterar os filtros ou consulta diretamente o calendário oficial da ALRAA.</span><a class="text-link" href="https://www.alra.pt/index.php/9-homepage-tabs/25-calendario" target="_blank" rel="noopener">Consultar calendário oficial ↗</a></div>`;
      return;
    }
    list.innerHTML = events.map((event) => {
      const date = formatDate(event.date);
      const type = classifyType(event);
      const link = event.detail_url || event.source_url;
      const time = event.time ? `<span class="event-time">${escapeHtml(event.time)}</span>` : '';
      return `<article class="event-card">
        <div class="date-block"><span class="day">${escapeHtml(date.day)}</span><span class="month">${escapeHtml(date.month)}</span><span class="year">${escapeHtml(date.year)}</span></div>
        <div class="event-main"><div class="event-tags"><span class="tag">${escapeHtml(typeLabel(type))}</span>${event.status ? `<span class="tag ${event.status.toLowerCase().includes('rejeit') ? 'status-rejected' : event.status.toLowerCase().includes('aprov') ? 'status-approved' : 'neutral'}">${escapeHtml(event.status)}</span>` : ''}${event.location ? `<span class="tag neutral">${escapeHtml(event.location)}</span>` : ''}</div><h4 class="event-title">${escapeHtml(event.title)}</h4><p class="event-detail">${escapeHtml(event.description || event.source_name || 'Registo publicado pela ALRAA.')}</p></div>
        <div class="event-actions">${time}${link ? `<a class="event-link" href="${escapeHtml(link)}" target="_blank" rel="noopener">Fonte oficial ↗</a>` : ''}</div>
      </article>`;
    }).join('');
  }
  function renderDocuments() {
    const list = $('documentsList');
    const docs = state.payload?.documents || [];
    const workItems = (state.payload?.events || []).filter((event) => Boolean(event.status) || String(event.source_name || '').includes('Agenda detalhada'));
    if (!docs.length && !workItems.length) {
      list.innerHTML = `<div class="empty-state"><strong>Não foram identificados trabalhos ou documentos nesta atualização.</strong><span>Consulta a página oficial da Agenda Parlamentar para abrir convocatórias e documentos publicados.</span><a class="text-link" href="https://www.alra.pt/index.php/destaques/248-agenda-parlamentar" target="_blank" rel="noopener">Abrir Agenda Parlamentar ↗</a></div>`;
      return;
    }
    const workHtml = workItems.length ? `<div class="work-results"><h4 class="subsection-heading">Pontos da agenda e tramitação identificada</h4>${workItems.map((event) => {
      const date = formatDate(event.date);
      const link = event.detail_url || event.source_url;
      const statusClass = String(event.status || '').toLowerCase().includes('rejeit') ? 'status-rejected' : String(event.status || '').toLowerCase().includes('aprov') ? 'status-approved' : 'neutral';
      return `<article class="event-card"><div class="date-block"><span class="day">${escapeHtml(date.day)}</span><span class="month">${escapeHtml(date.month)}</span><span class="year">${escapeHtml(date.year)}</span></div><div class="event-main"><div class="event-tags"><span class="tag">${escapeHtml(typeLabel(classifyType(event)))}</span>${event.status ? `<span class="tag ${statusClass}">${escapeHtml(event.status)}</span>` : ''}</div><h4 class="event-title">${escapeHtml(event.title)}</h4><p class="event-detail">${escapeHtml(event.description || event.source_name || 'Item da agenda parlamentar.')}</p></div><div class="event-actions">${event.time ? `<span class="event-time">${escapeHtml(event.time)}</span>` : ''}<a class="event-link" href="${escapeHtml(link)}" target="_blank" rel="noopener">Fonte ↗</a></div></article>`;
    }).join('')}</div>` : '';
    const docsHtml = docs.length ? `<div class="document-results"><h4 class="subsection-heading">Documentos e convocatórias</h4>${docs.map((doc) => `<article class="document-card"><span class="document-icon">${String(doc.url || '').toLowerCase().includes('.pdf') ? 'PDF' : 'DOC'}</span><div class="document-info"><strong>${escapeHtml(doc.title)}</strong><span>${escapeHtml(doc.source_name || 'Assembleia Legislativa da Região Autónoma dos Açores')}</span></div><a class="event-link" href="${escapeHtml(doc.url)}" target="_blank" rel="noopener">Abrir documento ↗</a></article>`).join('')}</div>` : '';
    list.innerHTML = workHtml + docsHtml;
  }
  function renderMeta() {
    const meta = state.payload?.meta || {};
    const events = state.payload?.events || [];
    const today = new Date().toISOString().slice(0,10);
    const upcoming = events.filter((e) => e.date && e.date >= today).length;
    const meetings = events.filter((e) => classifyType(e) === 'comissão' || classifyType(e) === 'plenário').length;
    $('upcomingCount').textContent = String(upcoming);
    $('meetingCount').textContent = String(meetings);
    $('updatedAt').textContent = formatUpdated(meta.last_success || meta.last_checked);
    $('syncLabel').textContent = meta.last_success ? `Informação recolhida em ${formatUpdated(meta.last_success)}` : 'A aguardar primeira recolha de dados';
    const errors = (meta.sources || []).filter((s) => s.status !== 'ok');
    if (meta.status === 'needs_review') {
      $('apiError').classList.remove('hidden');
      $('apiError').textContent = meta.message || 'As páginas oficiais responderam, mas a estrutura do conteúdo não permitiu identificar eventos ou documentos. A última cache válida, quando existente, foi preservada.';
    } else if (errors.length) {
      $('apiError').classList.remove('hidden');
      $('apiError').textContent = `Algumas fontes não responderam nesta atualização: ${errors.map((s) => s.name).join(', ')}. Os registos em cache, quando existentes, continuam disponíveis.`;
    } else {
      $('apiError').classList.add('hidden');
    }
  }
  async function loadAgenda({ refresh = false } = {}) {
    const button = $('refreshButton');
    if (refresh) { button.disabled = true; button.innerHTML = '<span class="spinner"></span> A atualizar…'; }
    try {
      const response = await fetch(refresh ? '/api/agenda/refresh' : API_URL, refresh ? { method: 'POST', headers: { 'Content-Type': 'application/json' } } : { cache: 'no-store' });
      if (!response.ok) throw new Error(`O servidor respondeu com o código ${response.status}.`);
      state.payload = await response.json();
      renderMeta(); renderEvents(); renderDocuments();
    } catch (error) {
      $('syncLabel').textContent = 'Não foi possível contactar o backend da agenda';
      $('eventsList').innerHTML = `<div class="empty-state"><strong>A agenda ainda não está ligada ao backend.</strong><span>Inicia o servidor Python na pasta principal do projeto. Consulta o ficheiro LE-ME-AGENDA.md para as instruções.</span><span>${escapeHtml(error.message)}</span></div>`;
      $('documentsList').innerHTML = `<div class="empty-state"><strong>Documentos indisponíveis.</strong><span>Quando o backend estiver em execução, os documentos encontrados nas fontes oficiais aparecem aqui.</span></div>`;
    } finally {
      if (refresh) { button.disabled = false; button.innerHTML = '<span aria-hidden="true">↻</span> Atualizar agora'; }
    }
  }
  function activateTab(name) {
    state.tab = name;
    document.querySelectorAll('.tab').forEach((tab) => { const active = tab.dataset.tab === name; tab.classList.toggle('active', active); tab.setAttribute('aria-selected', String(active)); });
    $('calendarPanel').classList.toggle('hidden', name !== 'calendar');
    $('workPanel').classList.toggle('hidden', name !== 'work');
    $('participationPanel').classList.toggle('hidden', name !== 'participation');
    $('filterPanel')?.classList.toggle('hidden', name === 'participation');
  }
  document.querySelectorAll('.tab').forEach((tab) => tab.addEventListener('click', () => activateTab(tab.dataset.tab)));
  $('searchInput').addEventListener('input', renderEvents);
  $('typeFilter').addEventListener('change', renderEvents);
  $('periodFilter').addEventListener('change', renderEvents);
  $('refreshButton').addEventListener('click', () => loadAgenda({ refresh: true }));
  $('menuToggle').addEventListener('click', () => { const open = $('mainNav').classList.toggle('open'); $('menuToggle').setAttribute('aria-expanded', String(open)); });
  loadAgenda();
})();
