(function () {
  'use strict';
  const params = new URLSearchParams(location.search);
  const poll = SondagemData.getPoll(params.get('id'));
  const $ = (id) => document.getElementById(id);

  function render() {
    if (!poll) {
      $('resultsTitle').textContent = 'Sondagem não encontrada';
      $('resultsSummary').textContent = 'A ligação pode estar incorreta ou a sondagem já não está disponível.';
      $('resultNotice').innerHTML = '<div class="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900">Não foi possível encontrar esta sondagem.</div>';
      $('resultsQuestion').textContent = '';
      return;
    }
    $('resultsTitle').textContent = poll.title;
    $('resultsSummary').textContent = `${poll.publisher} · ${poll.category} · ${poll.scope}`;
    $('resultsQuestion').textContent = poll.question;
    $('methodologyText').innerHTML = `<p><strong class="text-slate-800">Entidade promotora:</strong> ${SondagemData.escapeHtml(poll.publisher)}.</p><p><strong class="text-slate-800">Metodologia:</strong> ${SondagemData.escapeHtml(poll.methodology)}</p><p><strong class="text-slate-800">Universo:</strong> ${SondagemData.escapeHtml(poll.audience)}</p><p><strong class="text-slate-800">Período:</strong> ${SondagemData.formatDate(poll.opensAt)} a ${SondagemData.formatDate(poll.closesAt)}.</p>`;
    if (SondagemData.getStatus(poll) !== 'closed') {
      $('resultNotice').innerHTML = '<div class="rounded-xl border border-sky-200 bg-sky-50 p-4 text-sm leading-6 text-sky-950"><strong>A sondagem ainda não terminou.</strong> Os resultados serão apresentados depois do encerramento, para evitar que os resultados parciais influenciem as respostas.</div>';
      $('totalResponses').textContent = 'Ainda não há resultados públicos.';
      $('resultsBars').innerHTML = '<a class="inline-flex rounded-xl bg-lagoon-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-lagoon-700" href="responder.html?id=' + encodeURIComponent(poll.id) + '">Responder à sondagem →</a>';
      return;
    }
    const demo = poll.options.some((option) => Number.isFinite(option.sampleCount));
    if (!demo) {
      $('resultNotice').innerHTML = '<div class="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-950">Os resultados agregados ainda não estão disponíveis nesta versão demonstrativa.</div>';
      $('totalResponses').textContent = 'Sem dados agregados disponíveis.';
      $('resultsBars').innerHTML = '';
      return;
    }
    const total = poll.options.reduce((sum, option) => sum + (option.sampleCount || 0), 0);
    $('resultNotice').innerHTML = '<div class="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm leading-6 text-amber-950"><strong>Resultados fictícios para demonstração.</strong> Estes valores servem apenas para testar a apresentação dos resultados. Não correspondem a respostas reais nem representam a opinião dos cidadãos dos Açores.</div>';
    $('totalResponses').textContent = `${total} respostas simuladas · Sondagem encerrada a ${SondagemData.formatDate(poll.closesAt)}`;
    $('resultsBars').innerHTML = poll.options.map((option) => {
      const count = option.sampleCount || 0;
      const pct = total ? (count / total) * 100 : 0;
      return `<div><div class="mb-2 flex items-start justify-between gap-4"><span class="max-w-[75%] text-sm font-semibold leading-6 text-slate-700">${SondagemData.escapeHtml(option.label)}</span><span class="shrink-0 text-sm font-extrabold text-navy-900">${pct.toLocaleString('pt-PT', { maximumFractionDigits: 1 })}%</span></div><div class="h-3 overflow-hidden rounded-full bg-slate-100"><div class="h-full rounded-full bg-lagoon-600" style="width:${pct}%"></div></div><p class="mt-1 text-xs text-slate-500">${count} respostas simuladas</p></div>`;
    }).join('');
  }
  document.addEventListener('DOMContentLoaded', render);
})();
