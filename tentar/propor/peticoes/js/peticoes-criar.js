(function () {
  'use strict';
  const form = document.getElementById('petitionForm');
  const message = document.getElementById('formMessage');
  const submit = document.getElementById('submitPetition');

  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const data = Object.fromEntries(new FormData(form).entries());
    const petition = window.Peticoes.createPetition(data);
    message.className = 'mt-5 rounded-2xl border border-lagoon-200 bg-lagoon-50 p-4 text-sm text-lagoon-800';
    message.innerHTML = `<strong>Rascunho criado neste navegador.</strong><p class="mt-1">Esta petição ainda não foi publicada, validada nem submetida a qualquer entidade pública.</p><a class="mt-3 inline-flex font-bold underline" href="detalhe.html?id=${encodeURIComponent(petition.id)}">Ver rascunho →</a>`;
    message.classList.remove('hidden');
    submit.disabled = true;
    submit.classList.add('opacity-60', 'cursor-not-allowed');
    form.reset();
  });
})();
