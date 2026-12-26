(function () {
  'use strict';

  const PETITIONS_KEY = 'acores_peticoes_v1';
  const SIGNATURES_KEY = 'acores_peticoes_assinaturas_demo_v1';
  const THRESHOLD = 301;

  const SEED_PETITIONS = [
    {
      id: 'pet-transportes-interilhas',
      title: 'Melhorar a regularidade das ligações marítimas interilhas',
      summary: 'Solicita a análise de medidas para reforçar a previsibilidade e a regularidade das ligações marítimas entre as ilhas.',
      description: 'Os transportes marítimos são essenciais para a mobilidade de residentes, estudantes, trabalhadores e empresas. Esta petição solicita que sejam analisadas medidas para melhorar a regularidade das ligações, a comunicação de alterações e a articulação entre serviços.',
      request: 'Que sejam avaliadas e apresentadas medidas para melhorar a regularidade, previsibilidade e informação sobre as ligações marítimas interilhas.',
      addressee: 'Assembleia Legislativa da Região Autónoma dos Açores',
      theme: 'Transportes',
      island: 'Regional',
      author: 'Grupo de cidadãos',
      createdAt: '2026-12-01',
      deadline: '2027-02-28',
      sampleCount: 218,
      sample: true,
      status: 'Recolha de assinaturas'
    },
    {
      id: 'pet-habitacao-jovem',
      title: 'Medidas de apoio ao acesso à habitação por jovens açorianos',
      summary: 'Propõe a discussão de medidas que facilitem o acesso dos jovens à habitação na Região.',
      description: 'O acesso à habitação é uma preocupação para muitos jovens e famílias. Esta petição pretende promover a discussão de medidas regionais que respondam às dificuldades de acesso ao arrendamento e à habitação própria.',
      request: 'Que sejam estudadas e discutidas medidas regionais de apoio ao acesso à habitação por jovens.',
      addressee: 'Governo Regional dos Açores',
      theme: 'Habitação',
      island: 'Regional',
      author: 'Grupo de cidadãos',
      createdAt: '2026-12-04',
      deadline: '2027-03-15',
      sampleCount: 86,
      sample: true,
      status: 'Recolha de assinaturas'
    },
    {
      id: 'pet-saude-proximidade',
      title: 'Reforçar o acesso a cuidados de saúde de proximidade',
      summary: 'Pede a avaliação de soluções para melhorar o acesso a cuidados de saúde de proximidade nas várias ilhas.',
      description: 'As condições de acesso a cuidados de saúde podem variar entre ilhas e localidades. Esta petição solicita a avaliação de medidas que reforcem a proximidade, a continuidade dos cuidados e a informação disponibilizada aos utentes.',
      request: 'Que sejam avaliadas medidas para reforçar o acesso a cuidados de saúde de proximidade em todo o arquipélago.',
      addressee: 'Assembleia Legislativa da Região Autónoma dos Açores',
      theme: 'Saúde',
      island: 'Regional',
      author: 'Grupo de cidadãos',
      createdAt: '2026-11-10',
      deadline: '2026-12-20',
      sampleCount: 327,
      sample: true,
      status: 'Limiar de referência atingido'
    },
    {
      id: 'pet-costas-pico',
      title: 'Reforçar a proteção e limpeza da zona costeira do Pico',
      summary: 'Chama a atenção para a proteção do litoral e a necessidade de ações regulares de limpeza.',
      description: 'A zona costeira é um património ambiental, social e económico. Esta petição solicita a avaliação de ações de proteção, prevenção de resíduos e limpeza de zonas costeiras na ilha do Pico.',
      request: 'Que sejam avaliadas ações de proteção e limpeza da zona costeira na ilha do Pico.',
      addressee: 'Câmara Municipal / entidade competente',
      theme: 'Ambiente',
      island: 'Pico',
      author: 'Grupo de cidadãos',
      createdAt: '2026-12-12',
      deadline: '2027-01-31',
      sampleCount: 34,
      sample: true,
      status: 'Recolha de assinaturas'
    }
  ];

  function safeParse(value, fallback) {
    try { return value ? JSON.parse(value) : fallback; }
    catch (_) { return fallback; }
  }

  function loadPetitions() {
    const stored = safeParse(localStorage.getItem(PETITIONS_KEY), null);
    if (Array.isArray(stored)) return stored;
    localStorage.setItem(PETITIONS_KEY, JSON.stringify(SEED_PETITIONS));
    return SEED_PETITIONS.map(item => ({ ...item }));
  }

  function savePetitions(petitions) {
    localStorage.setItem(PETITIONS_KEY, JSON.stringify(petitions));
  }

  function loadSignatures() {
    const value = safeParse(localStorage.getItem(SIGNATURES_KEY), {});
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  }

  function countFor(petition) {
    const signatures = loadSignatures();
    const demoCount = signatures[petition.id] ? Object.keys(signatures[petition.id]).length : 0;
    return Number(petition.sampleCount || 0) + demoCount;
  }

  function hasSigned(petitionId) {
    const signatures = loadSignatures();
    return Boolean(signatures[petitionId] && signatures[petitionId].localDemo);
  }

  function addDemoSignature(petitionId) {
    const signatures = loadSignatures();
    if (signatures[petitionId] && signatures[petitionId].localDemo) {
      return { ok: false, message: 'Já registaste uma assinatura de demonstração nesta petição, neste navegador.' };
    }
    signatures[petitionId] = signatures[petitionId] || {};
    signatures[petitionId].localDemo = { createdAt: new Date().toISOString() };
    localStorage.setItem(SIGNATURES_KEY, JSON.stringify(signatures));
    return { ok: true, message: 'Assinatura de demonstração registada neste navegador.' };
  }

  function createPetition(formData) {
    const petitions = loadPetitions();
    const id = 'pet-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
    const petition = {
      id,
      title: formData.title.trim(),
      summary: formData.summary.trim(),
      description: formData.description.trim(),
      request: formData.request.trim(),
      addressee: formData.addressee.trim(),
      theme: formData.theme,
      island: formData.island,
      author: 'Criada neste navegador',
      createdAt: new Date().toISOString().slice(0, 10),
      deadline: formData.deadline,
      sampleCount: 0,
      sample: false,
      status: 'Rascunho local'
    };
    petitions.unshift(petition);
    savePetitions(petitions);
    return petition;
  }

  function getPetition(id) {
    return loadPetitions().find(item => item.id === id) || null;
  }

  function getMyPetitions() {
    return loadPetitions().filter(item => item.author === 'Criada neste navegador');
  }

  function escapeHTML(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, char => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[char]));
  }

  function formatDate(value) {
    if (!value) return '—';
    const date = new Date(value + 'T12:00:00');
    if (Number.isNaN(date.getTime())) return value;
    return new Intl.DateTimeFormat('pt-PT', { day: '2-digit', month: 'long', year: 'numeric' }).format(date);
  }

  function slugify(value) {
    return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  }

  window.Peticoes = {
    THRESHOLD,
    loadPetitions,
    savePetitions,
    countFor,
    hasSigned,
    addDemoSignature,
    createPetition,
    getPetition,
    getMyPetitions,
    escapeHTML,
    formatDate,
    slugify
  };
})();
