# J&T Express — Hub de Retidos & Cobrança

![Next.js](https://img.shields.io/badge/Next.js-15-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![Three.js](https://img.shields.io/badge/Three.js-WebGL-000000?style=for-the-badge&logo=threedotjs&logoColor=white)
![Recharts](https://img.shields.io/badge/Recharts-Analytics-E60012?style=for-the-badge)
![Supabase](https://img.shields.io/badge/Supabase-Auth_&_Postgres-3FCF8E?style=for-the-badge&logo=supabase&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel-Production-000000?style=for-the-badge&logo=vercel&logoColor=white)
![SheetJS](https://img.shields.io/badge/SheetJS-XLSX-217346?style=for-the-badge&logo=microsoftexcel&logoColor=white)

Painel executivo para controle de **Retidos**, **Sem Movimentação**, **Reportes Feishu (Lark)** e **Cruzamento Cirúrgico JMS** — com histórico diário consolidado, ranking de bases ofensoras, consultor inteligente por texto e voz (`pt-BR`) e interface multilíngue (**PT / PT·中 / 中文**).

## Principais Recursos
- **Dashboard Executivo Bento Glassmorphism** com tema Dark/Light, cards 3D interativos e shader líquido WebGL em Three.js.
- **Upload Múltiplo de Planilhas (`.xlsx`)** com salvamento automático de snapshots diários no Supabase (`daily_snapshots`) e consulta por dia ou período (`De → Até`).
- **Gerador de Reporte Feishu (Lark)** em sequência (`Base/Franquia × Retidos/Sem Mov`), corte inteligente de valor (`R$`), texto editável com `@menções` e exportação dos 4 prints prontos em PNG.
- **Cruzamento Cirúrgico JMS (`Sheet0`)** com detecção automática de elegibilidade para devolução (`D16a`, `D65e`, `Interceptado` e Critério 3×) e modelos oficiais de cobrança com singular/plural.
- **Consultor Inteligente J&T** (texto + comando de voz em `pt-BR`) para consultas de Top N, comparativos entre dias, bases específicas e RMs.
- **Central de Feedback & Melhorias** integrada com resposta da gestão.

## Segurança & Versionamento
- **Row Level Security (RLS)** habilitado em todas as tabelas (`supabase/migrations/`).
- Credenciais protegidas via `.gitignore` (nunca expor `SUPABASE_SERVICE_ROLE_KEY` no front-end).
- Fluxo protegido: desenvolvimento em branch separada → validação local (`tsc --noEmit` + `npm run build`) → **Vercel Preview URL** → promoção para `main`.
