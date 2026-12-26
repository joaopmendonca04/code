# E-complaints — sinalização cívica de problemas

## O que está incluído

- Página pública para consultar sinalizações anonimizadas e aprovadas.
- Formulário de submissão, com referência e código privado de acompanhamento.
- Consulta privada do estado através da referência e código.
- Painel administrativo para rever, aprovar/rejeitar, atualizar o estado e autorizar a publicação anonimizada.
- Base de dados SQLite criada automaticamente em `backend/complaints.sqlite`.

## Executar localmente (macOS)

Na pasta raiz `plataforma-acores`, com o ambiente virtual ativado:

```bash
python -m pip install -r requirements.txt
export COMPLAINTS_ADMIN_TOKEN='substitui-por-um-token-longo-e-aleatorio'
python server.py
```

Abre:

- `http://127.0.0.1:8000/monitorizacao/index.html`
- `http://127.0.0.1:8000/monitorizacao/e-complaints/index.html`
- `http://127.0.0.1:8000/monitorizacao/e-complaints/admin.html`

O painel de administração só funciona quando `COMPLAINTS_ADMIN_TOKEN` está definido no ambiente do processo que executa `server.py`. O token é introduzido na página de administração e mantido apenas em memória durante essa sessão.

## Fluxo

1. O cidadão envia uma sinalização. Não é pedido nome, email, telefone ou número de identificação.
2. O servidor guarda a sinalização como privada e pendente de moderação.
3. O cidadão recebe uma referência e um código de acesso; o código não é guardado em texto simples na base de dados.
4. A equipa revê a sinalização no painel administrativo.
5. A equipa só pode publicar uma versão anonimizada se o cidadão tiver dado consentimento expresso e se a equipa tiver removido qualquer dado pessoal do texto.
6. O cidadão acompanha o estado com a referência e o código privados.

## Limites importantes

Este módulo regista sinalizações cívicas na plataforma. Não constitui, por si só, uma reclamação formal junto de uma entidade pública, não garante encaminhamento e não é um canal de emergência. O formulário não aceita anexos nesta fase para reduzir riscos de exposição de dados pessoais.

A versão atual é adequada para desenvolvimento e demonstração local. Antes de disponibilizar na Internet, acrescenta HTTPS, autenticação forte da equipa, proteção contra abuso/rate limiting, cópias de segurança, política de retenção e eliminação, gestão de consentimento, registos de auditoria e revisão de privacidade/RGPD. O token partilhado é uma solução provisória para um protótipo, não substitui autenticação de utilizadores administrativos.

## Testes

```bash
python -m unittest backend.tests.test_complaints -v
```

## Instalação de dependências (inclui suporte de certificados do macOS)

O `requirements.txt` inclui `pip-system-certs` para ambientes macOS em que o Python precise de utilizar o repositório de certificados do sistema. Num ambiente virtual já ativo:

```bash
python -m pip install -r requirements.txt
```

Se estiveres a usar o backend localmente, define o token de administração no mesmo terminal antes de iniciar o servidor:

```bash
export COMPLAINTS_ADMIN_TOKEN='substitui-por-um-token-longo-e-aleatorio'
python server.py
```

Mantém o terminal aberto. Para aceder ao painel, abre `http://127.0.0.1:8000/monitorizacao/e-complaints/admin.html` e introduz o mesmo token.
