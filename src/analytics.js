// Medição simples e respeitosa do PertoDaqui.
//
// O que é registrado: visita à página, termo buscado (com o número de
// resultados), abertura de perfil, clique em WhatsApp, clique em
// "Como chegar", clique em "Divulgar meu negócio" e compartilhamento
// de perfil. Nada de dado pessoal: sem nome de quem visita, sem
// localização, sem cookie de rastreamento e sem identificador do
// aparelho.
//
// Para onde vai: só sai do navegador se um provedor estiver
// configurado por variável de ambiente no momento do build:
//
//   VITE_UMAMI_WEBSITE_ID  id do site no Umami (gratuito)
//   VITE_UMAMI_HOST        opcional; padrão https://cloud.umami.is
//   VITE_ANALYTICS_ENDPOINT alternativa: URL própria que recebe o
//                           evento em JSON via POST (sendBeacon)
//
// Sem provedor configurado, registrarEvento não faz nada: o site
// funciona igual e nenhum número é inventado. Passo a passo para o
// Cleber ativar: ver MEDICAO.md na raiz do projeto.

const umamiWebsiteId = import.meta.env?.VITE_UMAMI_WEBSITE_ID?.trim()
const umamiHost = (
  import.meta.env?.VITE_UMAMI_HOST?.trim() || 'https://cloud.umami.is'
).replace(/\/+$/, '')
const endpointProprio = import.meta.env?.VITE_ANALYTICS_ENDPOINT?.trim()
const depurar = import.meta.env?.VITE_ANALYTICS_DEBUG === 'true'

// No Umami Cloud, o endereço de envio é o gateway; cloud.umami.is é
// o painel. Host próprio (auto-hospedado) recebe em /api/send direto.
const umamiSendUrl =
  umamiHost === 'https://cloud.umami.is'
    ? 'https://gateway.umami.is/api/send'
    : `${umamiHost}/api/send`

// Só estas chaves podem sair do navegador, e sempre curtas. Isso
// impede que algum dado pessoal entre num evento por descuido.
const CHAVES_PERMITIDAS = new Set([
  'termo',
  'resultados',
  'negocio_id',
  'negocio_nome',
  'categoria',
  'origem',
  'metodo',
])

function limparDados(dados) {
  const limpos = {}
  for (const [chave, valor] of Object.entries(dados ?? {})) {
    if (!CHAVES_PERMITIDAS.has(chave) || valor === undefined || valor === null) {
      continue
    }
    limpos[chave] =
      typeof valor === 'number' ? valor : String(valor).slice(0, 80)
  }
  return limpos
}

// Referrer sem parâmetros nem fragmento: só origem + caminho, para
// não vazar busca ou id que a página anterior tenha na URL.
function limparReferrer(referrer) {
  if (!referrer) return ''
  try {
    const url = new URL(referrer)
    return `${url.origin}${url.pathname}`.slice(0, 200)
  } catch {
    return ''
  }
}

function contextoDaPagina() {
  try {
    return {
      hostname: window.location.hostname,
      // Só o caminho, sem parâmetros: o link de um perfil leva o
      // id do negócio, que já vai no evento de abertura.
      url: window.location.pathname,
      title: document.title,
      language: navigator.language,
      screen: `${window.screen.width}x${window.screen.height}`,
      referrer: limparReferrer(document.referrer),
    }
  } catch {
    return { url: '/' }
  }
}

// Monta o corpo do envio ao Umami. Sem nome de evento, é uma
// visualização de página (pageview) e conta em
// Visitantes/Visitas/Visualizações do painel. Com nome, é evento
// personalizado e aparece só na parte de eventos — foi por isso que
// a visita antiga, enviada com name "visita", não mexia no painel.
export function montarPayloadUmami(websiteId, evento, dados, contexto) {
  const payload = {
    website: websiteId,
    hostname: contexto.hostname,
    url: contexto.url,
    title: contexto.title,
    language: contexto.language,
    screen: contexto.screen,
    referrer: contexto.referrer ?? '',
  }
  if (evento) {
    payload.name = evento
    payload.data = limparDados(dados)
  }
  return { type: 'event', payload }
}

function enviar(url, corpo) {
  try {
    const texto = JSON.stringify(corpo)
    // sendBeacon com text/plain evita a requisição de "preflight" do
    // navegador e continua funcionando mesmo se a pessoa sair da
    // página logo depois do clique (ex.: abrir o WhatsApp).
    if (navigator.sendBeacon?.(url, new Blob([texto], { type: 'text/plain' }))) {
      return
    }
    fetch(url, {
      method: 'POST',
      body: texto,
      keepalive: true,
      headers: { 'Content-Type': 'text/plain' },
    }).catch(() => {})
  } catch {
    // Medição nunca pode quebrar o site.
  }
}

export function registrarEvento(evento, dados = {}) {
  const limpos = limparDados(dados)
  if (depurar) {
    console.info('[medicao]', evento, limpos)
  }
  try {
    if (umamiWebsiteId) {
      enviar(
        umamiSendUrl,
        montarPayloadUmami(umamiWebsiteId, evento, limpos, contextoDaPagina()),
      )
    } else if (endpointProprio) {
      enviar(endpointProprio, {
        evento,
        dados: limpos,
        pagina: window.location.pathname,
        quando: new Date().toISOString(),
      })
    }
    // Sem provedor: não envia nada e não guarda nada no aparelho.
  } catch {
    // idem: medir é opcional, o site não.
  }
}

let visitaRegistrada = false

export function registrarVisita() {
  // O StrictMode do React monta a página duas vezes em
  // desenvolvimento; a trava evita visita contada em dobro.
  if (visitaRegistrada) return
  visitaRegistrada = true
  if (depurar) {
    console.info('[medicao]', 'visita (pageview)')
  }
  try {
    if (umamiWebsiteId) {
      // Pageview: sem name e sem data, para contar em
      // Visitantes/Visitas/Visualizações do painel do Umami.
      enviar(
        umamiSendUrl,
        montarPayloadUmami(umamiWebsiteId, null, null, contextoDaPagina()),
      )
    } else if (endpointProprio) {
      registrarEvento('visita')
    }
  } catch {
    // Medição nunca pode quebrar o site.
  }
}
