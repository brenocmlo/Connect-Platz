# Especificação & Roadmap: Cadastro de Imóveis pelo Aluguel ("Para Morar" vs. "Temporada"), Padronização de Cards e Edição Completa

> **Status:** Implementado & Compilado (Fases 1 a 5 Concluídas)  
> **Data:** 30/11/2026  
> **Projeto:** Connect Platz CRM & ERP  

---

## 1. Contexto, Intenção e Diagnóstico

Atualmente, o módulo `/crm/empreendimentos` foi desenhado originalmente sob a ótica de **Incorporação/Vendas** e adaptado parcialmente para **Aluguel**, gerando quatro problemas práticos:

1. **Duplicação de Badges (`TEMPORADA` + `🏖️ TEMPORADA`):** O `PropertyProductCard` renderiza sempre 2 pílulas no canto superior direito (`estagio` + `modalidade`). Para `VERANEIO_TEMPORADA`, quando `estagioObra` é nulo, `estagio` assume `"Temporada"` (azul) ao lado de `"🏖️ Temporada"` (âmbar). Além disso, o `propertyPayload.ts` sobrescreve `estagioObra: null` no `POST` com `"Lançamento"` ou `"Pronto para Morar"`, e o texto de WhatsApp (`buildFichaText`) gera `Status: Temporada · Temporada` (ou cai em `"Venda"` para `LOCACAO_ANUAL`).
2. **Ambiguidade entre "Para Morar" e "Temporada" no Aluguel:** O gestor de aluguel (`ADMINISTRADOR_ALUGUEL`) vê `+ Novo Empreendimento` como CTA principal (com campos de Construtora e Estágio da Obra iniciando em `"Lançamento"`, sem Condomínio/IPTU). Já em casas de rua para morar, não existe condomínio — logo Condomínio e IPTU precisam ser estritamente opcionais.
3. **Valores Fictícios Chumbados nos Cards:** Imóveis sem `valorVenda` exibem `Renda Ideal: R$ 4.500,00/mês` fixo (mesmo em casas de temporada por diária), `"Platz Incorporadora"` quando não há construtora, e `95 m² / 3 Qts / 2 Stes / 2 Vgs` quando a tipologia está vazia.
4. **Ausência de Edição Cadastral (Vendas e Aluguel):** O menu `⋮` (`PropertyMenu.tsx`) permite apenas alterar a foto de capa (`EditPropertyImageModal`), deixando **tanto Vendas/Repasse quanto Aluguel/Temporada** sem tela para editar preços, modalidade, encargos, tipologia, localização ou descrição — embora o endpoint `PATCH /api/properties/[id]` já esteja pronto e protegido por RBAC.

---

## 2. Objetivos, Não-Objetivos e Restrições

### Objetivos (Goals)
- Separar com clareza na UI e nos cards as duas finalidades do Aluguel: **`🏠 Para Morar` (`LOCACAO_ANUAL`)** e **`🏖️ Temporada` (`VERANEIO_TEMPORADA`)**.
- Eliminar 100% da duplicação de tags de `Temporada` nos cards do catálogo, no modal de detalhes e na ficha copiada/enviada por WhatsApp (inclusive para registros legados já salvos no banco).
- Tornar `Condomínio` e `IPTU` opcionais em **Para Morar**, contemplando casas de rua sem condomínio.
- Exibir métricas secundárias reais e contextuais no card conforme a modalidade (sem `R$ 4.500,00/mês` fixo e sem construtora/tipologia fictícias).
- Disponibilizar o modal **Editar Imóvel (`EditPropertyModal`)** para **Vendas/Repasse e Aluguel/Temporada**, respeitando `canEditPropertyForRole`.

### Não-Objetivos e Anti-Objetivos (Non-Goals & Anti-Goals)
- **Não criar nova rota fora de `/crm/empreendimentos`:** Mantém os 12 itens oficiais da sidebar no padrão Habitus CRM (`AGENTS.md` Seção 5.2).
- **Não alterar enums do Prisma (`PropertyModality`):** Mantém `LOCACAO_ANUAL` e `VERANEIO_TEMPORADA` no banco para zero migração destrutiva e total compatibilidade com `/crm/temporada`, contratos, reservas e portal público.
- **Anti-Objetivo:** Jamais exibir sinais/tags repetidas (`TEMPORADA` + `🏖️ TEMPORADA`), jamais obrigar condomínio em casas de rua e jamais inventar números não cadastrados no card.

### Restrições Arquiteturais (`AGENTS.md` / `GEMINI.md`)
- **Fidelidade Visual Habitus CRM** com paleta Connect Platz (`#1266C7` e `#D9BB4C`), suporte Light/Dark Mode e micro-interações suaves.
- **Modularidade Estrita:** Máximo de **350 a 400 linhas por arquivo**. Campos financeiros compartilhados devem ser extraídos em sub-componente dedicado.
- **RBAC Zero-Trust (7 perfis):** Apenas `ADMINISTRADOR`, `ADMINISTRADOR_VENDA` e `ADMINISTRADOR_ALUGUEL` criam/editam imóveis, restritos às modalidades de sua vertical. Corretores e Financeiro apenas visualizam.

---

## 3. Abordagens Avaliadas

| Abordagem | Descrição | Trade-off / Decisão |
|---|---|---|
| **1. Fluxo Adaptado + Card Contextual + Edição Universal (Escolhida)** | Adapta CTAs/StatCards para a vertical de Aluguel, corrige payload e badges sem duplicação, contextualiza caixa de valores (suportando casas sem condomínio) e adiciona `EditPropertyModal` para Vendas e Aluguel. | Toca ~9 arquivos modulares; resolve a causa raiz operacional e visual nas duas verticais. **Escolhida pelo usuário.** |
| **2. Ajuste Enxuto (Só Badges e Caixa de Preço)** | Corrige apenas o card visual e o `propertyPayload.ts`, mantendo botões de "Novo Empreendimento" no Aluguel e sem modal de edição. | Rápida, mas mantém fricção no cadastro de aluguel e impossibilidade de corrigir imóveis já salvos. |
| **3. Rota Separada `/crm/imoveis-aluguel`** | Duplicar tela de catálogo exclusiva para locação. | Descartada: viola os 12 itens fixos da sidebar Habitus e duplica código já segregado pela API. |

---

## 4. Especificação Funcional e Técnica Detalhada

### 4.1. Taxonomia e Payload da API (`modalityScope.ts` & `propertyPayload.ts`)
- **Rótulos em `MODALITY_META` (`lib/domain/properties/modalityScope.ts`):**
  - `LOCACAO_ANUAL`: `label: "🏠 Para Morar (Locação Anual)"`, `shortLabel: "🏠 Para Morar"`.
  - `VERANEIO_TEMPORADA`: `label: "🏖️ Temporada / Veraneio"`, `shortLabel: "🏖️ Temporada"`.
  - Demais modalidades (`VENDA`, `REPASSE`, `AMBOS`) mantêm seus rótulos atuais.
- **Normalização de `estagioObra` em `parsePropertyBody` (`app/api/properties/propertyPayload.ts`):**
  - No `POST` (`!partial`), quando `estagioObra` não for enviado:
    - Se `data.modalidade === "VERANEIO_TEMPORADA"`: mantém `data.estagioObra = null` (não força `"Lançamento"` nem `"Pronto para Morar"`).
    - Se `data.modalidade === "LOCACAO_ANUAL"`: define `data.estagioObra = "Pronto para Morar"` (mesmo se `tipoCadastro === "EMPREENDIMENTO"`).
    - Demais modalidades (`VENDA`, `REPASSE`, `AMBOS`): mantém `"Pronto para Morar"` para `AVULSO` e `"Lançamento"` para `EMPREENDIMENTO`.
- **Auditoria (`auditSnapshot`):** Incluir `valorAluguel`, `valorCondominio`, `valorIptu`, `taxaLimpeza` e `valorRepasse` no snapshot de auditoria para rastreabilidade completa em edições de Aluguel e Repasse.

### 4.2. Regra Determinística de Badges (Card, Detalhes e WhatsApp)
- **No `PropertyProductCard.tsx` e helper em `propertyFicha.ts` (`getPropertyBadges(property)`):**
  - **Venda (`VENDA`):** `[LANÇAMENTO | EM OBRAS | PRONTO PARA MORAR]` + `[VENDA]` (idêntico ao 1º card de referência).
  - **Repasse (`REPASSE`):** `[EM OBRAS | PRONTO PARA MORAR]` + `[🔄 REPASSE]`.
  - **Ambos (`AMBOS`):** `[ESTÁGIO]` + `[VENDA & TEMPORADA]`.
  - **Aluguel — Para Morar (`LOCACAO_ANUAL`):** `[PARA MORAR]` (`bg-emerald-600 text-white`) + `[🔑 LOCAÇÃO]` (`bg-connect-blue text-white`) — duas pílulas complementares sem repetição textual.
  - **Aluguel — Temporada (`VERANEIO_TEMPORADA` / `VERANEIO`):** Renderiza **pílula única** `[🏖️ TEMPORADA]` (`bg-amber-500/95 text-white`). Qualquer `estagioObra` nulo, `"Temporada"`, `"Lançamento"` ou `"Pronto para Morar"` (inclusive de registros antigos já gravados no banco) é suprimido para impedir duplicação.
  - Abaixo das pílulas de modalidade permanece o indicador `[🌐 Na Landing Page]` / `[Oculto no Site]`.
- **No `PropertyDetailsModal.tsx`:**
  - Usa o mesmo helper `getPropertyBadges(p)`, removendo o badge extra `"🏖️ Disponível para Temporada"` que duplicava `"🏖️ Temporada"`.
  - O botão `"Espelho de Vendas"` só aparece quando `p.tipoCadastro !== "AVULSO"` **e** a modalidade envolve venda (`VENDA`, `REPASSE` ou `AMBOS`).
- **No `buildFichaText` (`propertyFicha.ts`):**
  - Corrige o campo `Status:` para nunca repetir `"Temporada · Temporada"` e para identificar corretamente `"Para Morar · Locação"` em `LOCACAO_ANUAL` e `"Repasse"` em `REPASSE`.
  - Em `LOCACAO_ANUAL`, adiciona linha opcional de encargos (`Condomínio` e/ou `IPTU`) apenas se informados (`> 0`).

### 4.3. Corpo do Card: Valores Contextuais, Casas sem Condomínio e Tipologia Real
- **Interface `PropertyCardData`:** Tipar `valorCondominio`, `valorIptu`, `entradaRepasse`, `parcelasRepasse`, `valorParcelaRepasse`, `parcelaMensal`, `titularOriginario` e `clausulaRepasse` (já retornados por `GET /api/properties`).
- **Linha Superior (Incorporadora / Origem):***(Decisão de implementação)*
  - Se `property.construtora` estiver preenchido, exibe `property.construtora`.
  - Se vazio: exibe `"Locação Direta"` para `LOCACAO_ANUAL` / `VERANEIO_TEMPORADA`, `"Imóvel Avulso"` / `"Exclusividade"` para `AVULSO` de venda, ou `"Empreendimento"` para `EMPREENDIMENTO` — removendo o fallback chumbado `"Platz Incorporadora"`.
- **Caixa de Preço e Coluna Secundária Direita (Determinística):**
  - **`VENDA`:** Esquerda `Valor` (`A partir de R$ ...` ou `R$ ...`) | Direita `Renda Ideal`: `valorVenda ? R$ (valorVenda * 0.01)/mês : "Sob consulta"`.
  - **`REPASSE`:** Esquerda `Repasse` (`R$ ...`) | Direita `Saldo Devedor`: `saldoDevedor ? R$ ... : "Sob consulta"`.
  - **`LOCACAO_ANUAL` (Para Morar — Apartamento ou Casa):**
    - Esquerda `Aluguel`: `valorAluguel ? "R$ X / mês" : "A consultar"`.
    - Direita: se `(valorCondominio || 0) > 0` e `(valorIptu || 0) > 0`, rótulo `Cond. + IPTU` com `+ R$ (soma)/mês`; se apenas `valorCondominio > 0`, rótulo `Condomínio` com `R$ X/mês`; se apenas `valorIptu > 0`, rótulo `IPTU` com `R$ X`; se ambos nulos ou `0` (ex.: casa de rua), rótulo `Condomínio` com texto `Isento / Não há`.
  - **`VERANEIO_TEMPORADA` (Temporada):**
    - Esquerda `Diária`: `valorDiaria ? "R$ X / diária" : "A consultar"`.
    - Direita `Taxa de Limpeza`: se `taxaLimpeza > 0`, exibe `R$ X / estadia`; se nulo ou `0`, exibe `Isenta / Inclusa`.
  - **`AMBOS`:** Esquerda `Venda` (`A partir de R$ ...`) | Direita `Diária` (`R$ X / diária` ou `"Sob consulta"`).
- **Linha de Tipologia (`m²`, `Qts`, `Stes`, `Vgs`):**
  - Exibe valores reais respeitando `0` (`!= null ? valor : "—"`), removendo os padrões falsos `95`, `3`, `2`, `2`.

### 4.4. Experiência de Cadastro e Catálogo na Vertical Aluguel
- **Cabeçalho, Botões e StatCards (`app/crm/empreendimentos/page.tsx` & `PropertyStatCards.tsx`):**
  - Quando `isAluguel` (`ADMINISTRADOR_ALUGUEL`, `FINANCEIRO_ALUGUEL`, `CORRETOR_ALUGUEL`):
    - `PageHeader`: título `"Imóveis de Locação & Temporada"`, subtítulo `"Gerencie casas e apartamentos para morar, imóveis de temporada e presença na vitrine pública."`, e CTA primário `"+ Novo Imóvel"` abrindo `NewImovelAvulsoModal` (fluxo direto de imóvel individual).
    - Na barra de `PropertyListSection`: para `ADMINISTRADOR_ALUGUEL`, o botão primário azul passa a ser `"+ Novo Imóvel"` (`NewImovelAvulsoModal`) e o botão secundário passa a ser `"Condomínio / Prédio"` (`NewEmpreendimentoModal`). Para `ADMINISTRADOR` e `ADMINISTRADOR_VENDA`, mantém a ordem atual.
    - `PropertyStatCards` quando `isAluguel`:
      1. `TOTAL DE IMÓVEIS` (`properties.length` — inclui avulsos e condomínios).
      2. `ATIVOS NA VITRINE` (`totalAtivos` publicados no site).
      3. `PARA MORAR (ANUAL)` (contagem de `LOCACAO_ANUAL` ou `valorAluguel > 0` — não infla com `AMBOS` sem aluguel mensal).
      4. `TEMPORADA (DIÁRIA)` (contagem de `VERANEIO_TEMPORADA`, `VERANEIO`, `AMBOS` ou `valorDiaria > 0`).
- **Filtros em Pílula (`PropertyListSection.tsx`):**
  - Troca rótulo `"🔑 Locação"` por `"🏠 Para Morar"`, filtrando `p.modalidade === "LOCACAO_ANUAL" || Boolean(p.valorAluguel)` (e incluindo `p.modalidade === "AMBOS"` no filtro `🏖️ Temporada`, já que `AMBOS` representa *Venda & Temporada*).
  - Quando `isAluguelOnly`, oculta as pílulas `"Lançamentos"` e `"Prontos para Morar"`.
- **Campos de Cadastro (`NewImovelAvulsoModal.tsx` & `NewEmpreendimentoModal.tsx`):**
  - Extrair sub-componente `PropertyPricingFields.tsx` para compartilhar os inputs financeiros entre Criação e Edição mantendo cada arquivo enxuto (< 300 linhas).
  - Em `LOCACAO_ANUAL` (**Para Morar**):
    - `Aluguel Mensal (R$)` (obrigatório em Avulso; "Aluguel a partir de" em Empreendimento).
    - `Condomínio (R$)` — **opcional** (`placeholder="Opcional (ex.: casa isenta)"`).
    - `IPTU (R$)` — **opcional** (`placeholder="Opcional"`).
    - Oculta seletor `Estágio da Obra` em `NewEmpreendimentoModal` quando `LOCACAO_ANUAL` (envia `"Pronto para Morar"`).
  - Em `AMBOS` (**Venda & Temporada**): inclui `Preço a partir de (R$)`, `Diária base (R$)` e `Taxa de Limpeza (R$)` opcional.

### 4.5. Modal de Edição Completa (`EditPropertyModal.tsx`) — Vendas e Aluguel
- **Acesso e Permissões:**
  - Item `"Editar Dados do Imóvel"` (ícone `Pencil`) adicionado no topo de `PropertyMenu.tsx` (logo abaixo de `"Ver Ficha / Detalhes"`) e botão `"Editar"` no rodapé de `PropertyDetailsModal.tsx`, exibidos somente quando `canEditPropertyForRole(property.modalidade, user?.role)` for verdadeiro (`ADMINISTRADOR`, `ADMINISTRADOR_VENDA` na carteira de venda, `ADMINISTRADOR_ALUGUEL` na carteira de aluguel).
- **Campos Editáveis:**
  - Tipo de cadastro (`AVULSO` | `EMPREENDIMENTO`), Título/Nome, Construtora/Condomínio (quando aplicável), Modalidade (restrita por `getAllowedPropertyModalities`), Estágio da Obra (apenas `VENDA` / `REPASSE` / `AMBOS`), Campos de Preço/Encargos via `PropertyPricingFields`, Localização com CEP (`PropertyLocationFields`), Tipologia (`PropertyTipologiaFields`), Diferenciais (chips), Galeria completa de fotos (`ImageUploadZone`), Descrição e toggle `Exibir na vitrine pública`.
- **Proteção Zero-Trust em Imóveis `AMBOS` *(Decisão de implementação)*:**
  - Somente o `ADMINISTRADOR` (360°) pode alterar a modalidade de/para `AMBOS` e editar todos os campos simultaneamente.
  - Se um imóvel `AMBOS` for editado por `ADMINISTRADOR_VENDA` ou `ADMINISTRADOR_ALUGUEL`, a modalidade `AMBOS` permanece travada (não é enviada como troca de modalidade no `PATCH`, evitando erro `403` e preservando intactos os preços da outra vertical: `ADMINISTRADOR_VENDA` edita apenas o lado de venda + dados gerais; `ADMINISTRADOR_ALUGUEL` edita apenas diária/limpeza + dados gerais).
- **Persistência Limpa (`PATCH /api/properties/[id]`):**
  - Quando a modalidade é efetivamente alterada (ex.: `VERANEIO_TEMPORADA` → `LOCACAO_ANUAL` ou `VENDA` → `REPASSE`), zera (`null`) os campos exclusivos da modalidade anterior e ajusta `estagioObra` (`null` para `VERANEIO_TEMPORADA`, `"Pronto para Morar"` para `LOCACAO_ANUAL`), atualizando a lista em memória sem recarregar a página inteira. No `PATCH` do servidor, só valida troca de modalidade em `isModalidadeAllowedForRole` quando `data.modalidade !== current.modalidade`.

---

## 5. Roadmap de Implementação (Fases)

1. **Fase 1 — Domínio, API Payload e Helpers de Ficha/Badges:** Atualizar `modalityScope.ts`, `propertyPayload.ts` e `propertyFicha.ts` (`getPropertyBadges`, caixa de métricas secundárias, `buildFichaText`).
2. **Fase 2 — Refatoração dos Cards e Detalhes:** Atualizar `PropertyProductCard.tsx` e `PropertyDetailsModal.tsx` eliminando `TEMPORADA` duplicado, `"Renda Ideal"` fixa, `"Platz Incorporadora"` chumbada e tipologia fictícia.
3. **Fase 3 — Sub-componente Financeiro e Ajustes nos Modais de Criação:** Criar `PropertyPricingFields.tsx` (com Condomínio/IPTU opcionais para casas/apartamentos) e integrar em `NewImovelAvulsoModal.tsx` e `NewEmpreendimentoModal.tsx`.
4. **Fase 4 — Modal de Edição Universal (`EditPropertyModal.tsx`):** Criar modal de edição para Vendas e Aluguel e conectá-lo ao `PropertyMenu.tsx`, `PropertyDetailsModal.tsx` e `app/crm/empreendimentos/page.tsx`.
5. **Fase 5 — Adaptação do Catálogo e StatCards para Aluguel + Build Check:** Ajustar CTAs, StatCards e pílulas de filtro em `empreendimentos/page.tsx`, `PropertyStatCards.tsx` e `PropertyListSection.tsx`, validar limite de linhas (< 350 linhas/arquivo) e `npm run build`.
