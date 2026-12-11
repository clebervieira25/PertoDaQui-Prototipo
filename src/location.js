// Funções de localização do PertoDaqui.
//
// As coordenadas de cada comércio ficam salvas como latitude/longitude
// (número) ou null quando o comércio ainda não cadastrou a localização.
// A localização da pessoa que está navegando NUNCA é salva: ela fica só
// na memória da página enquanto a aba estiver aberta.

export function coordenadasValidas(latitude, longitude) {
  return (
    typeof latitude === 'number' &&
    typeof longitude === 'number' &&
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    latitude >= -90 &&
    latitude <= 90 &&
    longitude >= -180 &&
    longitude <= 180
  )
}

// Converte um valor vindo do cadastro antigo (ou digitado no formulário)
// para número, aceitando vírgula como separador decimal. Retorna null
// quando o valor está vazio ou não é um número válido.
export function converterCoordenada(valor) {
  if (valor === null || valor === undefined || valor === '') return null
  const numero =
    typeof valor === 'number'
      ? valor
      : Number(String(valor).trim().replace(',', '.'))
  return Number.isFinite(numero) ? numero : null
}

// Distância em linha reta (fórmula de haversine) entre dois pontos,
// em quilômetros. Retorna null se algum ponto não tiver coordenadas.
export function distanciaKm(pontoA, pontoB) {
  if (
    !pontoA ||
    !pontoB ||
    !coordenadasValidas(pontoA.latitude, pontoA.longitude) ||
    !coordenadasValidas(pontoB.latitude, pontoB.longitude)
  ) {
    return null
  }

  const raioTerraKm = 6371
  const paraRadiano = (graus) => (graus * Math.PI) / 180
  const diferencaLatitude = paraRadiano(pontoB.latitude - pontoA.latitude)
  const diferencaLongitude = paraRadiano(pontoB.longitude - pontoA.longitude)
  const a =
    Math.sin(diferencaLatitude / 2) ** 2 +
    Math.cos(paraRadiano(pontoA.latitude)) *
      Math.cos(paraRadiano(pontoB.latitude)) *
      Math.sin(diferencaLongitude / 2) ** 2

  return 2 * raioTerraKm * Math.asin(Math.min(1, Math.sqrt(a)))
}

// "a 850 m de você" / "a 2,3 km de você" (formatação pt-BR).
export function formatarDistancia(km) {
  if (km === null || km === undefined || !Number.isFinite(km)) return ''
  if (km < 0.01) return 'a menos de 10 m de você'
  if (km < 1) {
    const metros = Math.round((km * 1000) / 10) * 10
    return `a ${metros.toLocaleString('pt-BR')} m de você`
  }
  const formatado = km.toLocaleString('pt-BR', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })
  return `a ${formatado} km de você`
}

// Link de rota do Google Maps ("Como chegar").
// Usa as coordenadas quando o comércio tem; senão, usa o endereço
// escrito + bairro + Russas-CE. Se a localização da pessoa já tiver
// sido obtida, ela entra como ponto de partida (origin).
export function linkComoChegar(estabelecimento, localizacaoUsuario = null) {
  const parametros = new URLSearchParams({ api: '1' })

  if (
    localizacaoUsuario &&
    coordenadasValidas(
      localizacaoUsuario.latitude,
      localizacaoUsuario.longitude,
    )
  ) {
    parametros.set(
      'origin',
      `${localizacaoUsuario.latitude},${localizacaoUsuario.longitude}`,
    )
  }

  if (
    coordenadasValidas(
      estabelecimento?.latitude,
      estabelecimento?.longitude,
    )
  ) {
    parametros.set(
      'destination',
      `${estabelecimento.latitude},${estabelecimento.longitude}`,
    )
  } else {
    const endereco = String(estabelecimento?.endereco ?? '').trim()
    const bairro = String(estabelecimento?.bairro ?? '').trim()
    const local = String(estabelecimento?.local ?? '').trim()
    const partes = [endereco || local, bairro].filter(Boolean)
    const destinoTexto = partes.join(', ')
    parametros.set(
      'destination',
      /russas/i.test(destinoTexto)
        ? destinoTexto || 'Russas - CE'
        : [destinoTexto, 'Russas - CE'].filter(Boolean).join(', '),
    )
  }

  return `https://www.google.com/maps/dir/?${parametros.toString()}`
}

// Pede a localização ao navegador. Só deve ser chamada a partir de um
// clique da pessoa. Resolve com { latitude, longitude } ou rejeita com
// um erro que já traz uma mensagem pronta em pt-BR (erro.message) e o
// código original (erro.code: 1 = negada, 2 = indisponível, 3 = timeout,
// 0 = navegador sem suporte).
export function obterLocalizacaoAtual() {
  return new Promise((resolve, reject) => {
    if (!('geolocation' in navigator)) {
      const erro = new Error(
        'Este navegador não tem suporte a localização. Tente abrir o PertoDaqui no navegador do celular.',
      )
      erro.code = 0
      reject(erro)
      return
    }

    navigator.geolocation.getCurrentPosition(
      (posicao) => {
        resolve({
          latitude: posicao.coords.latitude,
          longitude: posicao.coords.longitude,
        })
      },
      (erroOriginal) => {
        const mensagens = {
          1: 'Permissão de localização negada. Para ver o que está perto de você, permita o acesso à localização nas configurações do navegador.',
          2: 'Não foi possível descobrir sua localização agora. Verifique se o GPS/localização do aparelho está ligado e tente de novo.',
          3: 'A localização demorou demais para responder. Tente de novo em um lugar com sinal melhor.',
        }
        const erro = new Error(
          mensagens[erroOriginal.code] ??
            'Não foi possível obter sua localização agora. Tente de novo.',
        )
        erro.code = erroOriginal.code
        reject(erro)
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 60000,
      },
    )
  })
}
