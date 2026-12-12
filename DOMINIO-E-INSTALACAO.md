# PertoDaqui — instalação no celular e domínio próprio

## Instalável como aplicativo (feito)

O site tem `public/manifest.webmanifest` com nome, nome curto,
descrição, cor do tema verde, tela inicial e ícones 192×192,
512×512 e maskable na identidade do PertoDaqui, além do
`apple-touch-icon` para iPhone. Com o site publicado em HTTPS, o
navegador do celular pode oferecer "Adicionar à tela inicial" /
"Instalar aplicativo", e o PertoDaqui abre em tela cheia, com
ícone próprio, como um aplicativo.

### Por que não tem service worker (offline) nesta fase

De propósito. Um service worker mal controlado no GitHub Pages pode
prender o visitante numa versão velha do site em cache — justamente
numa fase em que o PertoDaqui muda toda semana (perfis completados,
correções, destaques). O ganho de abrir offline hoje é pequeno: a
busca precisa dos dados atualizados e o clique final é no WhatsApp,
que também precisa de internet.

Quando o site estabilizar (idealmente junto do back-end), aí sim
vale adicionar um service worker simples, com estratégia
"rede primeiro, cache só como reserva" e atualização automática,
testado antes de publicar.

## Domínio próprio (decisão e compra do Cleber)

Hoje o endereço é o do GitHub Pages:
`https://clebervieira25.github.io/PertoDaQui-Prototipo/`

Um domínio próprio (ex.: `pertodaqui.com.br`, se estiver livre)
deixa o link curto, fácil de falar e com cara de empresa. Custo
estimado já conversado: em torno de **R$ 40 por ano** para um
domínio `.com.br` no Registro.br (o valor exato aparece na hora da
compra e pode mudar).

Passo a passo curto, quando o Cleber decidir comprar:

1. Criar conta no Registro.br e verificar se o nome escolhido está
   livre. Não comprar nome parecido com marca de outra empresa.
2. Registrar o domínio no CPF/CNPJ do Cleber e pagar o primeiro ano.
3. No painel do Registro.br, apontar o DNS para o GitHub Pages
   (registros A/AAAA do GitHub para o domínio raiz e CNAME `www`
   para `clebervieira25.github.io`), seguindo a tela de ajuda do
   GitHub Pages na hora, porque os endereços podem mudar.
4. No repositório, em **Settings → Pages → Custom domain**, informar
   o domínio e ativar **Enforce HTTPS** quando o certificado ficar
   pronto.
5. Avisar o assistente: é preciso ajustar o `base` do Vite, as
   meta tags de compartilhamento (og:url/og:image) e conferir
   manifest, link direto de perfil e instalação no celular com o
   endereço novo, tudo acumulado e publicado no versionamento final.

Nada foi comprado nem contratado nesta etapa.

## Testes automatizados

As regras críticas (busca/sinônimos/erro de digitação, "aberto
agora", link direto de perfil, links de WhatsApp do formulário e
dos botões de confiança, distância/ordenação e "Como chegar") têm
testes leves com o test runner do próprio Node, sem dependência
nova:

```bash
npm test
npm run lint
npm run build
```
