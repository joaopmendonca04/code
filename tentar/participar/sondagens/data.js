/* Dados demonstrativos das sondagens. A persistência é local a este navegador. */
(function () {
  'use strict';

  const VOTES_KEY = 'participacao_acores_sondagens_v1';

  const polls = [
    {
      id: 'mobilidade-interilhas-prioridades',
      title: 'Que prioridade deve orientar a melhoria da mobilidade interilhas?',
      summary: 'Uma pergunta sobre as necessidades que devem receber maior atenção na mobilidade entre ilhas.',
      description: 'A mobilidade marítima e aérea é essencial para a ligação entre as ilhas e para o acesso a serviços, trabalho, educação e cuidados de saúde. Esta sondagem procura conhecer a prioridade que os participantes consideram mais importante.',
      category: 'Transportes e mobilidade',
      scope: 'Regional',
      publisher: 'Entidade promotora de demonstração',
      publisherType: 'Entidade promotora (exemplo)',
      status: 'open',
      publishedAt: '2026-12-22T09:00:00-01:00',
      opensAt: '2026-12-22T09:00:00-01:00',
      closesAt: '2027-01-04T18:00:00-01:00',
      question: 'Qual destas áreas deveria receber prioridade?',
      options: [
        { id: 'reliability', label: 'Maior previsibilidade de horários e ligações' },
        { id: 'coordination', label: 'Melhor articulação entre transportes marítimos e aéreos' },
        { id: 'accessibility', label: 'Acessibilidade dos preços para residentes' },
        { id: 'information', label: 'Informação mais rápida sobre alterações e alternativas' }
      ],
      allowMultiple: false,
      methodology: 'Pergunta fechada, resposta única. Participação voluntária e aberta aos visitantes da demonstração.',
      audience: 'Pessoas que optem por participar nesta plataforma.',
      resultsNote: 'As respostas deste protótipo ficam apenas guardadas no navegador utilizado. Não constituem uma amostra representativa da população dos Açores.'
    },
    {
      id: 'habitação-jovem-medidas',
      title: 'Que medida deveria ser mais explorada para facilitar o acesso dos jovens à habitação?',
      summary: 'Recolha de opiniões sobre diferentes respostas possíveis ao desafio da habitação jovem.',
      description: 'O acesso à habitação pode envolver disponibilidade de arrendamento, custo, reabilitação e oferta adequada em diferentes ilhas. Esta sondagem recolhe uma preferência entre várias linhas de intervenção possíveis.',
      category: 'Habitação e juventude',
      scope: 'Regional',
      publisher: 'Entidade promotora de demonstração',
      publisherType: 'Entidade promotora (exemplo)',
      status: 'open',
      publishedAt: '2026-12-24T10:00:00-01:00',
      opensAt: '2026-12-24T10:00:00-01:00',
      closesAt: '2027-01-09T18:00:00-01:00',
      question: 'Qual destas medidas gostarias de ver mais explorada?',
      options: [
        { id: 'rental', label: 'Apoios ao arrendamento jovem' },
        { id: 'rehab', label: 'Reabilitação de imóveis devolutos para arrendamento acessível' },
        { id: 'cooperative', label: 'Incentivos a cooperativas e projetos de habitação colaborativa' },
        { id: 'construction', label: 'Mais oferta de habitação a custos controlados' }
      ],
      allowMultiple: false,
      methodology: 'Pergunta fechada, resposta única. Participação voluntária e aberta aos visitantes da demonstração.',
      audience: 'Pessoas que optem por participar nesta plataforma.',
      resultsNote: 'As respostas deste protótipo ficam apenas guardadas no navegador utilizado. Não constituem uma amostra representativa da população dos Açores.'
    },
    {
      id: 'turismo-comunidades',
      title: 'Que tema merece maior atenção na relação entre turismo e comunidades locais?',
      summary: 'Sondagem futura sobre os aspetos do turismo que os participantes gostariam de ver discutidos.',
      description: 'O turismo relaciona-se com emprego, ambiente, habitação, mobilidade e serviços locais. Esta sondagem será aberta na data indicada.',
      category: 'Turismo e ambiente',
      scope: 'Regional',
      publisher: 'Entidade promotora de demonstração',
      publisherType: 'Entidade promotora (exemplo)',
      status: 'upcoming',
      publishedAt: '2026-12-25T11:00:00-01:00',
      opensAt: '2026-12-31T09:00:00-01:00',
      closesAt: '2027-01-14T18:00:00-01:00',
      question: 'Que dimensão deveria merecer maior atenção?',
      options: [
        { id: 'environment', label: 'Proteção ambiental e ordenamento' },
        { id: 'housing', label: 'Impacto na habitação e no custo de vida' },
        { id: 'services', label: 'Capacidade dos serviços e infraestruturas' },
        { id: 'local-economy', label: 'Distribuição dos benefícios pela economia local' }
      ],
      allowMultiple: false,
      methodology: 'Pergunta fechada, resposta única. Participação voluntária.',
      audience: 'Pessoas que optem por participar nesta plataforma.',
      resultsNote: 'Os resultados serão apresentados após o encerramento da sondagem.'
    },
    {
      id: 'canais-participacao-resultados',
      title: 'Que forma de participação gostarias de utilizar com maior frequência?',
      summary: 'Sondagem encerrada de demonstração, com resultados fictícios para testar a apresentação dos dados.',
      description: 'Esta sondagem de exemplo demonstra como os resultados podem ser apresentados após o encerramento. Os números abaixo são inteiramente fictícios e não resultam de respostas reais.',
      category: 'Participação cidadã',
      scope: 'Regional',
      publisher: 'Entidade promotora de demonstração',
      publisherType: 'Entidade promotora (exemplo)',
      status: 'closed',
      publishedAt: '2026-11-21T09:00:00-01:00',
      opensAt: '2026-11-21T09:00:00-01:00',
      closesAt: '2026-12-14T18:00:00-01:00',
      question: 'Qual destas formas de participação te seria mais útil?',
      options: [
        { id: 'questions', label: 'Perguntas dirigidas aos deputados', sampleCount: 18 },
        { id: 'forums', label: 'Fóruns de discussão temática', sampleCount: 14 },
        { id: 'consultations', label: 'Consultas públicas', sampleCount: 9 },
        { id: 'polls', label: 'Sondagens e inquéritos', sampleCount: 7 }
      ],
      allowMultiple: false,
      methodology: 'Pergunta fechada, resposta única. Resultados inteiramente fictícios, incluídos apenas para demonstrar a visualização.',
      audience: 'Não aplicável: dados ilustrativos.',
      resultsNote: 'ATENÇÃO: os números e percentagens apresentados são simulados e não representam a opinião dos cidadãos dos Açores.'
    }
  ];

  function safeParse(value, fallback) {
    try { return value ? JSON.parse(value) : fallback; } catch (_) { return fallback; }
  }

  function getVotes() {
    return safeParse(localStorage.getItem(VOTES_KEY), {});
  }

  function getStatus(poll) {
    const now = Date.now();
    if (now < new Date(poll.opensAt).getTime()) return 'upcoming';
    if (now > new Date(poll.closesAt).getTime()) return 'closed';
    return 'open';
  }

  function getPoll(id) { return polls.find((poll) => poll.id === id) || null; }

  function getVote(id) {
    const votes = getVotes();
    return votes[id] || null;
  }

  function castVote(pollId, optionId) {
    const poll = getPoll(pollId);
    if (!poll) return { ok: false, message: 'A sondagem não foi encontrada.' };
    if (getStatus(poll) !== 'open') return { ok: false, message: 'Esta sondagem não está aberta para respostas.' };
    if (!poll.options.some((option) => option.id === optionId)) return { ok: false, message: 'Seleciona uma das opções disponíveis.' };
    const votes = getVotes();
    if (votes[pollId]) return { ok: false, message: 'Já foi registada uma resposta a esta sondagem neste navegador.' };
    votes[pollId] = { optionId, submittedAt: new Date().toISOString() };
    try {
      localStorage.setItem(VOTES_KEY, JSON.stringify(votes));
      return { ok: true, message: 'A tua resposta foi guardada neste navegador.' };
    } catch (_) {
      return { ok: false, message: 'Não foi possível guardar a resposta. Verifica as definições de armazenamento do navegador.' };
    }
  }

  function formatDate(value) {
    return new Intl.DateTimeFormat('pt-PT', { day: '2-digit', month: 'long', year: 'numeric' }).format(new Date(value));
  }

  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  }

  window.SondagemData = {
    polls,
    getPoll,
    getStatus,
    getVote,
    castVote,
    formatDate,
    escapeHtml
  };
})();
