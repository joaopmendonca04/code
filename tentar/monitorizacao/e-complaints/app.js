(() => {
  'use strict';

  const API = '/api/complaints';
  const CATEGORY_LABELS = {
    transportes: 'Transportes e mobilidade', saude: 'Saúde', educacao: 'Educação',
    ambiente: 'Ambiente e resíduos', habitacao: 'Habitação',
    'servicos-publicos': 'Serviços públicos', acessibilidade: 'Acessibilidade', outro: 'Outro assunto'
  };
  const STATUS_LABELS = {
    received: 'Recebida', under_review: 'Em análise pela equipa', referred: 'Encaminhada para entidade competente',
    response_received: 'Resposta registada', closed: 'Encerrada', not_accepted: 'Não aceite para publicação'
  };
  const ISLANDS = ['Santa Maria','São Miguel','Terceira','Graciosa','São Jorge','Pico','Faial','Flores','Corvo','Regional'];
  const $ = (selector, root = document) => root.querySelector(selector);

  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  }
  function formatDate(value) {
    if (!value) return '—';
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat('pt-PT', { dateStyle: 'medium' }).format(date);
  }
  async function getJson(url, options = {}) {
    const response = await fetch(url, { cache: 'no-store', ...options, headers: { ...(options.headers || {}) } });
    let payload;
    try { payload = await response.json(); } catch { payload = {}; }
    if (!response.ok) throw new Error(payload.error || `Erro do servidor (${response.status}).`);
    return payload;
  }
  function statusClass(status) {
    if (status === 'referred' || status === 'response_received') return 'bg-emerald-50 text-emerald-800';
    if (status === 'closed') return 'bg-slate-100 text-slate-700';
    if (status === 'not_accepted') return 'bg-red-50 text-red-800';
    return 'bg-amber-50 text-amber-800';
  }

  // Página pública: lista de sinalizações aprovadas e autorizadas para publicação.
  const complaintsList = $('#complaintsList');
  if (complaintsList) initListing();
  async function initListing() {
    const search = $('#searchInput'), category = $('#categoryFilter'), island = $('#islandFilter');
    const loadError = $('#loadError');
    async function load() {
      complaintsList.innerHTML = '<div class="rounded-2xl border border-slate-200 bg-white p-8 text-sm text-slate-500">A carregar sinalizações públicas…</div>';
      loadError.classList.add('hidden');
      const params = new URLSearchParams();
      if (search.value.trim()) params.set('q', search.value.trim());
      if (category.value) params.set('category', category.value);
      if (island.value) params.set('island', island.value);
      try {
        const [items, stats] = await Promise.all([
          getJson(`${API}${params.toString() ? `?${params}` : ''}`),
          getJson(`${API}/stats`)
        ]);
        renderPublicList(items.items || []);
        renderStats(stats);
      } catch (error) {
        complaintsList.innerHTML = '';
        $('#emptyState').classList.add('hidden');
        loadError.textContent = `Não foi possível carregar as sinalizações. Confirma que o servidor Python está ativo. ${error.message}`;
        loadError.classList.remove('hidden');
      }
    }
    function renderPublicList(items) {
      $('#resultCount').textContent = `${items.length} registo(s)`;
      complaintsList.innerHTML = '';
      $('#emptyState').classList.toggle('hidden', items.length !== 0);
      for (const item of items) {
        const card = document.createElement('article');
        card.className = 'rounded-2xl border border-slate-200 bg-white p-5 shadow-card transition hover:-translate-y-0.5 hover:shadow-soft';
        const status = escapeHtml(item.status_label || STATUS_LABELS[item.status] || 'Em acompanhamento');
        card.innerHTML = `
          <div class="flex flex-wrap items-center justify-between gap-2"><span class="rounded-full bg-lagoon-50 px-3 py-1 text-xs font-bold text-lagoon-700">${escapeHtml(item.category_label || CATEGORY_LABELS[item.category])}</span><span class="rounded-full px-3 py-1 text-xs font-bold ${statusClass(item.status)}">${status}</span></div>
          <h3 class="mt-4 text-lg font-extrabold leading-snug text-navy-900">${escapeHtml(item.title)}</h3>
          <p class="mt-2 max-h-24 overflow-hidden text-sm leading-6 text-slate-600">${escapeHtml(item.description)}</p>
          <div class="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500"><span>⌖ ${escapeHtml(item.island)}${item.municipality ? ` · ${escapeHtml(item.municipality)}` : ''}</span><span>Atualizada: ${formatDate(item.updated_at)}</span></div>
          <div class="mt-5 flex items-center justify-between border-t border-slate-100 pt-4"><span class="font-mono text-xs text-slate-400">${escapeHtml(item.reference)}</span><a class="text-sm font-bold text-lagoon-700 hover:text-lagoon-800" href="detalhe.html?ref=${encodeURIComponent(item.reference)}">Ver sinalização →</a></div>`;
        complaintsList.appendChild(card);
      }
    }
    function renderStats(stats) {
      $('#statTotal').textContent = stats.total ?? 0;
      $('#statIslands').textContent = Object.keys(stats.by_island || {}).length;
      $('#statUpdated').textContent = new Intl.DateTimeFormat('pt-PT', { hour: '2-digit', minute: '2-digit' }).format(new Date());
      const container = $('#islandStats');
      const counts = stats.by_island || {};
      const entries = ISLANDS.filter(name => counts[name]).sort((a,b) => counts[b]-counts[a]);
      container.innerHTML = '';
      if (!entries.length) {
        container.innerHTML = '<p class="text-sm text-slate-500">Ainda não existem sinalizações públicas.</p>';
        return;
      }
      for (const name of entries) {
        const count = counts[name];
        const row = document.createElement('div');
        row.innerHTML = `<div class="mb-1 flex justify-between text-xs"><span class="font-semibold text-slate-700">${escapeHtml(name)}</span><span class="font-bold text-navy-900">${count}</span></div><div class="h-2 overflow-hidden rounded-full bg-slate-100"><div class="h-full rounded-full bg-lagoon-500" style="width:${Math.min(100, count / Math.max(...entries.map(i=>counts[i])) * 100)}%"></div></div>`;
        container.appendChild(row);
      }
    }
    let timer;
    [search, category, island].forEach(el => el.addEventListener(el === search ? 'input' : 'change', () => {
      clearTimeout(timer); timer = setTimeout(load, 180);
    }));
    load();
  }

  // Página de criação: recebe uma referência e um código privado mostrado uma única vez.
  const complaintForm = $('#complaintForm');
  if (complaintForm) {
    const errorBox = $('#formError');
    complaintForm.addEventListener('submit', async event => {
      event.preventDefault();
      errorBox.classList.add('hidden');
      const button = $('#submitButton');
      button.disabled = true; button.textContent = 'A enviar…';
      const form = new FormData(complaintForm);
      const payload = {
        title: form.get('title'), description: form.get('description'), category: form.get('category'),
        island: form.get('island'), municipality: form.get('municipality'), target_entity: form.get('target_entity'),
        allow_public: form.get('allow_public') === 'on', acknowledged: form.get('acknowledged') === 'on'
      };
      try {
        const result = await getJson(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
        $('#successMessage').textContent = result.message;
        $('#createdReference').textContent = result.reference;
        $('#createdAccessCode').textContent = result.access_code;
        $('#copyCredentials').dataset.text = `Referência: ${result.reference}\nCódigo de acesso: ${result.access_code}`;
        complaintForm.classList.add('hidden');
        $('#successPanel').classList.remove('hidden');
        window.scrollTo({ top: $('#successPanel').offsetTop - 30, behavior: 'smooth' });
      } catch (error) {
        errorBox.textContent = error.message || 'Não foi possível enviar a sinalização.';
        errorBox.classList.remove('hidden');
      } finally {
        button.disabled = false; button.textContent = 'Enviar sinalização';
      }
    });
    $('#copyCredentials')?.addEventListener('click', async event => {
      const text = event.currentTarget.dataset.text || '';
      try { await navigator.clipboard.writeText(text); event.currentTarget.textContent = 'Copiado!'; }
      catch { event.currentTarget.textContent = 'Seleciona e copia os códigos acima'; }
    });
  }

  // Área privada de acompanhamento: só devolve dados após validar a referência e o código.
  const trackForm = $('#trackForm');
  if (trackForm) {
    trackForm.addEventListener('submit', async event => {
      event.preventDefault();
      const error = $('#trackError'), button = $('#trackButton');
      error.classList.add('hidden'); $('#trackingResult').classList.add('hidden');
      const form = new FormData(trackForm);
      button.disabled = true; button.textContent = 'A consultar…';
      try {
        const result = await getJson(`${API}/track`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ reference: form.get('reference'), access_code: form.get('access_code') }) });
        $('#trackTitle').textContent = result.title;
        $('#trackStatus').textContent = result.status_label;
        $('#trackReference').textContent = `${result.reference} · Criada em ${formatDate(result.created_at)}`;
        $('#trackCategory').textContent = result.category_label;
        $('#trackIsland').textContent = result.island + (result.municipality ? ` · ${result.municipality}` : '');
        $('#trackModeration').textContent = result.moderation_label;
        $('#trackDescription').textContent = result.description;
        $('#trackUpdate').textContent = result.public_update;
        $('#trackUpdateBox').classList.toggle('hidden', !result.public_update);
        $('#trackPublicInfo').textContent = result.moderation_state === 'pending' ? 'A sinalização aguarda revisão. Ainda não está visível na listagem pública.' : (result.is_published ? 'A sinalização foi aprovada e está publicada de forma anonimizada.' : 'A sinalização permanece privada ou não foi aprovada para publicação.');
        $('#trackingResult').classList.remove('hidden');
      } catch (err) {
        error.textContent = err.message || 'Não foi possível consultar a sinalização. Confirma a referência e o código.';
        error.classList.remove('hidden');
      } finally { button.disabled = false; button.textContent = 'Consultar estado'; }
    });
  }

  // Detalhe público.
  const detailCard = $('#detailCard');
  if (detailCard) {
    const reference = new URLSearchParams(location.search).get('ref');
    if (!reference) showDetailError();
    else getJson(`${API}/${encodeURIComponent(reference)}`).then(item => {
      $('#detailCategory').textContent = item.category_label;
      $('#detailStatus').textContent = item.status_label;
      $('#detailStatus').className = `rounded-full px-3 py-1 text-xs font-bold ${statusClass(item.status)}`;
      $('#detailTitle').textContent = item.title;
      $('#detailMeta').textContent = `${item.reference} · ${item.island}${item.municipality ? ` · ${item.municipality}` : ''} · Atualizada em ${formatDate(item.updated_at)}`;
      $('#detailDescription').textContent = item.description;
      $('#detailUpdate').textContent = item.public_update;
      $('#detailUpdateBox').classList.toggle('hidden', !item.public_update);
      $('#detailLoading').classList.add('hidden'); detailCard.classList.remove('hidden');
    }).catch(showDetailError);
    function showDetailError() { $('#detailLoading')?.classList.add('hidden'); $('#detailError')?.classList.remove('hidden'); }
  }

  // Painel administrativo. O token permanece apenas na memória desta página.
  const adminLogin = $('#adminLogin');
  if (adminLogin) {
    let adminToken = '';
    const adminList = $('#adminList'), adminError = $('#adminError');
    async function loadAdmin() {
      const filter = $('#adminFilter').value;
      adminList.innerHTML = '<p class="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500">A carregar…</p>';
      const result = await getJson(`/api/admin/complaints?state=${encodeURIComponent(filter)}`, { headers: { 'X-Complaints-Admin-Token': adminToken } });
      renderAdmin(result.items || []);
    }
    function renderAdmin(items) {
      adminList.innerHTML = '';
      if (!items.length) { adminList.innerHTML = '<p class="rounded-2xl border border-slate-200 bg-white p-8 text-sm text-slate-500">Não existem registos neste filtro.</p>'; return; }
      for (const item of items) {
        const card = document.createElement('article'); card.className = 'rounded-2xl border border-slate-200 bg-white p-5 shadow-card';
        card.innerHTML = `<div class="flex flex-wrap justify-between gap-2"><span class="font-mono text-xs text-slate-500">${escapeHtml(item.reference)}</span><span class="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">${escapeHtml(item.moderation_state)}</span></div><h3 class="mt-3 text-lg font-extrabold text-navy-900">${escapeHtml(item.title)}</h3><p class="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-700">${escapeHtml(item.description)}</p><p class="mt-3 text-xs text-slate-500">${escapeHtml(item.category_label)} · ${escapeHtml(item.island)}${item.municipality ? ` · ${escapeHtml(item.municipality)}` : ''} · Publicação autorizada: ${item.allow_public ? 'Sim' : 'Não'}</p><div class="mt-5 grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2"><label class="block"><span class="mb-1 block text-xs font-bold text-slate-600">Decisão de moderação</span><select data-field="moderation" class="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"><option value="pending">Pendente</option><option value="approved">Aprovar</option><option value="rejected">Rejeitar</option></select></label><label class="block"><span class="mb-1 block text-xs font-bold text-slate-600">Estado do processo</span><select data-field="status" class="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"><option value="under_review">Em análise</option><option value="referred">Encaminhada</option><option value="response_received">Resposta registada</option><option value="closed">Encerrada</option></select></label><label class="flex items-start gap-2 text-sm sm:col-span-2"><input data-field="publish" type="checkbox" class="mt-1 h-4 w-4" ${item.is_published ? 'checked' : ''} ${item.allow_public ? '' : 'disabled'}><span>Publicar versão anonimizada na listagem pública (só permitido com consentimento expresso do cidadão).</span></label><label class="block sm:col-span-2"><span class="mb-1 block text-xs font-bold text-slate-600">Texto público anonimizado (obrigatório para publicar)</span><textarea data-field="publicDescription" rows="4" maxlength="5000" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" placeholder="Revê e remove nomes, contactos, moradas e qualquer dado identificativo">${escapeHtml(item.public_description || item.description)}</textarea><span class="text-xs text-slate-500">Este texto será mostrado publicamente em vez da descrição original.</span></label><label class="block sm:col-span-2"><span class="mb-1 block text-xs font-bold text-slate-600">Atualização pública (opcional)</span><textarea data-field="publicUpdate" rows="2" maxlength="1000" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" placeholder="Informação que poderá ser mostrada ao cidadão">${escapeHtml(item.public_update)}</textarea></label><label class="block sm:col-span-2"><span class="mb-1 block text-xs font-bold text-slate-600">Nota interna (não visível ao cidadão)</span><textarea data-field="internalNote" rows="2" maxlength="2000" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" placeholder="Registo interno da moderação">${escapeHtml(item.internal_note)}</textarea></label></div><div class="mt-4 flex items-center justify-between gap-3"><span data-field="saveMessage" class="text-xs text-slate-500"></span><button data-action="save" class="rounded-xl bg-navy-900 px-4 py-2.5 text-sm font-bold text-white hover:bg-navy-800">Guardar decisão</button></div>`;
        const moderation = card.querySelector('[data-field="moderation"]'); moderation.value = item.moderation_state;
        const status = card.querySelector('[data-field="status"]'); status.value = item.status === 'received' || item.status === 'not_accepted' ? 'under_review' : item.status;
        card.querySelector('[data-action="save"]').addEventListener('click', async () => {
          const saveButton = card.querySelector('[data-action="save"]'); const message = card.querySelector('[data-field="saveMessage"]');
          saveButton.disabled = true; saveButton.textContent = 'A guardar…'; message.textContent = '';
          const payload = {
            moderation_state: moderation.value, status: status.value,
            publish: card.querySelector('[data-field="publish"]').checked,
            public_description: card.querySelector('[data-field="publicDescription"]').value,
            public_update: card.querySelector('[data-field="publicUpdate"]').value,
            internal_note: card.querySelector('[data-field="internalNote"]').value
          };
          try {
            await getJson(`/api/admin/complaints/${encodeURIComponent(item.reference)}/moderate`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Complaints-Admin-Token': adminToken }, body: JSON.stringify(payload) });
            message.textContent = 'Decisão guardada.'; message.className = 'text-xs font-semibold text-emerald-700';
            await loadAdmin();
          } catch (error) { message.textContent = error.message; message.className = 'text-xs font-semibold text-red-700'; }
          finally { saveButton.disabled = false; saveButton.textContent = 'Guardar decisão'; }
        });
        adminList.appendChild(card);
      }
    }
    adminLogin.addEventListener('submit', async event => {
      event.preventDefault(); adminError.classList.add('hidden'); adminToken = $('#adminToken').value.trim();
      try { await loadAdmin(); } catch (error) { adminError.textContent = error.message; adminError.classList.remove('hidden'); adminList.innerHTML = ''; }
    });
    $('#adminFilter').addEventListener('change', async () => { if (!adminToken) return; try { await loadAdmin(); } catch (error) { adminError.textContent = error.message; adminError.classList.remove('hidden'); } });
  }
})();
