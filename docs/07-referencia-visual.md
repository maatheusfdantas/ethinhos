# Referência visual aprovada

**A referência é o que está em produção (`main`)**, não um template do agente e não um protótipo. Este documento diz o que isso significa.

## O que é a versão aprovada (estilo do Treino, completa em 28/12/2026)

O usuário escolheu o visual da aba Treino como o estilo do sistema. A migração foi feita em cinco partes, cada uma aprovada por ele, e a última entrou no ar em 28/12/2026.

- **Onde mora:** `src/styles/estilo.css` (base) e as folhas `src/styles/estilo-*.css` (uma por grupo de telas; `estilo-janelas.css` cuida das janelas). O app liga `<html data-ui="v6" data-cor="...">`. A base redefine os tokens `--v6-*` e `--rx-*` e não altera os valores de `:root` em `roxo.css`.
- **Dois temas:** escuro (padrão) e claro, trocados no topo (`src/components/rx/tema.js`, chave `ethos_tema`). Toda tela tem de funcionar nos dois.
- **Uma cor por aba** (`src/components/rx/fundo.js`):

  | Cor | Abas |
  |---|---|
  | roxo | Painel, Foco, Perfil |
  | verde | Hábitos, Progresso |
  | azul/verde-água | Agenda, Maus hábitos, Espaços e modo profissional |
  | laranja | Treino (por dentro, a aparência Multicolor é o padrão: cada tipo de treino tem a sua cor) |
  | rosa | Alimentação, Comunidade |
  | dourado | Notas |

  Vermelho só para erro e para apagar.
- **Fundo de luz** (`src/components/rx/FundoDeLuz.jsx`): luzes difusas na cor da aba, com movimento lento que a pessoa pode desligar no menu.
- **Fonte Inter.** Títulos grandes em dois tons e números grandes. O degradê só pinta dentro da caixa do texto: ao criar um título assim, mantenha a folga à direita e embaixo (`estilo.css`), senão a última letra e o "ç" saem cortados.
- **Botão principal:** no escuro, fundo claro com texto escuro; no claro, fundo escuro com texto branco.
- **Vidro** (`src/components/liquid-glass/`, usado por `src/components/rx/Vidro.jsx`): só em controles, menu, topo e alguns cartões. Não edite os arquivos do kit. O seletor fechado usa a cor da tela; a lista aberta é de vidro.
- **Menos caixas, mais listas.** Cartão para destaque ou ação; texto e lista com fio para o resto. Nada de cartão dentro de cartão.
- **Cada módulo tem o seu destaque**, tirado do próprio conteúdo (o dia, a semana, a capa da turma, o cartão do @).
- **Ícones em relevo** (`src/components/rx/IconeRelevo.jsx`).
- **Navegação no computador:** três posições, escolhidas em Configurações (chave `ethos_menu_estilo`, código em `src/components/nav/`): **ao lado** (trilho de ícones, padrão), **no topo** e **embaixo**. As três continuam disponíveis.
- **Navegação no celular:** barra de vidro com o "+" no centro.
- **"+" único** (`src/components/rx/AcoesRapidas.jsx`): criar ou registrar qualquer coisa, só com as ações disponíveis para a pessoa.
- **Notificações:** sino com contador, painel com filtros por tipo e um cartão no Painel.
- **Aviso de versão nova** (`src/components/AvisoVersao.jsx`): fica embaixo, no centro, e só atualiza quando a pessoa toca no botão. Não aparece durante uma sessão de foco nem por cima de uma janela aberta.
- **Portal admin** (`src/styles/portal-admin.css`, tudo dentro de `.pa`): refeito e aprovado em 28/12/2026. Usa a paleta roxa do app de forma mais contida, nos dois temas, com menu próprio e cinco áreas: Início, Pessoas, Chamados, Profissionais e Sistema. É tela de trabalho: listas, fichas e ações, sem vidro nem números decorativos.
- **Tokens de `:root`** em `src/styles/roxo.css`: valem no login e como base. Estão congelados em `tests/guard/approved-design.json`, e **o `npm test` falha se mudarem**.

## O que o usuário decidiu não fazer
- Foto grande em todas as telas.
- O mesmo desenho repetido em todos os módulos.
- No Portal admin, trazer de volta o que saiu na reforma: planos e "Assinaturas Premium", backup, "Convidar / Liberar", partículas e cartões repetidos.
- A tela antiga do Treino. Desde 28/12/2026 a nova é a única, para todas as contas; não oferecer volta à antiga (`TreinoTab.jsx` só fica guardado no código).
- Boneco 3D mostrando os exercícios (encerrado em 27/12/2026; não retomar nem propor).

## Estados conhecidos que NÃO são erro
- O login tem visual próprio e ficou fora da migração.
- O Labex, dentro de Sistema no Portal admin, continua com o visual escuro antigo dele.
- O modo profissional ("Meu espaço") recebeu só a base do estilo (cor, títulos e textos).
- Restam no código telas e folhas antigas, como `AddModal`, `.rx-sheet-legacy` e `.rx-sheet-dark`. Não são modelo a copiar nem autorização para redesenhar ou apagar.

## Obsoleto (não usar como referência)
- A aparência da proposta 12 (22/11/2026): lavanda como padrão, botões em degradê `#8B6CFF → #5B8CFF`, barra lateral larga que recolhe, dock escuro, poeira no Painel. Os tokens dela seguem só como base.
- O visual escuro único com a fonte Bricolage Grotesque (proposta 02).
- A paleta azul-marinho/ciano citada em `docs/00-briefing-antigravity.md`.
- O protótipo verde (`proposta-01`) e qualquer visual anterior ao roxo + azul.
- Telas e templates gerados por agentes em tarefas anteriores.

## Protótipos
`D:\Codes\Ethos-design` (fora do repositório) é histórico. Qualquer proposta nova só entra em produção depois de: protótipo isolado → prévia → **aprovação do usuário**.

## Menu: módulos que devem existir
`dashboard`, `habits`, `calendar`, `workouts`, `focus`, `bad_habits`, `notes`, `telemetry`, `social`, `profile` (e `admin` para administradores).

Acrescentar é permitido; **remover ou esconder** não. O teste `tests/guard/design-baseline.test.ts` confere.

## Como propor uma mudança visual
1. Descreva o problema do usuário que a mudança resolve.
2. Faça o protótipo em pasta isolada (fora de `src/`), com dados fictícios identificados.
3. Mostre ao usuário (captura ou arquivo) e espere aprovação escrita.
4. Só então integre, reutilizando tokens e componentes, nos dois temas, e verifique desktop e celular.
5. Se mudar tokens ou a fonte, atualize `approved-design.json` **na mesma mudança, com a aprovação citada no commit**.
