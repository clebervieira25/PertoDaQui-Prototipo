// Geração dos links compartilháveis e de WhatsApp do PertoDaqui.
// Funções puras (sem window/navigator), para poderem ser testadas.

// Link direto do perfil: a mesma página, só com ?negocio=<id>.
// Qualquer busca/filtro/hash anterior sai, para o link compartilhado
// abrir limpo direto no perfil.
export function montarLinkPerfil(item, urlAtual) {
  const url = new URL(urlAtual)
  url.search = ''
  url.hash = ''
  url.searchParams.set('negocio', String(item.id))
  return url.toString()
}

export function montarLinkWhatsApp(numero, mensagem) {
  const digitos = String(numero ?? '').replace(/\D/g, '')
  return `https://wa.me/${digitos}?text=${encodeURIComponent(mensagem)}`
}

// Formulário "Divulgar meu negócio": monta a mensagem pronta que o
// comerciante envia para o WhatsApp do PertoDaqui. Campos opcionais
// vazios simplesmente não entram na mensagem.
export function montarLinkSolicitacao(dados, numeroPertoDaqui) {
  const campo = (nome) => String(dados?.[nome] ?? '').trim()
  const linhas = [
    'Olá! Quero adicionar meu negócio no PertoDaqui.',
    '',
    `Negócio: ${campo('nome')}`,
    `Categoria: ${campo('categoria')}`,
    `Bairro: ${campo('bairro')}`,
    `Meu WhatsApp: ${campo('whatsapp')}`,
  ]
  if (campo('instagram')) linhas.push(`Instagram: ${campo('instagram')}`)
  if (campo('horario')) linhas.push(`Horário: ${campo('horario')}`)
  linhas.push('', 'Vou enviar uma foto do negócio em seguida.')
  return montarLinkWhatsApp(numeroPertoDaqui, linhas.join('\n'))
}

// Botões de confiança do perfil. Nesta fase, sem login e sem
// back-end, reivindicar perfil e avisar erro chegam pelo WhatsApp
// do Cleber, já identificando o negócio e o link do perfil.
export function montarLinkConfianca(item, tipo, numeroPertoDaqui, urlAtual) {
  const linkPerfil = montarLinkPerfil(item, urlAtual)
  const identificacao = [
    `Negócio: ${item.nome}`,
    item.categoria
      ? `Categoria: ${item.categoria}${item.subcategoria ? ` • ${item.subcategoria}` : ''}`
      : '',
    `Perfil no PertoDaqui: ${linkPerfil}`,
  ].filter(Boolean)

  const linhas =
    tipo === 'dono'
      ? [
          'Olá! Sou o dono deste negócio e quero reivindicar/completar o perfil no PertoDaqui.',
          '',
          ...identificacao,
          '',
          'Posso enviar WhatsApp, horário, bairro e foto atualizados por aqui.',
        ]
      : [
          'Olá! Encontrei uma informação errada neste perfil do PertoDaqui.',
          '',
          ...identificacao,
          '',
          'O que está errado é: ',
        ]

  return montarLinkWhatsApp(numeroPertoDaqui, linhas.join('\n'))
}
