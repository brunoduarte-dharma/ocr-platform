# State

**Last Updated:** 2026-05-20
**Current Work:** M1 — OCR Feature — Specify completo, aguardando Design

---

## Recent Decisions (Last 60 days)

### AD-001: API keys armazenadas como hash SHA-256, nunca em plaintext (2026-05-20)

**Decision:** Somente o hash da key é persistido no banco; o valor raw é exibido uma única vez ao admin no momento da geração.
**Reason:** Segurança — mesmo com acesso ao banco, keys não podem ser recuperadas.
**Trade-off:** Admin não consegue recuperar uma key perdida — precisa revogar e gerar nova.
**Impact:** `generateApiKey()` em `admin/actions.ts` retorna o raw; UI deve exibir e orientar o admin a copiar imediatamente.

### AD-008: Cadastro público — prospect cria conta direto da landing page (2026-05-20)

**Decision:** `/register` é auto-cadastro público. Prospect chega via CTA da landing page e cria conta sem precisar de convite. Admin continua existindo para criar usuários manualmente (prospects via time comercial) e gerar API keys.
**Reason:** O funil de aquisição exige que o prospect consiga testar sem fricção — invite-only quebra esse funil.
**Trade-off:** Sem controle de acesso por convite, qualquer pessoa pode criar conta e consumir $5 de trial. Mitigação: acesso por invite ainda pode coexistir para casos específicos (enterprise, prospects diretos).
**Impact:** Revisar implementação do `/register` — atualmente pode estar usando `inviteUserByEmail`. Precisa ser cadastro direto (email + password ou OAuth). Revisa AD-002 abaixo.

### AD-009: API keys são self-service para o usuário (2026-05-20)

**Decision:** Usuário gera suas próprias API keys na página `/api-keys`, sem precisar de admin. Admin continua gerando keys separadas para prospects (keys não vinculadas a uma conta própria, para o time comercial distribuir).
**Reason:** Dev que quer integrar não pode depender do admin da Dharma para obter uma key — isso quebra o pitch de self-service.
**Trade-off:** Codebase atual tem só admin gerando keys. Precisa refatorar `/api-keys` do usuário de visualização passiva para geração ativa.
**Impact:** `generateApiKey()` em `admin/actions.ts` precisa de versão equivalente acessível pelo próprio usuário. Schema `api_keys` já suporta isso (`user_id` aponta para o dono).

### AD-002: ~~Acesso somente por convite~~ — REVISADO por AD-008 (2026-05-20)

**Decisão original cancelada.** Ver AD-008.

### AD-010: Contrato real da API DharmaOCR (2026-05-21)

**Decision:** Usar `POST /v2/ocrs/` (sync) para PNG/JPEG e `POST /v2/ocr-requests/` (async) para PDF. Autenticação via `Authorization: Bearer <DHARMA_OCR_API_KEY>`.
**Reason:** OpenAPI spec disponível — B-001 resolvido. Dois fluxos distintos: sync retorna imediatamente; async requer create → PUT S3 → polling → download result.
**Trade-off:** Fluxo async (PDF) é mais complexo — o Server Action precisa fazer polling até `completed` (pode levar 30-60s para PDFs grandes). Aceitável para playground.
**Impact:** `lib/ocr.ts` implementa ambos os fluxos. `OcrResponse` usa `content: { text, header, footer, margin }` e `metadata.num_pages`. Schema vai para `postprocess_config.output_schema` com `app_name: "extract"`, resultado em `postprocess_content`. Nova env var: `DHARMA_OCR_API_KEY`.

**Spec resumida:**
- Sync: `POST /v2/ocrs/` body `{ b64image: "data:image/png;base64,...", model: "full" }`
- Async create: `POST /v2/ocr-requests/` body `{ filename: "doc.pdf" }` → `{ upload_url, id }`
- Async upload: `PUT upload_url` com o PDF binário
- Async poll: `GET /v2/ocr-requests/{id}` até `status === "completed"` → `result_url`
- Async result: `GET result_url` → JSON com pages

### AD-007: Trial de $5,00 USD no cadastro (2026-05-20)

**Decision:** Todo usuário novo recebe USD 5,00 de saldo ao se cadastrar. Esse saldo é debitado normalmente por qualquer operação (OCR por página, rasterização, schema). Sem distinção de "crédito trial" vs "crédito comprado" — é tudo saldo financeiro.
**Reason:** $5 é suficiente para explorar (~3.333 páginas de OCR puro, ou ~16 PDFs médios com rasterização), comunica valor real sem parecer miserável, e o custo por usuário convidado é irrisório para a Dharma.
**Trade-off:** Nenhum controle de abuso além do convite por admin. Se o acesso for aberto no futuro, revisar.
**Impact:** Supabase trigger ou server action de `inviteUser` deve creditar USD 5,00 automaticamente ao criar o perfil.

### AD-004: Modelo de billing muda de créditos inteiros para saldo financeiro USD (2026-05-20)

**Decision:** O saldo do usuário passa a ser um valor decimal em USD (ex: $10,00), não inteiros de crédito. Cada operação de OCR debita o custo exato calculado pelo modelo de preços.
**Reason:** O modelo de preços real é por página (USD 0,0015) + rasterização (USD 0,30) + schema (USD 6,00) — impossível mapear para créditos inteiros sem perda de precisão ou margem artificial.
**Trade-off:** Requer migração de schema no Supabase e refatoração completa da página de Billing (de pacotes fixos para top-up flexível). Impacta webhook Stripe.
**Impact:** Feature de Billing precisa ser especificada e implementada antes do OCR P1 (débito financeiro).

### AD-005: Modelo de preços OCR (2026-05-20)

**Decision:** USD 1,50/1.000 páginas (base) + USD 0,30/documento para PDFs (rasterização) + USD 6,00/chamada para schema de output personalizado.
**Reason:** Reflete custo real da API de OCR. Playground cobra o usuário com esses valores diretamente (sem margem de créditos).
**Trade-off:** Custo de USD 0,0015/página é muito baixo para documentos simples — usuário pode gastar < USD 0,01 por extração, o que requer saldo mínimo sensato na recarga.
**Impact:** Preview de custo na UI deve calcular dinamicamente com base em páginas detectadas + opções ativas.

### AD-006: Preview de custo obrigatório antes de processar (2026-05-20)

**Decision:** Para PDFs, o sistema detecta páginas e exibe custo estimado em modal de confirmação ANTES de processar. Usuário deve confirmar.
**Reason:** Transparência — evitar débito surpresa. Especialmente importante para PDFs grandes onde rasterização + páginas podem somar valores maiores.
**Trade-off:** Um passo a mais no fluxo. Para PNGs/JPGs (1 página, sem rasterização) o custo é fixo e pequeno — ainda assim exige confirmação para consistência.
**Impact:** Upload → preview → confirm → process. Não há "processar diretamente".

### AD-003: Admin é interno à Dharma — não é o cliente (2026-05-20)

**Decision:** Role `admin` pertence ao time interno da Dharma, não a clientes enterprise.
**Reason:** Decisão de produto: clientes não gerenciam outros usuários dentro do playground.
**Trade-off:** Sem hierarquia de permissões para clientes (ex: gestor de equipe).
**Impact:** Painel admin não precisa de isolamento por organização. Multitenancy fora de escopo.

---

## Active Blockers

### B-002: Refatoração de Billing é pré-requisito para OCR P1 (débito financeiro)

**Discovered:** 2026-05-20
**Impact:** Alto — sem migração do modelo de créditos para saldo financeiro USD, não é possível implementar o débito por extração (OCR-11, OCR-12).
**Workaround:** Construir OCR-01 a OCR-10 (upload, preview de custo, display JSON) independentemente. Débito e histórico (OCR-11, OCR-12) ficam bloqueados.
**Resolution:** Especificar e implementar feature "Billing — Saldo Financeiro" antes de retomar OCR P1 completo.

### ~~B-001: API de OCR ainda não disponível~~ — RESOLVIDO (2026-05-21)

**Resolved:** OpenAPI spec encontrada em `C:\Users\bruno\Github\dharma-website\docs\openapi (6).json`. API documentada e pronta para implementação. Ver AD-010.

---

## Lessons Learned

*(vazio — projeto iniciado)*

---

## Quick Tasks Completed

| # | Description | Date | Commit | Status |
|---|---|---|---|---|
| — | — | — | — | — |

---

## Deferred Ideas

- [ ] Modo demo com documentos pré-carregados — Capturado durante: project-init (M3)
- [ ] Histórico de extrações com re-visualização — Capturado durante: project-init (M2)
- [ ] Feedback de qualidade por extração (thumbs up/down) — Capturado durante: project-init (M2)
- [ ] Página de settings do usuário (alterar senha, nome) — Capturado durante: project-init (M2)

---

## Todos

- [ ] Verificar implementação da página `/api-keys` do usuário (listagem das próprias keys) — pode ser stub
- [ ] Confirmar se `/register` é para novos usuários via invite ou se deve ser removido/ajustado
- [ ] Resolver B-001: quando a API de OCR estiver disponível, implementar `lib/ocr.ts`
- [ ] Especificar feature "Billing — Saldo Financeiro" (migração de créditos para USD decimal) — pré-requisito para OCR P1 completo (B-002)

---

## Preferences

**Model Guidance Shown:** never
