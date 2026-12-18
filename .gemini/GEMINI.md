# Protocolo de Segurança e Versionamento (Vercel + Supabase)

Aplique rigorosamente este protocolo em **TODAS** as tarefas deste projeto (`jt-retidos-hub`):

## 1. Controle de Versão e Deploy Seguro (Git + Vercel)
- **Proibido editar na `main`:** Nunca faça alterações diretamente na branch `main` ou `master`. Antes de editar qualquer arquivo, verifique `git branch`. Se estiver na `main`, crie uma branch descritiva (ex.: `feat/nova-secao` ou `fix/auth-supabase`).
- **Commits Atômicos:** Faça commits pequenos e descritivos a cada etapa concluída para permitir rollback rápido.
- **Trava de Build (Pre-Push):** Antes de executar `git push` ou deploy de preview, rode obrigatoriamente `npm.cmd run build` e `.\node_modules\.bin\tsc.cmd --noEmit` localmente. Corrija qualquer erro antes de subir.
- **Deploy de Homologação (Preview):** Após o `git push` da branch (ou `npx.cmd vercel` sem `--prod`), **NÃO** faça merge na `main` nem deploy em produção automaticamente. Avise o usuário para testar a **Preview URL** gerada pela Vercel antes de promover para produção.

## 2. Segurança e Versionamento de Dados (Supabase)
- **Proibido Alterações Destrutivas:** Nunca execute `DROP TABLE`, `TRUNCATE` ou remoção de colunas sem autorização explícita por escrito do usuário.
- **Histórico de Banco (Migrations):** Toda alteração na estrutura do banco (novas tabelas, colunas ou funções) deve ser registrada em arquivos SQL versionados dentro de `supabase/migrations/` com data e descrição (`YYYYMMDD_NNN_descricao.sql`).
- **Auditoria de RLS (Row Level Security):** Ao criar qualquer tabela no Supabase, ative `ROW LEVEL SECURITY` imediatamente e crie as políticas (`POLICIES`) adequadas. Nunca deixe tabelas públicas sem proteção.

## 3. Proteção de Credenciais
- Verifique sempre se `.env`, `.env.local` e chaves privadas estão listados no `.gitignore`.
- Nunca exponha `SUPABASE_SERVICE_ROLE_KEY` no código front-end (use apenas `NEXT_PUBLIC_SUPABASE_ANON_KEY` no cliente).

## 4. Relatório de Entrega e Rollback
Ao finalizar qualquer tarefa, informe sempre:
1. O nome da branch criada.
2. O hash do último commit estável (para rollback imediato, se necessário).
3. Se houve alguma alteração no Supabase que exija rodar uma migration ou atualizar variáveis de ambiente na Vercel.

## 5. Regra de Cobertura Global (Todas as Telas e Modais)
- Sempre que uma solicitação afetar **idioma, tema, identidade visual ou filtros globais**, auditar e atualizar **TODAS** as telas e modais do app em uma única entrega: `login/page.tsx`, `dashboard/page.tsx`, `tips-carousel.tsx`, `rm-config-modal.tsx`, `feishu-report-modal.tsx`, `jms-crossref-modal.tsx`, `smart-consultant-modal.tsx` e `feedback-modal.tsx`.
