# WWW Criativo · wwwcriativo.com

Landing page estática da agência WWW. Sem build: a Vercel publica os arquivos como estão.

| Arquivo | Para que serve |
| --- | --- |
| `index.html` | Página completa, com CSS, JS, meta tags e dados estruturados (JSON-LD) |
| `og-image.jpg` | Imagem de prévia no WhatsApp, Facebook, LinkedIn e X (1200×630) |
| `favicon.ico`, `favicon.svg`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png` | Ícones da aba, do Google e do celular |
| `site.webmanifest` | Nome e ícones quando salvo na tela inicial |
| `robots.txt`, `sitemap.xml` | Rastreamento e indexação no Google |
| `vercel.json` | Cache das fontes e cabeçalhos de segurança |
| `404.html` | Página de erro |
| `fonts/` | Plus Jakarta Sans e Inter hospedadas no próprio site |

WhatsApp: 55 31 92003-4785 (constante `PHONE` no script do `index.html` e links `wa.me`).
Domínio canônico: `https://wwwcriativo.com/` (deixe o `www.` redirecionando para ele na Vercel).

## Rastreamento (Meta Pixel 1150928944299766)

O Pixel já roda no navegador. Para também enviar pelo servidor (API de Conversões, que pega quem usa bloqueador e iPhone), crie na Vercel, em Settings → Environment Variables:

| Variável | Obrigatória | Valor |
| --- | --- | --- |
| `META_CAPI_TOKEN` | sim | Token gerado no Gerenciador de Eventos → Pixel → Configurações → API de Conversões |
| `META_TEST_EVENT_CODE` | não | Código da aba "Testar eventos", só durante o teste (apague depois) |

Depois de salvar, faça um novo deploy. Sem o token, a função `/api/capi` só responde 204 e o Pixel continua funcionando normalmente.

Eventos enviados:

| Evento | Quando | Parâmetros |
| --- | --- | --- |
| `PageView` | ao abrir a página | UTMs |
| `ViewContent` | ao abrir o modal de um serviço | `content_name` = serviço |
| `Lead` | em todo clique para o WhatsApp | `content_name` = serviço, `origem` = botão clicado, UTMs |
| `AbrirOrcamento` (personalizado) | ao abrir o modal de orçamento | |
| `Rolagem50`, `Rolagem90`, `Tempo30s` (personalizados) | engajamento na página | |

`PageView`, `ViewContent` e `Lead` vão pelo Pixel e pelo servidor com o mesmo `event_id`, então a Meta deduplica e conta uma vez só.
