# Agenda parlamentar com atualização automática

## O que foi acrescentado

- `agenda.html`, `agenda.css` e `agenda.js`: interface da agenda.
- `backend/scraper.py`: recolhe dados publicados nas páginas oficiais da ALRAA, tentando identificar reuniões, eventos e documentos.
- `server.py`: servidor local da plataforma e API JSON da agenda.
- `backend/agenda_cache.json`: cache criada automaticamente após a primeira recolha.

## Fontes utilizadas

1. Calendário: https://www.alra.pt/index.php/9-homepage-tabs/25-calendario
2. Agenda da Semana: https://www.alra.pt/index.php/destaques/1797-agenda-da-semana
3. Agenda Parlamentar: https://www.alra.pt/index.php/destaques/248-agenda-parlamentar

A página `agenda.alra.pt` que aparece na captura de ecrã é um domínio distinto. Não é ativada automaticamente porque a sua acessibilidade pública, estrutura e eventual necessidade de autenticação não puderam ser verificadas. Depois de confirmar que o acesso é público e permitido, podes ativá-la através da variável `ALRA_DETAILED_AGENDA_URL=https://agenda.alra.pt/`. O parser também tenta reconhecer entradas numeradas com estados como “Aprovado” e “Debate concluído`.

## Instalação local (Windows / macOS / Linux)

1. Instala Python 3.10 ou superior.
2. Abre um terminal na pasta `plataforma-acores`.
3. Cria um ambiente virtual:
   - Windows: `py -m venv .venv` e `.venv\\Scripts\\activate`
   - macOS/Linux: `python3 -m venv .venv` e `source .venv/bin/activate`
4. Instala dependências: `pip install -r requirements.txt`
5. Primeira recolha: `python backend/scraper.py`
6. Inicia o servidor: `python server.py`
7. Abre `http://127.0.0.1:8000` e escolhe **Agenda** no menu.

O servidor serve também os restantes ficheiros HTML, pelo que, para testar a API, não uses Live Server em simultâneo. A API fica no mesmo domínio (`/api/agenda`).

## Fonte complementar `agenda.alra.pt`

A captura de ecrã do projeto mostra o portal `agenda.alra.pt`. Para o incluir como fonte automática, confirma primeiro que o portal não exige autenticação e que a recolha automatizada é permitida. Depois define a variável de ambiente `ALRA_DETAILED_AGENDA_URL` com o URL HTTPS correspondente antes de iniciar o servidor ou executar a recolha. O backend só aceita um domínio HTTPS terminado em `alra.pt`.

## Atualização manual

Na página Agenda, o botão **Atualizar agora** faz `POST /api/agenda/refresh`. No servidor local, este endpoint aceita pedidos apenas do próprio computador. Se publicares o backend numa rede/servidor, define `AGENDA_ADMIN_TOKEN` e envia esse token no cabeçalho `X-Admin-Token`.

Também podes atualizar pelo terminal com `python backend/scraper.py`.

## Atualização automática a cada seis horas

Em Linux/macOS, adiciona ao cron (substitui o caminho pelo caminho real do projeto):

```cron
0 */6 * * * cd /caminho/plataforma-acores && /caminho/plataforma-acores/.venv/bin/python backend/scraper.py >> backend/refresh.log 2>&1
```

No Windows, cria uma tarefa no Agendador de Tarefas para executar `python backend/scraper.py` a cada seis horas, com a pasta do projeto como diretório de trabalho.

## Limitações e comportamento seguro

- O backend não inventa eventos, datas, estados ou resultados. Só mostra campos identificados na página de origem.
- Se a ALRAA estiver indisponível ou mudar a estrutura do site, a última cache válida é preservada e a página mostra um aviso.
- O scraper pode necessitar de ajuste caso a ALRAA altere o HTML. A extração foi construída com seletores e padrões genéricos, mas não foi possível validar uma recolha HTTP ao vivo neste ambiente de desenvolvimento.
- A página `agenda.alra.pt` mostrada na captura não é presumida como uma API pública. Pode ser ligada numa segunda fase, depois de confirmar se tem feed/exportação pública e as condições de acesso.
- Em produção, recomenda-se um serviço WSGI/ASGI robusto, HTTPS, logs, monitorização, rate limiting e uma política de recolha compatível com as condições do site oficial. O servidor incluído destina-se a desenvolvimento local.
