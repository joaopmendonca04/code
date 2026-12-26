# Sondagens — protótipo de frontend

## Páginas
- `index.html`: lista e filtra sondagens por tema e estado.
- `responder.html?id=<id>`: apresenta a ficha técnica e permite submeter uma resposta.
- `resultados.html?id=<id>`: apresenta os resultados de sondagens encerradas.

## Dados e persistência
- `data.js`: contém os dados de demonstração e funções partilhadas.
- `lista.js`: pesquisa, filtros e cartões da listagem.
- `responder.js`: formulário de resposta e confirmação.
- `resultados.js`: apresentação dos resultados.
- As respostas são armazenadas em `localStorage` (`participacao_acores_sondagens_v1`). A limitação é por navegador, não por cidadão autenticado.

## Notas de transparência
- As entidades promotoras apresentadas são fictícias.
- Os resultados da sondagem encerrada são simulados e aparecem assinalados como fictícios.
- As respostas às sondagens abertas não são agregadas num servidor nem ficam visíveis noutros navegadores.
- A participação voluntária na plataforma não constitui, por si só, uma amostra representativa da população dos Açores.

## Antes de produção
Implementar backend, base de dados, autenticação, controlo de respostas duplicadas, registos de auditoria, regras de moderação, política de privacidade, proteção de dados e identificação verificável das entidades promotoras. A ficha de cada sondagem deve apresentar o universo, modo de recolha, datas, tipo de pergunta, opções, eventuais ponderações e limitações.
