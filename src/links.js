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

// CEP brasileiro: máscara 00000-000 a partir dos dígitos digitados
// e validação simples de 8 dígitos.
export function formatarCep(valor) {
  const digitos = String(valor ?? '').replace(/\D/g, '').slice(0, 8)
  if (digitos.length <= 5) return digitos
  return `${digitos.slice(0, 5)}-${digitos.slice(5)}`
}

export function cepValido(valor) {
  return String(valor ?? '').replace(/\D/g, '').length === 8
}

// Formulário "Divulgar meu negócio": monta a mensagem pronta que o
// comerciante envia para o WhatsApp do PertoDaqui, com o endereço
// completo (rua, número, complemento, bairro, CEP e Russas-CE).
// Campos opcionais vazios simplesmente não entram na mensagem.
// A imagem principal/logo não vai anexada pelo wa.me: a mensagem
// avisa que o comerciante a anexa na conversa logo depois.
export function montarLinkSolicitacao(dados, numeroPertoDaqui) {
  const campo = (nome) => String(dados?.[nome] ?? '').trim()
  const linhas = [
    'Olá! Quero adicionar meu negócio no PertoDaqui.',
    '',
    `Negócio: ${campo('nome')}`,
    `Categoria: ${campo('categoria')}`,
  ]
  if (campo('subcategoria')) {
    linhas.push(`Subcategoria: ${campo('subcategoria')}`)
  }
  if (campo('rua')) {
    const numero = campo('numero')
    const endereco = [
      campo('rua'),
      numero ? `nº ${numero}` : '',
      campo('complemento'),
    ]
      .filter(Boolean)
      .join(', ')
    linhas.push(`Endereço: ${endereco}`)
  }
  if (campo('bairro')) linhas.push(`Bairro: ${campo('bairro')}`)
  if (campo('cep')) {
    linhas.push(`CEP: ${formatarCep(campo('cep'))} — Russas/CE`)
  }
  linhas.push(`Meu WhatsApp: ${campo('whatsapp')}`)
  if (campo('instagram')) linhas.push(`Instagram: ${campo('instagram')}`)
  if (campo('horario')) linhas.push(`Horário: ${campo('horario')}`)
  linhas.push(
    '',
    dados?.temImagem
      ? 'Vou anexar a imagem principal/logo do negócio aqui na conversa, logo em seguida.'
      : 'Vou enviar a imagem principal/logo do negócio em seguida.',
  )
  return montarLinkWhatsApp(numeroPertoDaqui, linhas.join('\n'))
}

// Botões de confiança do perfil. Nesta fase, sem login e sem
// back-end, reivindicar perfil e pedir correção/exclusão chegam
// pelo WhatsApp do Cleber, já identificando o negócio e o link do
// perfil. A alteração é feita no código, valendo para todos.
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
          'Olá! Quero pedir uma correção ou a exclusão deste perfil no PertoDaqui.',
          '',
          ...identificacao,
          '',
          'O que eu quero corrigir (ou se quero excluir o perfil) é: ',
        ]

  return montarLinkWhatsApp(numeroPertoDaqui, linhas.join('\n'))
}
