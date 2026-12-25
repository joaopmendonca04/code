# Perguntas aos Deputados — notas de implementação

## O que já funciona no protótipo

- Carrega os deputados a partir de `../deputados.json`.
- Se o JSON não estiver disponível, apresenta quatro perfis claramente identificados como fictícios.
- Seleciona quatro deputados para o ciclo mensal, de forma pseudo-aleatória e estável durante esse mês.
- Tenta diversificar os grupos partidários na seleção mensal.
- Permite escolher qualquer deputado, não apenas os quatro em destaque.
- Permite submeter uma pergunta com tema e texto entre 20 e 500 caracteres.
- Permite apoiar uma pergunta uma vez por identificador local do navegador.
- O autor não pode apoiar a própria pergunta.
- Ao atingir dez apoios adicionais, a pergunta passa ao estado `qualified` (pronta para encaminhamento).
- Permite filtrar perguntas e pesquisar por texto, deputado ou tema.
- Guarda perguntas e apoios no `localStorage` do navegador.

## Limitações que não devem ser confundidas com o serviço final

O `localStorage` é local a cada navegador e pode ser alterado ou apagado pelo utilizador. Por isso:

- não existe partilha de perguntas entre cidadãos;
- não é possível confirmar que dez apoios correspondem a dez pessoas diferentes;
- não existe autenticação de cidadãos;
- não existe moderação real antes da publicação;
- atingir dez apoios não envia um email nem entrega a pergunta à Assembleia/deputado;
- não existe uma área autenticada para o deputado responder;
- a seleção mensal é calculada no cliente e não é um sorteio oficial nem um registo auditável.

## O que será necessário para produção

1. **Autenticação:** cada cidadão deve ter uma conta verificada de acordo com um método de autenticação e uma política de privacidade definidos pela entidade responsável.
2. **Base de dados:** guardar deputados, ciclos mensais, perguntas, apoios, respostas e histórico de encaminhamento.
3. **Regra de apoio no servidor:** criar uma restrição única sobre `(question_id, citizen_id)` e impedir que o autor apoie a própria pergunta. A contagem e a mudança para `qualified` têm de acontecer numa transação no servidor.
4. **Seleção mensal centralizada:** gerar e publicar a lista dos quatro deputados no servidor, guardar os critérios, a data e o resultado, e assegurar equilíbrio e possibilidade de auditoria.
5. **Moderação:** prever regras públicas, sinalização, análise de abuso, spam, linguagem ofensiva e dados pessoais de terceiros.
6. **Encaminhamento:** quando a pergunta atinge dez apoios válidos, criar um registo de envio e encaminhá-la por um canal institucional; só marcar `sent` depois de confirmação.
7. **Respostas:** disponibilizar uma área autenticada para o deputado ou equipa autorizada registar a resposta, com data e histórico público.
8. **Proteção de dados e acessibilidade:** definir prazos de conservação, minimização de dados, informação de privacidade, acessibilidade e mecanismos de recurso/moderação.

## Modelo de dados mínimo sugerido

- `deputies`: `id`, `name`, `party`, `electoral_circle`, `photo_url`, `active`.
- `monthly_featured_deputies`: `month`, `deputy_id`, `selection_method`, `published_at`.
- `questions`: `id`, `deputy_id`, `author_id`, `topic`, `body`, `status`, `created_at`, `qualified_at`, `sent_at`.
- `question_supports`: `question_id`, `citizen_id`, `created_at`, com unicidade em `(question_id, citizen_id)`.
- `question_answers`: `id`, `question_id`, `responder_id`, `body`, `created_at`.
- `question_events`: `question_id`, `event_type`, `actor_id`, `created_at`, `notes`.

Estados sugeridos: `pending_moderation`, `voting`, `qualified`, `sent`, `answered`, `rejected`, `closed`.
