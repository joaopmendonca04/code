# Fóruns de Discussão — protótipo

## Páginas
- `index.html`: pesquisa e filtros por estado, tema e âmbito territorial; cartões de fóruns; formulário de sugestão de tema.
- `detalhe.html?id=...`: descrição do debate, contributos, respostas e reações.
- `resultados.html?id=...`: síntese descritiva para fóruns encerrados.

## Ficheiros JavaScript
- `data.js`: dados demonstrativos, utilitários, identificador local e persistência.
- `lista.js`: listagem, filtros e submissão de sugestões.
- `detalhe.js`: contributos, respostas e reações.
- `resultados.js`: indicadores agregados e organização dos contributos.

## Persistência e limitações
Os dados são guardados no `localStorage` do navegador. Isto serve apenas para testar a interface. Outro cidadão, noutro navegador ou dispositivo, não verá as alterações. O identificador local não equivale a uma autenticação e não impede contas duplicadas ou manipulação.

Antes de disponibilizar publicamente, ligar a uma API e base de dados, implementar autenticação, controlo de permissões, validação no servidor, moderação, registo de auditoria, regras de retenção e mecanismo de denúncia. As métricas e sínteses desta versão são apenas descritivas e locais.

## Reiniciar os dados de demonstração
Para voltar aos dados iniciais, abre as ferramentas de programador do navegador e remove a chave `participacao_acores_foruns_v1` do `localStorage`. Para limpar também as sugestões, remove `participacao_acores_sugestoes_foruns_v1`.
