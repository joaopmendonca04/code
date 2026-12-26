(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const params = new URLSearchParams(location.search);
  const pollId = params.get('id');
  const poll = SondagemData.getPoll(pollId);

  function metadataRow(label, value) {
    return `<div><dt class="text-xs font-bold uppercase tracking-wider text-slate-500">${label}</dt><dd class="mt-1 font-semibold text-slate-800">${SondagemData.escapeHtml(value)}</dd></div>`;
  }

  function render() {
    if (!poll) {
      $('pollTitleHero').textContent = 'Sondagem não encontrada';
      $('pollHeroSummary').textContent = 'A ligação pode estar incorreta ou a sondagem já não está disponível.';
      $('pollContent').innerHTML = '<a class="font-bold text-lagoon-700 underline" href="index.html">Voltar à lista de sondagens</a>';
      return;
    }
    const status = SondagemData.getStatus(poll);
    $('pollTitleHero').textContent = poll.title;
    $('pollHeroSummary').textContent = poll.summary;
    const statusLabel = status === 'open' ? 'A decorrer' : status === 'upcoming' ? 'Ainda não abriu' : 'Encerrada';
    $('pollMetadata').innerHTML = metadataRow('Entidade promotora', poll.publisher) + metadataRow('Tipo de entidade', poll.publisherType) + metadataRow('Tema', poll.category) + metadataRow('Âmbito', poll.scope) + metadataRow('Publicada em', SondagemData.formatDate(poll.publishedAt)) + metadataRow(status === 'upcoming' ? 'Abre em' : 'Encerra em', SondagemData.formatDate(status === 'upcoming' ? poll.opensAt : poll.closesAt)) + metadataRow('Metodologia', poll.methodology) + metadataRow('Universo indicado', poll.audience);

    if (status === 'closed') {
      $('pollContent').innerHTML = `<span class="inline-flex rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-600">Sondagem encerrada</span><h2 class="mt-4 text-2xl font-extrabold text-navy-900">${SondagemData.escapeHtml(poll.question)}</h2><p class="mt-3 text-sm leading-6 text-slate-600">Esta sondagem já não aceita respostas.</p><a href="resultados.html?id=${encodeURIComponent(poll.id)}" class="mt-6 inline-flex rounded-xl bg-navy-900 px-5 py-3 text-sm font-bold text-white hover:bg-navy-800">Consultar resultados →</a>`;
      return;
    }
    if (status === 'upcoming') {
      $('pollContent').innerHTML = `<span class="inline-flex rounded-full bg-sky-50 px-3 py-1 text-xs font-bold text-sky-800">A abrir em breve</span><h2 class="mt-4 text-2xl font-extrabold text-navy-900">${SondagemData.escapeHtml(poll.question)}</h2><p class="mt-3 text-sm leading-6 text-slate-600">Esta sondagem abre a ${SondagemData.formatDate(poll.opensAt)}. Poderás responder a partir dessa data.</p><div class="mt-6 space-y-3">${poll.options.map((option) => `<div class="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">${SondagemData.escapeHtml(option.label)}</div>`).join('')}</div>`;
      return;
    }
    const existing = SondagemData.getVote(poll.id);
    if (existing) {
      const selected = poll.options.find((option) => option.id === existing.optionId);
      $('pollContent').innerHTML = `<div class="rounded-2xl border border-emerald-200 bg-emerald-50 p-5"><p class="text-sm font-bold text-emerald-900">Resposta registada neste navegador</p><p class="mt-2 text-sm leading-6 text-emerald-800">Obrigado pela participação. A opção que selecionaste foi: <strong>${SondagemData.escapeHtml(selected ? selected.label : '—')}</strong>.</p></div><h2 class="mt-6 text-xl font-extrabold text-navy-900">${SondagemData.escapeHtml(poll.question)}</h2><p class="mt-3 text-sm leading-6 text-slate-600">A tua resposta foi guardada localmente. Não é enviada para a entidade promotora nem agregada com respostas de outros visitantes nesta versão.</p>`;
      return;
    }
    $('pollContent').innerHTML = `<span class="inline-flex rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800">Sondagem aberta</span><h2 class="mt-4 text-2xl font-extrabold text-navy-900">${SondagemData.escapeHtml(poll.question)}</h2><p class="mt-3 text-sm leading-6 text-slate-600">${SondagemData.escapeHtml(poll.description)}</p><form id="voteForm" class="mt-6"><fieldset><legend class="text-sm font-bold text-navy-900">Seleciona uma opção</legend><div class="mt-3 space-y-3">${poll.options.map((option, index) => `<label class="flex cursor-pointer gap-3 rounded-xl border border-slate-200 bg-white p-4 transition hover:border-lagoon-500 hover:bg-lagoon-50"><input class="mt-1 h-4 w-4 accent-teal-700" type="radio" name="pollOption" value="${SondagemData.escapeHtml(option.id)}" ${index === 0 ? 'required' : ''}><span class="text-sm leading-6 text-slate-700">${SondagemData.escapeHtml(option.label)}</span></label>`).join('')}</div></fieldset><label class="mt-5 flex items-start gap-2 text-xs leading-5 text-slate-500"><input id="understood" type="checkbox" required class="mt-1 accent-teal-700"><span>Compreendo que esta é uma sondagem voluntária de demonstração e que a minha resposta ficará guardada apenas neste navegador.</span></label><button type="submit" class="mt-5 inline-flex w-full items-center justify-center rounded-xl bg-lagoon-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-lagoon-700">Submeter resposta</button><p id="voteMessage" class="mt-3 hidden rounded-xl p-3 text-sm" role="status" aria-live="polite"></p></form>`;
    $('voteForm').addEventListener('submit', (event) => {
      event.preventDefault();
      const selected = document.querySelector('input[name="pollOption"]:checked');
      if (!selected || !$('understood').checked) return;
      const result = SondagemData.castVote(poll.id, selected.value);
      if (result.ok) render();
      else {
        $('voteMessage').textContent = result.message;
        $('voteMessage').className = 'mt-3 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-900';
      }
    });
  }
  document.addEventListener('DOMContentLoaded', render);
})();
