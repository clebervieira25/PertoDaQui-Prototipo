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

const umamiWebsiteId = import.meta.env.VITE_UMAMI_WEBSITE_ID?.trim()
const umamiHost = (
  import.meta.env.VITE_UMAMI_HOST?.trim() || 'https://cloud.umami.is'
).replace(/\/+$/, '')
const endpointProprio = import.meta.env.VITE_ANALYTICS_ENDPOINT?.trim()
const depurar = import.meta.env.VITE_ANALYTICS_DEBUG === 'true'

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
      enviar(`${umamiHost}/api/send`, {
        type: 'event',
        payload: {
          website: umamiWebsiteId,
          // Só o caminho, sem parâmetros: o link de um perfil leva o
          // id do negócio, que já vai no evento de abertura.
          url: window.location.pathname,
          name: evento,
          data: limpos,
        },
      })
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
  registrarEvento('visita')
}
