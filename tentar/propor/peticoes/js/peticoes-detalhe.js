(function () {
  'use strict';
  const P = window.Peticoes;
  const params = new URLSearchParams(location.search);
  const id = params.get('id');
  const root = document.getElementById('petitionDetail');
  const petition = P.getPetition(id);

  if (!petition) {
    root.innerHTML = '<div class="rounded-3xl border border-slate-200 bg-white p-8 text-center"><h1 class="text-2xl font-extrabold text-navy-900">Petição não encontrada</h1><p class="mt-2 text-slate-600">A ligação pode estar incorreta ou a petição já não está disponível neste navegador.</p><a href="index.html" class="mt-5 inline-flex rounded-xl bg-navy-900 px-5 py-3 text-sm font-bold text-white">Voltar às petições</a></div>';
    return;
  }

  function render() {
    const count = P.countFor(petition);
    const pct = Math.min(100, Math.round(count / P.THRESHOLD * 100));
    const reached = count >= P.THRESHOLD;
    const signed = P.hasSigned(petition.id);
    const buttonText = signed ? 'Assinatura de teste já registada' : 'Registar assinatura de teste';
    const warning = petition.sample
      ? '<div class="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900"><strong>Exemplo demonstrativo.</strong> Os números apresentados são fictícios e servem apenas para testar a interface.</div>'
      : '<div class="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900"><strong>Rascunho local.</strong> Esta petição foi criada neste navegador e ainda não foi publicada nem validada.</div>';

    root.innerHTML = `
      <div class="grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
        <article class="rounded-3xl border border-slate-200 bg-white p-6 shadow-card sm:p-8">
          <div class="flex flex-wrap items-center gap-2"><span class="rounded-full bg-lagoon-50 px-3 py-1 text-xs font-bold text-lagoon-700">${P.escapeHTML(petition.theme)}</span><span class="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">${P.escapeHTML(petition.island)}</span></div>
          <h1 class="mt-5 text-3xl font-extrabold leading-tight text-navy-900 sm:text-4xl">${P.escapeHTML(petition.title)}</h1>
          <p class="mt-4 text-base leading-7 text-slate-600">${P.escapeHTML(petition.summary)}</p>
          ${warning}
          <div class="mt-8 space-y-6">
            <section><h2 class="text-lg font-extrabold text-navy-900">Exposição e fundamentação</h2><p class="mt-2 whitespace-pre-line text-sm leading-7 text-slate-700">${P.escapeHTML(petition.description)}</p></section>
            <section><h2 class="text-lg font-extrabold text-navy-900">O que é solicitado?</h2><p class="mt-2 whitespace-pre-line text-sm leading-7 text-slate-700">${P.escapeHTML(petition.request)}</p></section>
          </div>
          <div class="mt-8 grid gap-4 rounded-2xl bg-slate-50 p-5 sm:grid-cols-2">
            <div><p class="text-xs font-bold uppercase tracking-wide text-slate-500">Destinatário</p><p class="mt-1 text-sm font-semibold text-slate-800">${P.escapeHTML(petition.addressee)}</p></div>
            <div><p class="text-xs font-bold uppercase tracking-wide text-slate-500">Promotor</p><p class="mt-1 text-sm font-semibold text-slate-800">${P.escapeHTML(petition.author)}</p></div>
            <div><p class="text-xs font-bold uppercase tracking-wide text-slate-500">Criada em</p><p class="mt-1 text-sm font-semibold text-slate-800">${P.formatDate(petition.createdAt)}</p></div>
            <div><p class="text-xs font-bold uppercase tracking-wide text-slate-500">Prazo indicado</p><p class="mt-1 text-sm font-semibold text-slate-800">${P.formatDate(petition.deadline)}</p></div>
          </div>
        </article>

        <aside class="h-fit rounded-3xl border border-slate-200 bg-white p-6 shadow-card">
          <p class="text-xs font-bold uppercase tracking-[.16em] text-lagoon-700">Apoio à petição</p>
          <p class="mt-3 text-4xl font-extrabold tabular-nums text-navy-900">${count.toLocaleString('pt-PT')}<span class="text-lg font-bold text-slate-400"> / ${P.THRESHOLD}</span></p>
          <p class="mt-1 text-sm text-slate-600">registos apresentados no protótipo</p>
          <div class="mt-4 h-3 overflow-hidden rounded-full bg-slate-100"><div class="h-full rounded-full ${reached ? 'bg-lagoon-600' : 'bg-sky-600'}" style="width:${pct}%"></div></div>
          <p class="mt-3 text-sm font-semibold ${reached ? 'text-lagoon-700' : 'text-slate-600'}">${reached ? 'Limiar de referência de 301 atingido no exemplo.' : `Faltam ${P.THRESHOLD - count} registos para atingir 301.`}</p>
          <div class="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-900">A assinatura de teste não verifica identidade, elegibilidade ou vontade do subscritor. Não é uma assinatura válida para efeitos legais e não é enviada à Assembleia.</div>
          <button id="demoSignButton" type="button" class="mt-5 w-full rounded-xl ${signed ? 'bg-slate-200 text-slate-500' : 'bg-lagoon-600 text-white hover:bg-lagoon-700'} px-4 py-3 text-sm font-bold transition" ${signed ? 'disabled' : ''}>${buttonText}</button>
          <p id="signMessage" class="mt-3 text-xs leading-5 text-slate-500" aria-live="polite">O botão serve apenas para testar a interação no teu navegador.</p>
          <a href="index.html" class="mt-6 inline-flex text-sm font-bold text-navy-800 underline">← Voltar à lista</a>
        </aside>
      </div>`;

    const button = document.getElementById('demoSignButton');
    const signMessage = document.getElementById('signMessage');
    button.addEventListener('click', () => {
      const result = P.addDemoSignature(petition.id);
      signMessage.textContent = result.message + ' Este registo não é uma assinatura legal.';
      if (result.ok) render();
    });
  }

  render();
})();
