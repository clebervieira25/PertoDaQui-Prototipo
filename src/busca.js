// Regras de busca do PertoDaqui.
//
// Este arquivo concentra a parte que precisa continuar previsível
// conforme a base cresce: normalização de acentos, sinônimos locais,
// tolerância pequena a erro de digitação e interpretação de horário.
// Ele não depende de React, para poder ser testado isoladamente.

// Remove acentos, pontuação e espaços repetidos. A busca usa sempre
// esta forma, tanto para o termo digitado quanto para os dados do
// negócio: "açaí", "acai" e "AÇAÍ" viram a mesma coisa.
export function normalizarTexto(texto) {
  return String(texto ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ')
}

// Sinônimos locais editáveis.
//
// A chave é como a pessoa costuma procurar; os valores são palavras
// que existem (ou podem existir) no nome, categoria, subcategoria,
// descrição, bairro, local ou endereço. Para adicionar um termo novo,
// basta acrescentar uma linha aqui — não precisa mexer na tela.
//
// Os valores já estão sem acento porque a comparação é normalizada.
export const sinonimosBusca = {
  manicuri: ['manicure'],
  manicure: ['manicure'],
  unha: ['manicure'],
  unhas: ['manicure'],
  borracharia: ['borracharia', 'automotivo'],
  borracheiro: ['borracharia', 'automotivo'],
  pneu: ['borracharia', 'automotivo', 'autopecas'],
  pneus: ['borracharia', 'automotivo', 'autopecas'],
  acai: ['acaiteria', 'acai'],
  farmacia: ['farmacia'],
  remedio: ['farmacia'],
  remedios: ['farmacia'],
  lanche: ['lanchonete', 'alimentacao'],
  lanches: ['lanchonete', 'alimentacao'],
  comida: ['alimentacao', 'restaurante', 'lanchonete'],
  almoco: ['restaurante', 'marmitaria', 'alimentacao'],
  jantar: ['restaurante', 'pizzaria', 'lanchonete', 'alimentacao'],
  pizza: ['pizzaria', 'pizza'],
  hamburguer: ['hamburgueria', 'hamburguer'],
  burger: ['hamburgueria'],
  roupa: ['loja de roupas', 'roupas'],
  roupas: ['loja de roupas', 'roupas'],
  moda: ['loja de roupas', 'comercio'],
  calcado: ['loja de calcados', 'calcados'],
  calcados: ['loja de calcados', 'calcados'],
  sapato: ['loja de calcados'],
  tenis: ['loja de calcados', 'material esportivo'],
  academia: ['academia'],
  treino: ['academia'],
  musculo: ['academia'],
  pet: ['pets e animais', 'pet shop', 'veterinaria'],
  cachorro: ['pets e animais', 'pet shop', 'veterinaria'],
  gato: ['pets e animais', 'pet shop', 'veterinaria'],
  racao: ['pet shop', 'agropecuaria', 'produtos para animais'],
  veterinario: ['veterinaria', 'pets e animais'],
  barbeiro: ['barbearia'],
  cabelo: ['salao de beleza', 'barbearia', 'beleza e estetica'],
  salao: ['salao de beleza', 'beleza e estetica'],
  dentista: ['odontologia'],
  dente: ['odontologia'],
  medico: ['clinica medica', 'saude e bem estar'],
  clinica: ['clinica medica', 'saude e bem estar'],
  mercado: ['mercado', 'mercearia'],
  supermercado: ['mercado'],
  padaria: ['padaria'],
  pao: ['padaria'],
  bolo: ['doceria', 'padaria'],
  doce: ['doceria', 'sorveteria'],
  sorvete: ['sorveteria'],
  cafe: ['cafeteria'],
  celular: ['celulares e acessorios', 'assistencia tecnica', 'tecnologia'],
  telefone: ['celulares e acessorios', 'assistencia tecnica', 'tecnologia'],
  computador: ['informatica', 'assistencia tecnica', 'tecnologia'],
  internet: ['internet e telecom', 'tecnologia'],
  oficina: ['oficina mecanica', 'automotivo'],
  mecanico: ['oficina mecanica', 'automotivo', 'servicos'],
  carro: ['automotivo', 'oficina mecanica', 'autopecas'],
  moto: ['automotivo', 'oficina mecanica', 'transporte e mototaxi'],
  mototaxi: ['transporte e mototaxi'],
  taxi: ['transporte e mototaxi', 'transporte'],
  construcao: ['casa e construcao', 'material de construcao'],
  cimento: ['material de construcao', 'casa e construcao'],
  movel: ['moveis', 'comercio'],
  moveis: ['moveis', 'comercio'],
  escola: ['escola', 'educacao'],
  curso: ['curso profissionalizante', 'educacao'],
  advogado: ['advocacia', 'profissionais'],
  contador: ['contabilidade', 'profissionais'],
  contabilidade: ['contabilidade', 'profissionais'],
  foto: ['fotografia', 'eventos e lazer'],
  fotografo: ['fotografia', 'eventos e lazer'],
  festa: ['eventos e lazer', 'buffet', 'decoracao de festas'],
  hotel: ['turismo', 'hotel'],
  pousada: ['turismo', 'hotel'],
  banco: ['banco e financeira', 'profissionais'],
  loterica: ['loterica'],
  gas: ['gas de cozinha'],
  otica: ['otica'],
  oculos: ['otica'],
  bebe: ['artigos para bebe'],
  crianca: ['artigos para bebe', 'brinquedos'],
  brinquedo: ['brinquedos'],
  papelaria: ['papelaria'],
  presente: ['presentes', 'comercio'],
  eletronico: ['eletronicos', 'tecnologia'],
  eletronicos: ['eletronicos', 'tecnologia'],
  limpeza: ['limpeza', 'produtos de limpeza', 'servicos'],
  costura: ['costura', 'servicos'],
  eletricista: ['eletricista', 'servicos'],
  encanador: ['encanador', 'servicos'],
}

function textoBuscavelDoItem(item) {
  return normalizarTexto(
    [
      item?.nome,
      item?.categoria,
      item?.subcategoria,
      item?.descricao,
      item?.bairro,
      item?.local,
      item?.endereco,
    ]
      .filter(Boolean)
      .join(' '),
  )
}

// Distância de edição (Levenshtein) com corte antecipado: se passar
// do limite, para de calcular. É o que permite "manicuri" encontrar
// "manicure" sem transformar a busca numa varredura pesada.
export function distanciaEdicao(a, b, limite = 2) {
  const primeira = String(a ?? '')
  const segunda = String(b ?? '')
  if (Math.abs(primeira.length - segunda.length) > limite) return limite + 1
  if (primeira === segunda) return 0

  let anterior = Array.from({ length: segunda.length + 1 }, (_, i) => i)
  for (let i = 1; i <= primeira.length; i += 1) {
    const atual = [i]
    let menorDaLinha = atual[0]
    for (let j = 1; j <= segunda.length; j += 1) {
      const custo = primeira[i - 1] === segunda[j - 1] ? 0 : 1
      atual[j] = Math.min(
        anterior[j] + 1,
        atual[j - 1] + 1,
        anterior[j - 1] + custo,
      )
      menorDaLinha = Math.min(menorDaLinha, atual[j])
    }
    if (menorDaLinha > limite) return limite + 1
    anterior = atual
  }
  return anterior[segunda.length]
}

function limiteErro(palavra) {
  // Palavra curta com erro vira ruído ("pet" não pode achar "pão").
  // A partir de 5 letras, 1 erro; a partir de 8, até 2 erros.
  if (palavra.length >= 8) return 2
  if (palavra.length >= 5) return 1
  return 0
}

function palavraCorresponde(palavraBuscada, textoBuscavel, palavrasDoTexto) {
  const alternativas = [
    palavraBuscada,
    ...(sinonimosBusca[palavraBuscada] ?? []),
  ]

  for (const alternativa of alternativas) {
    const normalizada = normalizarTexto(alternativa)
    if (!normalizada) continue
    // Trecho exato: cobre "roupa" em "roupas" e frases de sinônimo
    // como "loja de roupas" ou "pets e animais".
    if (textoBuscavel.includes(normalizada)) return true

    // Erro de digitação só em palavra isolada e comprida o bastante.
    if (!normalizada.includes(' ')) {
      const limite = limiteErro(normalizada)
      if (
        limite > 0 &&
        palavrasDoTexto.some(
          (palavra) => distanciaEdicao(normalizada, palavra, limite) <= limite,
        )
      ) {
        return true
      }
    }
  }
  return false
}

// A busca é por palavra: todas as palavras digitadas precisam
// corresponder (ex.: "loja roupa centro" exige as três ideias).
// Termo vazio corresponde a tudo.
export function correspondeBusca(item, termoDigitado) {
  const termo = normalizarTexto(termoDigitado)
  if (!termo) return true

  const textoBuscavel = textoBuscavelDoItem(item)
  const palavrasDoTexto = textoBuscavel.split(' ').filter(Boolean)

  // Frase inteira primeiro: nome exato do negócio continua sendo o
  // caminho mais direto.
  if (textoBuscavel.includes(termo)) return true

  // Espaço não importa (pedido do Cleber em 28/12/2026): compara
  // também sem nenhum espaço dos dois lados, então
  // "pizzariafreitas", "pizzaria freitas" e "pizzaria  freitas"
  // encontram o mesmo estabelecimento.
  const termoSemEspaco = termo.replace(/\s+/g, '')
  if (
    termoSemEspaco &&
    textoBuscavel.replace(/\s+/g, '').includes(termoSemEspaco)
  ) {
    return true
  }

  return termo
    .split(' ')
    .filter(Boolean)
    .every((palavra) =>
      palavraCorresponde(palavra, textoBuscavel, palavrasDoTexto),
    )
}

const diasSemana = {
  su: 0,
  dom: 0,
  domingo: 0,
  mo: 1,
  seg: 1,
  segunda: 1,
  tu: 2,
  ter: 2,
  terca: 2,
  we: 3,
  qua: 3,
  quarta: 3,
  th: 4,
  qui: 4,
  quinta: 4,
  fr: 5,
  sex: 5,
  sexta: 5,
  sa: 6,
  sab: 6,
  sabado: 6,
}

function minutosDoHorario(hora, minuto = '0') {
  const h = Number(hora)
  const m = Number(minuto)
  if (!Number.isInteger(h) || !Number.isInteger(m)) return null
  if (h < 0 || h > 24 || m < 0 || m > 59 || (h === 24 && m !== 0)) return null
  return h * 60 + m
}

function intervaloAberto(inicio, fim, minutosAgora) {
  if (inicio === null || fim === null || inicio === fim) return null
  // Horário que vira a noite, ex.: 17:30-01:00.
  if (fim < inicio) return minutosAgora >= inicio || minutosAgora < fim
  return minutosAgora >= inicio && minutosAgora < fim
}

function normalizarHorario(texto) {
  return String(texto ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
}

function diasDoTrecho(trecho) {
  const texto = normalizarTexto(trecho)
    .replace(/\b(feira)\b/g, '')
    .trim()
  if (!texto) return null

  const partes = texto.split(/\s+(?:a|ate|-)\s+|\s*-\s*/)
  if (partes.length === 2) {
    const inicio = diasSemana[partes[0].trim()]
    const fim = diasSemana[partes[1].trim()]
    if (inicio === undefined || fim === undefined) return null
    const dias = []
    let atual = inicio
    // Intervalo pode virar a semana, ex.: sex a seg.
    for (let i = 0; i < 7; i += 1) {
      dias.push(atual)
      if (atual === fim) break
      atual = (atual + 1) % 7
    }
    return dias
  }

  const dias = texto
    .split(/[,\s]+/)
    .filter(Boolean)
    .map((dia) => diasSemana[dia])
  return dias.length > 0 && dias.every((dia) => dia !== undefined)
    ? dias
    : null
}

// Interpreta horários simples e os formatos já presentes na base
// importada do OpenStreetMap, por exemplo:
// - "24/7"
// - "Mo-Sa 08:00-18:00"
// - "Mo, We-Su 17:30-22:30"
// - "07:30-11:30,13:00-17:00" (sem dia = todos os dias)
// - "Seg a sáb, 8h às 18h"
// - "Segunda a sábado, 8h às 18h"
//
// Retorna true (aberto), false (fechado pelo horário informado) ou
// null (sem horário ou horário que não dá para interpretar com
// segurança). Null nunca deve ser tratado como fechado.
export function abertoAgora(horario, agora = new Date()) {
  const textoOriginal = String(horario ?? '').trim()
  if (!textoOriginal) return null
  const textoNormalizado = normalizarTexto(textoOriginal)
  if (textoNormalizado === '24 7' || textoNormalizado.includes('24 horas')) {
    return true
  }

  const diaHoje = agora.getDay()
  const minutosAgora = agora.getHours() * 60 + agora.getMinutes()

  // Separa regras por ";" (formato comum do OpenStreetMap). A vírgula
  // fica dentro da regra porque ela também separa dias e intervalos.
  const regras = textoOriginal.split(';').map((regra) => regra.trim()).filter(Boolean)
  let interpretouAlgumaRegra = false

  for (const regra of regras) {
    const texto = normalizarHorario(regra)
    const intervalos = [
      ...texto.matchAll(
        /(\d{1,2})(?::|h)?(\d{2})?\s*(?:-|as|ate)\s*(\d{1,2})(?::|h)?(\d{2})?/g,
      ),
    ]
    if (intervalos.length === 0) continue

    // O que vem antes do primeiro intervalo é a parte dos dias.
    const parteDias = texto.slice(0, intervalos[0].index).replace(/,+$/, '').trim()
    const dias = parteDias ? diasDoTrecho(parteDias) : [0, 1, 2, 3, 4, 5, 6]
    if (!dias) continue

    interpretouAlgumaRegra = true
    if (!dias.includes(diaHoje)) continue

    for (const intervalo of intervalos) {
      const inicio = minutosDoHorario(intervalo[1], intervalo[2] ?? '0')
      const fim = minutosDoHorario(intervalo[3], intervalo[4] ?? '0')
      const aberto = intervaloAberto(inicio, fim, minutosAgora)
      if (aberto === true) return true
      if (aberto === null) interpretouAlgumaRegra = false
    }
  }

  return interpretouAlgumaRegra ? false : null
}

// Filtro "aberto agora" (pedido do Cleber em 28/12/2026): com o
// filtro ativo, só aparece quem tem horário de funcionamento
// cadastrado e interpretável e está aberto neste momento. Quem não
// informou horário não aparece com o filtro ativo, e quem tem
// horário mas está fechado também não. Desativado, lista normal.
export function passaFiltroAbertoAgora(item, filtroAtivo, agora = new Date()) {
  if (!filtroAtivo) return true
  return abertoAgora(item?.horario, agora) === true
}
