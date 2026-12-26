/* Dados partilhados do protótipo de fóruns. Nesta fase, a persistência é local ao navegador. */
(function () {
  'use strict';

  const STORAGE_KEY = 'participacao_acores_foruns_v1';
  const VISITOR_KEY = 'participacao_acores_foruns_visitante_v1';

  function makeDate(daysFromNow) {
    const date = new Date();
    date.setDate(date.getDate() + daysFromNow);
    return date.toISOString();
  }

  function makeContribution(id, type, island, text, daysAgo, agree = 0, disagree = 0, relevant = 0) {
    return {
      id,
      author: 'Participante de demonstração',
      authorId: `demo-${id}`,
      type,
      island,
      text,
      createdAt: makeDate(-daysAgo),
      reactions: {
        agree: Array.from({ length: agree }, (_, index) => `demo-agree-${id}-${index}`),
        disagree: Array.from({ length: disagree }, (_, index) => `demo-disagree-${id}-${index}`),
        relevant: Array.from({ length: relevant }, (_, index) => `demo-relevant-${id}-${index}`)
      },
      replies: []
    };
  }

  function seedForums() {
    return [
      {
        id: 'transportes-interilhas',
        title: 'Como podemos melhorar os transportes interilhas nos Açores?',
        category: 'Transportes e mobilidade',
        island: 'Regional',
        status: 'open',
        featured: true,
        createdAt: makeDate(-5),
        closesAt: makeDate(15),
        summary: 'Partilha as dificuldades que encontras nas ligações marítimas e aéreas e propõe medidas para melhorar a mobilidade entre ilhas.',
        context: 'A mobilidade entre ilhas influencia o acesso ao trabalho, à educação, à saúde, ao turismo e a muitos serviços essenciais. Este debate procura reunir experiências concretas e propostas que possam ser consideradas no contexto regional.',
        question: 'Que mudanças deveriam ser prioritárias para tornar as deslocações entre ilhas mais previsíveis, acessíveis e adequadas às necessidades dos residentes?',
        contributions: [
          makeContribution('tr-c1', 'problem', 'Flores', 'Quando há alterações nas ligações, é difícil reorganizar consultas e compromissos fora da ilha. A comunicação atempada das alterações é uma parte importante do problema.', 4, 8, 0, 3),
          makeContribution('tr-c2', 'proposal', 'São Jorge', 'Seria útil existir uma página única, atualizada em tempo real, com horários, alterações, ligações disponíveis e informação sobre alternativas.', 3, 10, 0, 5),
          makeContribution('tr-c3', 'experience', 'Pico', 'A articulação entre barco e avião nem sempre é simples. Uma melhor coordenação dos horários podia reduzir esperas e viagens adicionais.', 2, 6, 1, 4)
        ]
      },
      {
        id: 'habitacao-jovem',
        title: 'Que respostas podem facilitar o acesso dos jovens à habitação?',
        category: 'Habitação e juventude',
        island: 'Regional',
        status: 'closing',
        featured: true,
        createdAt: makeDate(-12),
        closesAt: makeDate(3),
        summary: 'Debate os obstáculos no acesso à habitação e identifica soluções para arrendamento, construção e reabilitação.',
        context: 'O acesso à habitação envolve diferentes realidades nas ilhas e nos concelhos. O objetivo deste fórum é recolher experiências, identificar obstáculos e reunir alternativas que possam ser discutidas publicamente.',
        question: 'Que medidas concretas poderiam melhorar o acesso dos jovens a uma habitação adequada e a preços comportáveis?',
        contributions: [
          makeContribution('ha-c1', 'problem', 'São Miguel', 'Encontrar arrendamento com contrato estável e valores compatíveis com os salários é um dos obstáculos que vejo entre colegas.', 10, 12, 1, 4),
          makeContribution('ha-c2', 'proposal', 'Terceira', 'Poderiam ser estudados incentivos à recuperação de casas devolutas, associados a condições de arrendamento acessível durante um período definido.', 8, 15, 0, 6),
          makeContribution('ha-c3', 'argument-for', 'Faial', 'Apoiar cooperativas e soluções de habitação colaborativa pode complementar os programas de apoio individual.', 5, 7, 2, 3)
        ]
      },
      {
        id: 'turismo-sustentavel',
        title: 'Como equilibrar o turismo com a qualidade de vida nas ilhas?',
        category: 'Turismo e ambiente',
        island: 'Regional',
        status: 'closed',
        featured: false,
        createdAt: makeDate(-38),
        closesAt: makeDate(-8),
        summary: 'Uma discussão sobre ordenamento, capacidade dos serviços, emprego, ambiente e benefícios para as comunidades locais.',
        context: 'O turismo tem impactos económicos, sociais e ambientais que podem variar entre ilhas e localidades. Este fórum terminou a fase de participação e mantém os contributos disponíveis para consulta.',
        question: 'Que condições devem ser consideradas para que o desenvolvimento turístico beneficie as comunidades e respeite os limites ambientais?',
        contributions: [
          makeContribution('tu-c1', 'problem', 'São Miguel', 'Em alguns locais, a pressão sobre estacionamento, trânsito e recolha de resíduos é mais visível nos períodos de maior procura.', 30, 11, 0, 4),
          makeContribution('tu-c2', 'proposal', 'Flores', 'Os planos de visitação podiam distribuir melhor os fluxos ao longo do ano e apoiar negócios locais fora dos pontos mais procurados.', 25, 9, 1, 5),
          makeContribution('tu-c3', 'argument-against', 'Pico', 'É importante evitar regras iguais para todas as ilhas. A escala, a infraestrutura e a sensibilidade ambiental são diferentes.', 20, 6, 3, 4)
        ]
      },
      {
        id: 'cuidados-saude-proximidade',
        title: 'Como reforçar o acesso a cuidados de saúde de proximidade?',
        category: 'Saúde',
        island: 'Regional',
        status: 'open',
        featured: false,
        createdAt: makeDate(-2),
        closesAt: makeDate(25),
        summary: 'Identifica dificuldades no acesso a cuidados, acompanhamento e deslocações e apresenta ideias para melhorar a resposta local.',
        context: 'A prestação de cuidados em arquipélago envolve desafios de distância, escala e disponibilidade de profissionais. O fórum recolhe experiências e propostas de diferentes ilhas.',
        question: 'Que melhorias ajudariam as pessoas a obter cuidados de saúde adequados mais perto de casa?',
        contributions: [
          makeContribution('sa-c1', 'experience', 'Graciosa', 'A deslocação para consultas de especialidade pode exigir planeamento e custos adicionais. A teleconsulta pode ajudar em alguns casos, desde que exista acompanhamento presencial quando necessário.', 1, 5, 0, 3),
          makeContribution('sa-c2', 'proposal', 'Corvo', 'Talvez fosse útil publicar indicadores simples sobre tempos de espera e deslocações por tipo de consulta, para perceber melhor onde estão as necessidades.', 1, 4, 0, 2)
        ]
      }
    ];
  }

  function isValidForum(forum) {
    return forum && typeof forum.id === 'string' && typeof forum.title === 'string' && Array.isArray(forum.contributions);
  }

  function loadForums() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (!saved) {
        const initial = seedForums();
        localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
        return initial;
      }
      const parsed = JSON.parse(saved);
      return Array.isArray(parsed) ? parsed.filter(isValidForum) : seedForums();
    } catch (error) {
      console.warn('Não foi possível carregar os fóruns guardados.', error);
      return seedForums();
    }
  }

  function saveForums(forums) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(forums));
      return true;
    } catch (error) {
      console.warn('Não foi possível guardar os fóruns.', error);
      return false;
    }
  }

  function getVisitorId() {
    try {
      let id = localStorage.getItem(VISITOR_KEY);
      if (!id) {
        id = createId('visitante');
        localStorage.setItem(VISITOR_KEY, id);
      }
      return id;
    } catch (error) {
      return createId('visitante');
    }
  }

  function createId(prefix = 'id') {
    if (window.crypto && typeof window.crypto.randomUUID === 'function') return `${prefix}-${window.crypto.randomUUID()}`;
    return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  }

  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, (character) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[character]);
  }

  function normalise(value) {
    return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  }

  function formatDate(value, options = {}) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return 'Data não disponível';
    return new Intl.DateTimeFormat('pt-PT', { day: '2-digit', month: 'short', year: 'numeric', ...options }).format(date);
  }

  function daysRemaining(value) {
    const end = new Date(value).getTime();
    if (Number.isNaN(end)) return null;
    return Math.ceil((end - Date.now()) / 86400000);
  }

  function statusInfo(forum) {
    if (forum.status === 'closed') return { label: 'Encerrado', classes: 'bg-slate-100 text-slate-700', action: 'Consultar resultados' };
    const days = daysRemaining(forum.closesAt);
    if (forum.status === 'closing' || (days !== null && days >= 0 && days <= 5)) return { label: 'A encerrar', classes: 'bg-amber-50 text-amber-800', action: 'Participar no debate' };
    return { label: 'Aberto', classes: 'bg-emerald-50 text-emerald-800', action: 'Participar no debate' };
  }

  function contributionTypes() {
    return {
      problem: 'Problema identificado',
      experience: 'Experiência pessoal',
      proposal: 'Proposta de solução',
      'argument-for': 'Argumento a favor',
      'argument-against': 'Argumento contra'
    };
  }

  window.ForumData = {
    STORAGE_KEY,
    loadForums,
    saveForums,
    getVisitorId,
    createId,
    escapeHtml,
    normalise,
    formatDate,
    daysRemaining,
    statusInfo,
    contributionTypes
  };
})();
