# Medição do PertoDaqui — como ativar

**Ativada em 12/12/2026:** o Cleber criou a conta gratuita do
Umami, adicionou o site com o domínio `clebervieira25.github.io` e
o Website ID público ficou configurado em `.env.production`
(`VITE_UMAMI_WEBSITE_ID`), então todo build de produção já sai
contando. O passo a passo abaixo fica registrado para referência.

O site já está preparado para medir, sem coletar dado pessoal de
ninguém: visitas, termos buscados (com o número de resultados),
abertura de perfil, cliques em WhatsApp, em "Como chegar", em
"Divulgar meu negócio" e compartilhamentos de perfil. Sem
localização do visitante, sem cookie de rastreamento.

Enquanto nenhum provedor estiver configurado, nada é enviado e
nenhum número é inventado. Para começar a medir de verdade, o
caminho gratuito recomendado é o **Umami** (plano gratuito, sem
cookies, feito para esse tipo de site).

## Passo a passo (Cleber, uma vez só)

1. Crie uma conta gratuita em <https://cloud.umami.is> com seu
   e-mail. A senha fica só com você — nunca passe senha nem token
   pelo chat.
2. Dentro do Umami, adicione um site ("Add website") com o domínio
   `clebervieira25.github.io`.
3. Abra as configurações desse site e copie o **Website ID**. Ele
   não é senha: é um código público, igual ao que qualquer site com
   Umami mostra no código da página.
4. No projeto, copie o arquivo `.env.example` para `.env.local` e
   preencha a linha do id:

   ```
   VITE_UMAMI_WEBSITE_ID=cole-o-id-aqui
   ```

5. Gere o build e publique no versionamento final, como sempre.
   A variável é lida **no momento do build**: trocar o id depois
   exige gerar o build de novo.

A partir daí, o painel do Umami mostra visitas em
Visitantes/Visitas/Visualizações (a abertura da página vai como
pageview, sem nome de evento) e, na parte de eventos, cada ação
com nome em português: `busca` (termo e resultados),
`perfil_aberto`, `clique_whatsapp`, `clique_como_chegar`,
`clique_divulgar` e `perfil_compartilhado`. Correção em
12/12/2026: a visita ia como evento personalizado chamado
`visita`, e por isso o painel ficava zerado mesmo com o envio
aceito; agora vai como pageview, com hostname, caminho da página
(sem parâmetros), título, idioma, tamanho de tela e referrer sem
parâmetros.
É com isso que dá para responder "o que o povo de Russas mais
procura?" e mostrar número real ao comerciante.

## Alternativa: endereço próprio

Se um dia preferir receber os eventos num endereço seu (por
exemplo, uma função gratuita na Cloudflare), preencha em vez disso:

```
VITE_ANALYTICS_ENDPOINT=https://seu-endereco/exemplo
```

Cada evento chega como JSON via POST, por exemplo:
`{"evento":"busca","dados":{"termo":"manicure","resultados":4},"pagina":"/PertoDaQui-Prototipo/","quando":"..."}`

## Conferir em teste local

Com `VITE_ANALYTICS_DEBUG=true` no `.env.local`, cada evento
aparece no console do navegador com o prefixo `[medicao]`, mesmo
sem provedor configurado.
