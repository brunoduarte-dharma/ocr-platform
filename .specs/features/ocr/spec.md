# OCR — Upload, Extração e Resultado

## Problem Statement

A página `/ocr` é um stub estático — o produto core não funciona. Usuários que acessam o playground não conseguem extrair dados de nenhum documento. Sem isso, não há demonstração de valor, não há conversão, não há uso recorrente.

Além disso, a decisão tomada durante a especificação muda o modelo de billing: em vez de "pacotes de créditos" (int), o saldo passa a ser financeiro direto em USD. Isso afeta a implementação do débito por extração e é uma dependência desta feature.

## Goals

- [ ] Usuário consegue fazer upload de um documento e ver o resultado da extração em JSON com syntax highlight
- [ ] Custo da extração é exibido ANTES do processamento e debitado do saldo após sucesso
- [ ] Usuário avançado consegue informar um schema de output personalizado para extrair campos específicos

## Out of Scope

| Feature | Razão |
|---------|-------|
| Histórico de extrações | M2 — spec separada |
| Download do resultado (JSON/CSV) | M2 — spec separada |
| Preview do documento no lado esquerdo (split view) | Complexidade de PDF viewer — M2 |
| Redesign completo da página de billing | Spec separada, mas dependência desta |
| Rate limiting por usuário | Infra — fora do escopo do playground |

---

## User Stories

### P1: Upload com Preview de Custo ⭐ MVP

**User Story:** Como usuário, quero selecionar um documento e ver o custo estimado antes de processar, para não ser surpreendido com débito inesperado.

**Why P1:** Transparência de custo é pré-requisito para confiança. Sem isso, usuários com saldo baixo perdem dinheiro sem saber.

**Acceptance Criteria:**

1. WHEN usuário arrasta ou clica para selecionar arquivo THEN sistema SHALL aceitar PDF, PNG e JPG com até 10MB
2. WHEN arquivo é selecionado e é um PDF THEN sistema SHALL detectar o número de páginas e exibir preview de custo (ex: "3 páginas × USD 0,0015 = USD 0,0045")
3. WHEN arquivo é selecionado e é PNG/JPG THEN sistema SHALL exibir preview de custo para 1 página (sem rasterização)
4. WHEN arquivo selecionado é PDF THEN sistema SHALL adicionar custo de rasterização (USD 0,30) ao preview
5. WHEN usuário clica "Processar" THEN sistema SHALL exibir modal de confirmação com custo total e saldo atual antes de processar
6. WHEN saldo atual é menor que custo estimado THEN sistema SHALL bloquear processamento e exibir mensagem "Saldo insuficiente — adicione créditos em Cobrança"
7. WHEN arquivo excede 10MB THEN sistema SHALL exibir erro imediato sem enviar ao servidor
8. WHEN tipo de arquivo não é PDF/PNG/JPG THEN sistema SHALL exibir erro imediato

**Independent Test:** Selecionar um PDF de 3 páginas → ver preview "USD 0,3045" → clicar Processar → ver modal de confirmação com saldo.

---

### P1: Processamento e Exibição do Resultado ⭐ MVP

**User Story:** Como usuário, quero ver o JSON extraído do documento com syntax highlight, para avaliar a qualidade e estrutura do resultado.

**Why P1:** É o core loop do produto — sem resultado visível, não há demonstração de valor.

**Acceptance Criteria:**

1. WHEN usuário confirma processamento THEN sistema SHALL exibir estado de loading ("Processando documento...")
2. WHEN extração é concluída com sucesso THEN sistema SHALL exibir o JSON retornado pela API com syntax highlight (chaves coloridas, strings, números)
3. WHEN resultado é exibido THEN sistema SHALL mostrar metadados: nome do arquivo, número de páginas, custo debitado, timestamp
4. WHEN API retorna erro THEN sistema SHALL exibir mensagem de erro clara e NÃO debitar saldo
5. WHEN API está indisponível (timeout/503) THEN sistema SHALL exibir "Serviço temporariamente indisponível. Tente novamente em instantes." e NÃO debitar saldo

**Independent Test:** Upload de PNG → confirmar → ver JSON com syntax highlight exibido na tela.

---

### P1: Débito Financeiro por Extração ⭐ MVP

**User Story:** Como usuário, quero que o custo real seja debitado do meu saldo somente após a extração bem-sucedida.

**Why P1:** Integridade financeira — débito antes de confirmar sucesso gera disputa com o cliente.

**Acceptance Criteria:**

1. WHEN extração é concluída com sucesso THEN sistema SHALL debitar o custo exato (baseado em páginas reais retornadas pela API) do saldo do usuário
2. WHEN extração falha (erro da API ou timeout) THEN sistema SHALL NÃO debitar nenhum valor
3. WHEN débito é realizado THEN sistema SHALL registrar transação com: tipo="ocr", valor, número de páginas, nome do arquivo, timestamp
4. WHEN usuário acessa a página de Cobrança THEN sistema SHALL exibir a transação de OCR no histórico

**Independent Test:** Verificar no banco que `credit_transactions` tem uma linha com `type="ocr"` após extração bem-sucedida, e nenhuma linha após falha.

---

### P2: Modo Avançado — Schema de Output

**User Story:** Como desenvolvedor, quero informar um schema JSON com os campos que desejo extrair, para validar que a integração vai retornar exatamente o que meu sistema espera.

**Why P2:** Diferencial competitivo para devs — demonstra flexibilidade da API. Não é necessário para o core loop.

**Acceptance Criteria:**

1. WHEN usuário clica em "Modo avançado" THEN sistema SHALL exibir um campo de texto para colar o schema JSON
2. WHEN schema é informado e válido THEN sistema SHALL adicionar USD 6,00 ao preview de custo e atualizar o modal de confirmação
3. WHEN schema é informado e inválido (JSON malformado) THEN sistema SHALL exibir erro de validação e bloquear processamento
4. WHEN usuário fecha o modo avançado THEN sistema SHALL limpar o schema e recalcular o custo sem o adicional
5. WHEN schema é informado THEN sistema SHALL enviá-lo à API e o resultado SHALL refletir apenas os campos especificados

**Independent Test:** Ativar modo avançado → colar schema `{"cnpj": "string", "valor": "number"}` → ver preview com "+USD 6,00" → processar → ver resultado com apenas os campos `cnpj` e `valor`.

---

## Edge Cases

- WHEN usuário tenta processar sem ter feito upload de arquivo THEN sistema SHALL desabilitar o botão "Processar"
- WHEN PDF tem 0 páginas detectadas (corrupção) THEN sistema SHALL exibir erro "Não foi possível ler o documento"
- WHEN usuário faz upload de um novo arquivo enquanto resultado anterior está visível THEN sistema SHALL limpar o resultado anterior
- WHEN saldo é exatamente igual ao custo THEN sistema SHALL permitir o processamento
- WHEN conexão cai durante processamento THEN sistema SHALL exibir erro e manter saldo intacto

---

## Modelo de Preços (referência para implementação)

| Componente | Custo |
|------------|-------|
| Extração base | USD 1,50 / 1.000 páginas (= USD 0,0015/página) |
| Rasterização (PDF) | + USD 0,30 por documento |
| Schema de output | + USD 6,00 por chamada |

**Saldo:** valor financeiro em USD (`DECIMAL`), não inteiros de crédito. Todo usuário novo recebe USD 5,00 ao se cadastrar — debitado normalmente pelas mesmas regras. A refatoração do modelo de billing (de "pacotes de créditos" para "saldo financeiro") é uma dependência desta feature — ver Dependências abaixo.

---

## Dependências

### DEP-01: Refatoração do Modelo de Billing (BLOQUEADOR para P1-3)

O sistema atual armazena créditos como inteiros (`credits.balance INT`). Para esta feature funcionar, o saldo precisa ser financeiro (`DECIMAL(12,4)` em USD ou equivalente). Isso requer:
- Migração de schema no Supabase (`credits.balance` → `financial_balance.balance_usd DECIMAL`)
- Atualização da função RPC `add_credits` → `add_balance`
- Atualização da página de Billing (de pacotes fixos para top-up flexível)
- Atualização do webhook Stripe

**Esta refatoração deve ser especificada e implementada como feature separada antes desta.**

### DEP-02: API de OCR (BLOQUEADOR parcial — B-001)

O endpoint externo não está disponível. A implementação usará `lib/ocr.ts` com um mock que retorna resposta simulada. A chamada real é um TODO isolado nesse módulo.

---

## Requirement Traceability

| ID | Story | Status |
|----|-------|--------|
| OCR-01 | P1: Aceitar PDF/PNG/JPG até 10MB | Pending |
| OCR-02 | P1: Detectar páginas de PDF e calcular custo | Pending |
| OCR-03 | P1: Custo de rasterização para PDFs | Pending |
| OCR-04 | P1: Modal de confirmação com custo e saldo | Pending |
| OCR-05 | P1: Bloquear quando saldo insuficiente | Pending |
| OCR-06 | P1: Validação de tamanho e tipo de arquivo no client | Pending |
| OCR-07 | P1: Loading state durante processamento | Pending |
| OCR-08 | P1: Exibir JSON com syntax highlight | Pending |
| OCR-09 | P1: Exibir metadados do resultado (arquivo, páginas, custo, timestamp) | Pending |
| OCR-10 | P1: Não debitar em caso de erro da API | Pending |
| OCR-11 | P1: Debitar custo exato após sucesso | Pending |
| OCR-12 | P1: Registrar transação tipo="ocr" no histórico | Pending |
| OCR-13 | P2: Toggle modo avançado | Pending |
| OCR-14 | P2: Campo de schema JSON com validação | Pending |
| OCR-15 | P2: Adicionar USD 6,00 ao custo quando schema ativo | Pending |
| OCR-16 | P2: Enviar schema à API e exibir resultado filtrado | Pending |

**Coverage:** 16 total, 0 mapeados para tasks, 16 unmapeados ⚠️

---

## Success Criteria

- [ ] Dev consegue fazer upload de PNG e ver JSON extraído em < 10 segundos
- [ ] PDF de 3 páginas exibe custo correto (USD 0,3045) no preview antes de processar
- [ ] Após extração bem-sucedida, `credit_transactions` tem linha com `type="ocr"` e valor correto
- [ ] Extração com falha da API não altera o saldo
- [ ] Usuário avançado consegue colar schema e ver resultado filtrado
