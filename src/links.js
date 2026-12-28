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

// Normaliza o telefone para o formato que o WhatsApp aceita:
// 55 + DDD + 9 dígitos (celular). Aceita número salvo com ou sem
// 55, com máscara e celular antigo sem o 9. Fixo (8 dígitos
// começando em 2-5) fica como está. Retorna '' se não der para
// montar um número válido, para o botão nem aparecer quebrado.
export function normalizarTelefoneWhatsApp(numero) {
  let digitos = String(numero ?? '').replace(/\D/g, '')
  if (!digitos) return ''
  if (digitos.startsWith('0')) digitos = digitos.replace(/^0+/, '')
  // Sem DDI: DDD + número (10 ou 11 dígitos) ganha o 55.
  if (digitos.length === 10 || digitos.length === 11) {
    digitos = `55${digitos}`
  }
  if (!digitos.startsWith('55')) return ''
  const ddd = digitos.slice(2, 4)
  let assinante = digitos.slice(4)
  if (!/^[1-9][0-9]$/.test(ddd)) return ''
  // Celular antigo sem o 9: 8 dígitos começando em 6-9.
  if (assinante.length === 8 && /^[6-9]/.test(assinante)) {
    assinante = `9${assinante}`
  }
  if (assinante.length === 9 && assinante.startsWith('9')) {
    return `55${ddd}${assinante}`
  }
  // Fixo: 8 dígitos começando em 2-5.
  if (assinante.length === 8 && /^[2-5]/.test(assinante)) {
    return `55${ddd}${assinante}`
  }
  return ''
}

export function montarLinkWhatsApp(numero, mensagem) {
  const digitos = normalizarTelefoneWhatsApp(numero)
  if (!digitos) return ''
  // api.whatsapp.com/send abre direto a conversa no aplicativo;
  // o wa.me com target=_blank no Android caía na página
  // intermediária e não abria o bate-papo do cliente.
  const texto = mensagem ? `&text=${encodeURIComponent(mensagem)}` : ''
  return `https://api.whatsapp.com/send?phone=${digitos}${texto}`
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

// Formulário "Divulgar meu negócio" (simplificado a pedido do
// Cleber em 27/12/2026): só nome, categoria, bairro, rua com
// número e WhatsApp. O resto é completado na conversa.
export function montarLinkSolicitacao(dados, numeroPertoDaqui) {
  const campo = (nome) => String(dados?.[nome] ?? '').trim()
  const linhas = [
    'Olá! Quero adicionar meu negócio no PertoDaqui.',
    '',
    `Negócio: ${campo('nome')}`,
    `Categoria: ${campo('categoria')}`,
    `Bairro: ${campo('bairro')}`,
    `Rua com número: ${campo('ruaNumero')}`,
    `Meu WhatsApp: ${campo('whatsapp')}`,
  ]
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
