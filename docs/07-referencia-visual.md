# Referência visual aprovada

**A referência é o que está em produção (`main`)**, não um template do agente e não um protótipo. Este documento diz o que isso significa.

## O que é a versão aprovada (estilo do Treino, 27/12/2026)

O usuário escolheu o visual da aba Treino como o estilo do sistema e autorizou levá-lo às outras abas em cinco partes. A base (parte 1) foi aprovada e publicada em 27/12/2026.

- **Onde mora:** `src/styles/estilo.css`, importado por último. Vale só com `<html data-ui="v6" data-cor="...">`, que o app liga depois do login. Ele redefine os tokens `--v6-*` e `--rx-*`; não altera os valores de `:root` em `roxo.css`.
- **Uma cor por aba** (`src/components/rx/fundo.js`):

  | Cor | Abas |
  |---|---|
  | roxo | Painel, Foco, Perfil |
  | verde | Hábitos, Progresso |
  | azul/verde-água | Agenda, Maus hábitos, Espaços |
  | laranja | Treino (por dentro, a aparência Multicolor é o padrão) |
  | rosa | Alimentação, Comunidade |
  | dourado | Notas |

  Vermelho só para erro e para apagar.
- **Fundo de luz** (`src/components/rx/FundoDeLuz.jsx`): três luzes difusas na cor da aba, com movimento lento. A pessoa liga e desliga o movimento no menu.
- **Dois temas**, escuro e claro, pelo botão do topo (`src/components/rx/tema.js`). Toda tela tem de funcionar nos dois.
- **Fonte Inter.** Títulos grandes em dois tons e números grandes.
- **Botão principal:** no escuro, fundo claro com texto escuro; no claro, fundo escuro com texto branco.
- **Vidro** no menu lateral, no topo, na barra do celular, em botões, abas e alguns cartões. Os outros cartões são translúcidos e sem desfoque.
- **Menos caixas, mais listas.** Cartão para o que é destaque ou ação; texto e lista para o resto.
- **Cada módulo tem o seu destaque**, tirado do próprio conteúdo (o dia, a semana, o próximo compromisso).
- **Navegação:** barra lateral que recolhe para só ícones (chave `ethos_menu_recolhido`) no computador; barra de vidro com o "+" central no celular.
- **"+" único** (`src/components/rx/AcoesRapidas.jsx`): criar ou registrar qualquer coisa, só com as ações disponíveis para a pessoa.
- **Notificações:** sino com contador, painel com filtros por tipo e um cartão no Painel.
- **Tokens de `:root`** em `src/styles/roxo.css`: continuam valendo na entrada (login), no Portal admin e como base. Seus valores estão congelados em `tests/guard/approved-design.json`, e **o `npm test` falha se mudarem**.

## O que o usuário decidiu não levar do Treino
- Foto grande em todas as telas.
- O mesmo desenho repetido em todos os módulos.

## Andamento da migração
1. Base: publicada em 27/12/2026.
2. Painel e Hábitos.
3. Agenda e Foco.
4. Progresso, Maus hábitos, Alimentação e Notas.
5. Comunidade, Espaços, Perfil, configurações e janelas de criar.

Cada parte tem prévia e aprovação próprias antes de publicar. O Portal admin e o login ficam como estão.

## Estados conhecidos que NÃO são erro
- As abas de partes ainda não migradas têm a cor e o fundo novos, mas o desenho interno antigo.
- **Folhas antigas:** a Comunidade roda dentro de `.rx-sheet-dark` e as Notas dentro de `.rx-sheet-legacy`. Os modais de criação (`AddModal`) e de configurações ainda têm cores fixas.
- No tema escuro, a lista de escolha de vidro (`GlassSelect`) aparece preta. Fica para a parte 5.
- Nada disso é template a restaurar nem autorização para redesenhar sem pedido.

## Obsoleto (não usar como referência)
- A aparência da proposta 12 (lavanda como padrão, botões em degradê `#8B6CFF → #5B8CFF`, dock escuro, cartões foscos), substituída pelo estilo acima. Os tokens dela seguem só como base.
- O visual escuro único com a fonte Bricolage Grotesque (proposta 02).
- A paleta azul-marinho/ciano citada em `docs/00-briefing-antigravity.md`.
- O protótipo verde (`proposta-01`) e qualquer visual anterior ao roxo + azul.
- Telas e templates gerados por agentes em tarefas anteriores.

## Protótipos (fora do repositório, em `D:\Codes\Ethos-design`)
`proposta-12-nova-aparencia` é histórico. Qualquer proposta nova só entra em produção depois de: protótipo isolado → prévia → **aprovação do usuário**.

## Menu: módulos que devem existir
`dashboard`, `habits`, `calendar`, `workouts`, `focus`, `bad_habits`, `notes`, `telemetry`, `social`, `profile` (e `admin` para administradores).

Acrescentar é permitido; **remover ou esconder** não. O teste `tests/guard/design-baseline.test.ts` confere.

## Como propor uma mudança visual
1. Descreva o problema do usuário que a mudança resolve.
2. Faça o protótipo em pasta isolada (fora de `src/`), com dados fictícios identificados.
   Exceção em vigor: na migração em cinco partes, o usuário autorizou redesenhar direto no código, com prévia neste computador antes de publicar.
3. Mostre ao usuário (captura ou arquivo) e espere aprovação escrita.
4. Só então integre, reutilizando tokens e componentes, nos dois temas, e verifique desktop e celular.
5. Se mudar tokens ou a fonte, atualize `approved-design.json` **na mesma mudança, com a aprovação citada no commit**.
