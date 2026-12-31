import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Search,
  MapPin,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  ArrowUpRight,
  Store,
  Utensils,
  ShoppingBag,
  Heart,
  SlidersHorizontal,
  Menu,
  X,
  Star,
  MapPinned,
  Sparkles,
  HeartPulse,
  Wrench,
  GraduationCap,
  House,
  Car,
  PawPrint,
  Laptop,
  PartyPopper,
  Briefcase,
  Navigation,
  LocateFixed,
  MessageCircle,
  Share2,
  Clock,
  BadgeCheck,
  Flag,
  CalendarDays,
  Camera,
  ArrowUp,
} from 'lucide-react'
import './App.css'
import comerciosImportados from './data/comerciosImportados.json'
import espetinhosChurrascarias from './data/espetinhosChurrascarias.json'
import alimentacaoVarredura from './data/alimentacaoVarredura.json'
import varreduraGeral from './data/varreduraGeral.json'
import varredura28dez from './data/varredura28dez.json'
import agendaCultural from './data/agendaCultural.json'
import { buscarImagem } from './imageStorage'
import { imagensDoPerfil } from './galeria.js'
import {
  coordenadasValidas,
  converterCoordenada,
  distanciaKm,
  formatarDistancia,
  linkComoChegar,
  obterLocalizacaoAtual,
} from './location.js'
import { registrarEvento, registrarVisita } from './analytics.js'
import {
  abertoAgora,
  correspondeBusca,
  normalizarTexto,
  passaFiltroAbertoAgora,
} from './busca.js'
import {
  montarLinkConfianca,
  montarLinkPerfil,
  montarLinkSolicitacao,
  montarLinkWhatsApp,
} from './links.js'

// WhatsApp do Cleber que recebe os pedidos de cadastro de
// comerciantes (DDI + DDD + numero, so digitos, formato do wa.me).
// Enquanto o back-end nao existe, o pedido chega por WhatsApp e o
// perfil e publicado manualmente no codigo, para aparecer para todos
// (o cadastro antigo ficava salvo so no aparelho do comerciante).
const WHATSAPP_PERTO_DAQUI = '5588993301847'

const categorias = [
  { nome: 'Todos', icone: Store },
  { nome: 'Alimentação', icone: Utensils },
  { nome: 'Comércio', icone: ShoppingBag },
  { nome: 'Beleza e estética', icone: Sparkles },
  { nome: 'Saúde e bem-estar', icone: HeartPulse },
  { nome: 'Serviços', icone: Wrench },
  { nome: 'Educação', icone: GraduationCap },
  { nome: 'Casa e construção', icone: House },
  { nome: 'Automotivo', icone: Car },
  { nome: 'Pets e animais', icone: PawPrint },
  { nome: 'Tecnologia', icone: Laptop },
  { nome: 'Eventos e lazer', icone: PartyPopper },
  { nome: 'Profissionais', icone: Briefcase },
]

// Base importada do OpenStreetMap: 341 comércios e serviços reais de
// Russas-CE (dados © OpenStreetMap contributors, licença ODbL).
// Esta base vem sempre do código. Ajustes locais antigos já salvos
// no aparelho continuam sendo lidos (ver registrosLocais), sem apagar
// nada de quem já usava o site; mas não há mais edição pública:
// correção e exclusão são pedidas pelo WhatsApp do Cleber e feitas
// no código, valendo para todos.
const estabelecimentosImportados = comerciosImportados.map((item) => ({
  ...item,
  id: item.osmId,
  nota: '',
  destaque: '',
  // Foto real já cadastrada na base importada (perfil do
  // Instagram/Facebook conferido nas varreduras de 27/12/2026).
  imagem: item.imagem
    ? `${import.meta.env.BASE_URL}images/${item.imagem}`
    : '',
  imagemId: null,
  galeria: item.imagem
    ? [`${import.meta.env.BASE_URL}images/${item.imagem}`]
    : [],
  galeriaIds: [],
  facebook: item.facebook ?? '',
  tiktok: '',
  novo: false,
  perfilConfirmado: false,
}))

// Mi Glow Nails: primeiro negócio cadastrado com arte própria no
// PertoDaqui (banner do cabeçalho + destaque do hero). Entra na base
// do código, junto dos importados, para aparecer em qualquer
// dispositivo. Dados completados por Cleber em 30/12/2026:
// WhatsApp, endereço, bairro e horário confirmados.
const imagemDestaqueMiGlow = `${import.meta.env.BASE_URL}images/mi-glow-nails-destaque.svg`

const miGlowNails = {
  id: 'mi-glow-nails',
  nome: 'Mi Glow Nails',
  categoria: 'Beleza e estética',
  subcategoria: 'Manicure',
  descricao:
    'Unhas bem cuidadas e sempre lindas, com higiene e segurança em todo atendimento. Atendimento com a Michelle: seu brilho, nosso cuidado!',
  bairro: 'Catumbela',
  local: 'Russas, CE',
  endereco: 'Rua Sgt Paulo Célio Santiago Félix, 545 - Catumbela - Russas - CE',
  horario: 'Segunda a sábado, 8h às 18h',
  telefone: '5588992504454',
  latitude: null,
  longitude: null,
  instagram: 'https://www.instagram.com/miglow_nails',
  site: '',
  facebook: '',
  tiktok: '',
  nota: '',
  destaque: 'Destaque',
  imagem: imagemDestaqueMiGlow,
  imagemId: null,
  galeria: [imagemDestaqueMiGlow],
  galeriaIds: [],
  fonte: 'Cadastro PertoDaqui',
  novo: false,
  // Cadastro manual confirmado com a dona (arte própria e
  // clientes novas relatadas por ela em 27/12/2026).
  perfilConfirmado: true,
}

// Espetinhos e churrascarias da varredura de 27/12/2026 (Google,
// Instagram e Facebook), conferidos contra a base para não duplicar.
// Todos numa subcategoria só: "Espetinho e churrascaria". Foto só
// real do estabelecimento (public/images/); sem foto real, o campo
// imagem fica vazio e o site usa o tratamento padrão.
const estabelecimentosVarredura = [...espetinhosChurrascarias, ...alimentacaoVarredura, ...varreduraGeral, ...varredura28dez].map((item) => ({
  ...item,
  nota: '',
  destaque: '',
  imagem: item.imagem
    ? `${import.meta.env.BASE_URL}images/${item.imagem}`
    : '',
  imagemId: null,
  galeria: Array.isArray(item.galeria) && item.galeria.length > 0
    ? item.galeria
        .slice(0, 5)
        .map((imagem) => `${import.meta.env.BASE_URL}images/${imagem}`)
    : item.imagem
      ? [`${import.meta.env.BASE_URL}images/${item.imagem}`]
      : [],
  galeriaIds: [],
  tiktok: '',
  // Entraram nas varreduras de 27/12/2026: alimenta o bloco
  // "Novos no PertoDaqui". Varredura não é confirmação do dono;
  // confirmado só quando o dono responde e completa os dados.
  novo: true,
  perfilConfirmado: item.perfilConfirmado ?? false,
}))

// Cadastro pelo formulário/WhatsApp em 28/12/2026, confirmado
// pelo próprio dono (Fabilio Oliveira). Ele informou a rua no
// campo bairro; bairro não foi informado. Horário, serviços e
// formas de pagamento vieram do perfil comercial dele no
// WhatsApp, print enviado por Cleber em 28/12/2026.
const motoTaxiCorridaParticular = {
  id: 'moto-taxi-corrida-particular-fabilio',
  nome: 'Moto Táxi Corrida Particular',
  categoria: 'Serviços',
  subcategoria: 'Transporte e mototáxi',
  descricao:
    'Corrida Particular de carro e moto em Russas, com Fabilio Oliveira. Serviço de táxi e transporte, conforto e rapidez. Aceita Pix e cartões. Orçamentos e viagens pelo WhatsApp.',
  bairro: '',
  local: 'Russas, CE',
  endereco: 'Rua Sargento Paulo Célio Santiago Félix, 128 - Russas - CE',
  horario: 'Aberto 24 horas, todos os dias',
  telefone: '5588993309258',
  latitude: null,
  longitude: null,
  instagram: '',
  site: '',
  facebook: '',
  tiktok: '',
  nota: '',
  destaque: '',
  imagem: `${import.meta.env.BASE_URL}images/moto-taxi-corrida-particular.svg`,
  imagemId: null,
  galeria: [`${import.meta.env.BASE_URL}images/moto-taxi-corrida-particular.svg`],
  galeriaIds: [],
  fonte: 'Cadastro PertoDaqui pelo WhatsApp em 28/12/2026',
  novo: true,
  perfilConfirmado: true,
}

const estabelecimentosBase = [
  miGlowNails,
  motoTaxiCorridaParticular,
  ...estabelecimentosVarredura,
  ...estabelecimentosImportados,
]

const idsBase = new Set(estabelecimentosBase.map((item) => item.id))

// Os 3 comércios fictícios das versões anteriores do protótipo.
// Eles podem estar salvos no navegador de quem já visitou o site e
// não devem voltar como cadastro local.
const nomesExemplosFicticios = new Set([
  'Sabor da Praça',
  'Café & Prosa',
  'Essência Boutique',
])

// Dados salvos por versões antigas do protótipo podem ter categorias
// como "Restaurantes" e não ter o campo bairro. Esta função ajusta
// esses registros ao carregar, sem apagar o que a pessoa cadastrou.
const categoriasAntigas = {
  Restaurantes: { categoria: 'Alimentação', subcategoria: 'Restaurante' },
  Cafeterias: { categoria: 'Alimentação', subcategoria: 'Cafeteria' },
  Lojas: { categoria: 'Comércio', subcategoria: 'Loja de roupas' },
}

function ajustarEstabelecimentoSalvo(item) {
  const ajuste = categoriasAntigas[item.categoria]
  const latitudeSalva = converterCoordenada(item.latitude)
  const longitudeSalva = converterCoordenada(item.longitude)
  const coordenadas = coordenadasValidas(latitudeSalva, longitudeSalva)
    ? { latitude: latitudeSalva, longitude: longitudeSalva }
    : { latitude: null, longitude: null }
  const bairroDoLocal = String(item.local ?? '').split(',')[0].trim()
  return {
    ...item,
    categoria: ajuste?.categoria ?? item.categoria,
    subcategoria: item.subcategoria || ajuste?.subcategoria || '',
    bairro:
      item.bairro ||
      (bairroDoLocal && normalizarTexto(bairroDoLocal) !== 'russas'
        ? bairroDoLocal
        : ''),
    endereco: item.endereco ?? '',
    horario: item.horario ?? '',
    telefone: item.telefone ?? '',
    // Cadastros antigos sem coordenadas viram null (sem localização
    // cadastrada), em vez de quebrar a busca por proximidade.
    latitude: coordenadas.latitude,
    longitude: coordenadas.longitude,
  }
}

// Vitrines de anúncio (banner do topo e hero): por enquanto, sem
// anunciante pago, intercala um estabelecimento já existente no
// PertoDaqui e o anúncio "Anuncie aqui seu estabelecimento e tenha
// mais visibilidade" (pedido do Cleber em 28/12/2026). Nada de
// imagem ilustrativa de banco de imagens.
const slideAnuncieAqui = { tipo: 'anuncie-aqui', id: 'anuncie-aqui' }

function intercalarComAnuncieAqui(estabelecimentos) {
  return estabelecimentos.flatMap((item) => [
    { tipo: 'estabelecimento', id: `estabelecimento-${item.id}`, item },
    slideAnuncieAqui,
  ])
}

// Sem foto real, o card usa placeholder tipográfico (iniciais +
// categoria), nunca imagem ilustrativa de outro lugar: regra do
// Cleber de 27/12/2026 ("nada de criar imagens ilustrativas").

const rotulosOrdenacao = {
  recomendados: 'Recomendados',
  nome: 'Nome A-Z',
  nota: 'Melhor nota',
  perto: 'Mais perto',
}

// Opções do filtro de raio do "Perto de mim" (valor em km, '' = qualquer).
const opcoesRaio = [
  { valor: '', rotulo: 'Qualquer distância' },
  { valor: '1', rotulo: 'Até 1 km' },
  { valor: '3', rotulo: 'Até 3 km' },
  { valor: '5', rotulo: 'Até 5 km' },
  { valor: '10', rotulo: 'Até 10 km' },
]


// Descrição honesta para quem ainda não completou o perfil: usa só
// categoria/subcategoria e bairro/cidade, sem inventar serviços.
function descricaoExibida(item) {
  if (item.descricao?.trim()) return item.descricao
  const tipo = item.subcategoria || item.categoria
  return item.bairro
    ? `${tipo} no bairro ${item.bairro}, em Russas.`
    : `${tipo} em Russas.`
}

// Endereço completo para a prévia do card (pedido do Cleber em
// 27/12/2026): rua com número, bairro quando houver e cidade.
// Sem endereço cadastrado, mostra bairro/cidade como antes.
function enderecoCompleto(item) {
  const endereco = item.endereco?.trim()
  if (!endereco) return item.bairro ? `${item.bairro}, Russas` : item.local
  const bairro = item.bairro?.trim()
  if (bairro && !endereco.toLowerCase().includes(bairro.toLowerCase())) {
    return endereco.replace(/\s*-\s*Russas\s*-\s*CE$/i, ` - ${bairro}, Russas - CE`)
  }
  return endereco
}

function iniciaisDoNome(nome) {
  const palavras = String(nome ?? '')
    .replace(/[^\p{L}\p{N} ]/gu, ' ')
    .trim()
    .split(/\s+/)
    .filter((palavra) => palavra.length > 1)
  if (palavras.length === 0) return 'PD'
  return palavras
    .slice(0, 2)
    .map((palavra) => palavra[0].toUpperCase())
    .join('')
}

// Foto real do comércio tem prioridade. Sem foto real, placeholder
// tipográfico consistente: iniciais do nome, categoria/subcategoria
// e "Sem foto ainda" — sem fingir ser foto do lugar.
function FotoEstabelecimento({ item, imagensCarregadas, className }) {
  const foto =
    (item.imagemId && imagensCarregadas[item.imagemId]) ||
    item.imagem ||
    (item.galeria ?? []).find(Boolean) ||
    (item.galeriaIds ?? [])
      .map((id) => imagensCarregadas[id])
      .find(Boolean)
  if (foto) {
    return <img className={className} src={foto} alt={item.nome} loading="lazy" decoding="async" width="300" height="300" />
  }
  const IconeCategoria =
    categorias.find((categoria) => categoria.nome === item.categoria)?.icone ??
    Store
  return (
    <div
      className={`${className} foto-placeholder`}
      role="img"
      aria-label={`${item.nome} ainda sem foto`}
    >
      <span className="foto-placeholder-iniciais" aria-hidden="true">
        {iniciaisDoNome(item.nome)}
      </span>
      <span className="foto-placeholder-categoria">
        <IconeCategoria size={13} aria-hidden="true" />
        {item.subcategoria || item.categoria}
      </span>
      <span className="foto-placeholder-texto">
        <Camera size={11} aria-hidden="true" /> Sem foto ainda
      </span>
    </div>
  )
}


// Contador animado (modelo Directone): sobe até o número real
// quando aparece na tela; sem movimento para quem prefere menos.
function ContadorAnimado({ valor }) {
  const [exibido, setExibido] = useState(0)
  const ref = useRef(null)
  useEffect(() => {
    const elemento = ref.current
    if (!elemento) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setExibido(valor)
      return
    }
    let quadro
    const observador = new IntersectionObserver(
      (entradas) => {
        if (!entradas[0].isIntersecting) return
        observador.disconnect()
        const inicio = performance.now()
        const duracao = 1200
        const passo = (agoraMs) => {
          const progresso = Math.min(1, (agoraMs - inicio) / duracao)
          setExibido(Math.round(valor * (1 - Math.pow(1 - progresso, 3))))
          if (progresso < 1) quadro = requestAnimationFrame(passo)
        }
        quadro = requestAnimationFrame(passo)
      },
      { threshold: 0.4 },
    )
    observador.observe(elemento)
    return () => {
      observador.disconnect()
      if (quadro) cancelAnimationFrame(quadro)
    }
  }, [valor])
  return <span ref={ref}>{exibido.toLocaleString('pt-BR')}</span>
}

// Botão "Perto de mim" + status da localização (usado no hero e nos filtros).
function ControlePertoDeMim({
  status,
  localizacaoAtiva,
  aoAtivar,
  aoDesativar,
  anunciarStatus = true,
}) {
  return (
    <div className="controle-perto-de-mim">
      <div className="controle-perto-botoes">
        <button
          type="button"
          className={`botao-perto-de-mim ${localizacaoAtiva ? 'botao-perto-ativo' : ''}`}
          aria-pressed={localizacaoAtiva}
          disabled={status.tipo === 'buscando'}
          onClick={aoAtivar}
        >
          <LocateFixed size={17} />
          {status.tipo === 'buscando'
            ? 'Buscando localização…'
            : localizacaoAtiva
              ? 'Perto de mim ativado'
              : 'Perto de mim'}
        </button>
        {localizacaoAtiva && (
          <button
            type="button"
            className="botao-desativar-localizacao"
            onClick={aoDesativar}
          >
            Desativar localização
          </button>
        )}
      </div>
      {status.mensagem && (
        <p
          className={`status-localizacao status-localizacao-${status.tipo}`}
          aria-live={anunciarStatus ? 'polite' : undefined}
        >
          {status.mensagem}
        </p>
      )}

    </div>
  )
}

// Agenda cultural de Russas (pedido do Cleber em 27/12/2026,
// inspirado no Projeto Conheça). Eventos reais com fonte em
// src/data/agendaCultural.json; inclusão manual pelo WhatsApp,
// igual ao cadastro de comércio. Evento que já passou some da
// lista; evento anual rola para o ano seguinte.
function eventosDaAgenda(hoje = new Date()) {
  const inicioHoje = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate())
  return agendaCultural
    .map((evento) => {
      let inicio = new Date(`${evento.dataInicio}T00:00:00`)
      let fim = new Date(`${evento.dataFim}T23:59:59`)
      if (evento.anual) {
        while (fim < inicioHoje) {
          inicio = new Date(inicio.getFullYear() + 1, inicio.getMonth(), inicio.getDate())
          fim = new Date(fim.getFullYear() + 1, fim.getMonth(), fim.getDate(), 23, 59, 59)
        }
      }
      return { ...evento, inicio, fim }
    })
    .filter((evento) => evento.fim >= inicioHoje)
    .sort((a, b) => a.inicio - b.inicio)
}

const MESES_AGENDA = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ']

// Card em lista (melhoria de 27/12/2026): foto quadrada menor à
// esquerda — foto de perfil 150x150 não pixela —, nome e categoria
// em destaque, endereço completo, selos honestos (confirmado só
// para quem confirmou; aberto agora só com horário cadastrado) e
// ações diretas: WhatsApp, Instagram, como chegar e perfil.
function CardEstabelecimento({
  item,
  imagensCarregadas,
  favorito,
  aoAlternarFavorito,
  aoAbrir,
  localizacaoUsuario,
  agora,
}) {
  const statusAberto = abertoAgora(item.horario, agora)
  const distancia = localizacaoUsuario
    ? distanciaKm(localizacaoUsuario, item)
    : null
  const linkWhatsApp =
    montarLinkWhatsApp(
      item.telefone,
      `Olá! Encontrei ${item.nome} no PertoDaqui e gostaria de mais informações.`,
    ) || null
  return (
    <article className="card-estabelecimento">
      <div className="card-foto">
        <FotoEstabelecimento
          item={item}
          imagensCarregadas={imagensCarregadas}
          className="card-foto-imagem"
        />
        {item.novo && <span className="selo-card selo-novo">Novo</span>}
      </div>
      <div className="card-info">
        <div className="card-categoria">
          {item.categoria}
          {item.subcategoria && ` • ${item.subcategoria}`}
        </div>
        <div className="card-titulo-linha">
          <h4>
            <button
              type="button"
              className="card-titulo-botao"
              onClick={() => aoAbrir(item)}
            >
              {item.nome}
            </button>
          </h4>
          <button
            type="button"
            className={`favorito ${favorito ? 'favorito-ativo' : ''}`}
            onClick={() => aoAlternarFavorito(item.id)}
            aria-label={favorito ? `Remover ${item.nome} dos favoritos` : `Adicionar ${item.nome} aos favoritos`}
            aria-pressed={favorito}
          >
            <Heart size={18} fill={favorito ? 'currentColor' : 'none'} />
          </button>
        </div>
        <div className="card-selos">
          {item.perfilConfirmado && (
            <span className="selo-confirmado">
              <BadgeCheck size={13} aria-hidden="true" /> Perfil confirmado pelo dono
            </span>
          )}
          {statusAberto === true && (
            <span className="card-aberto-agora">
              <Clock size={13} aria-hidden="true" /> Aberto agora
            </span>
          )}
          {localizacaoUsuario && distancia !== null && (
            <span className="card-distancia">
              <Navigation size={13} aria-hidden="true" /> {formatarDistancia(distancia)}
            </span>
          )}
        </div>
        <a
          className="card-endereco-link"
          href={linkComoChegar(item, localizacaoUsuario)}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Como chegar em ${item.nome} pelo Google Maps`}
          onClick={() =>
            registrarEvento('clique_como_chegar', {
              negocio_id: String(item.id),
              negocio_nome: item.nome,
              origem: 'card_endereco',
            })
          }
        >
          <MapPin size={14} aria-hidden="true" />
          <span>{enderecoCompleto(item)}</span>
        </a>
        <div className="card-acoes">
          {linkWhatsApp ? (
            <a
              className="card-acao card-acao-whatsapp"
              href={linkWhatsApp}
              rel="noopener noreferrer"
              aria-label={`Conversar com ${item.nome} pelo WhatsApp`}
              onClick={() =>
                registrarEvento('clique_whatsapp', {
                  negocio_id: String(item.id),
                  negocio_nome: item.nome,
                  categoria: item.categoria,
                  origem: 'card',
                })
              }
            >
              <MessageCircle size={16} aria-hidden="true" /> WhatsApp
            </a>
          ) : (
            <span className="card-acao card-acao-inativa" aria-label="WhatsApp não cadastrado">
              <MessageCircle size={16} aria-hidden="true" /> Sem WhatsApp
            </span>
          )}
          {item.instagram && (
            <a
              className="card-acao"
              href={item.instagram}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Instagram de ${item.nome}`}
            >
              Instagram
            </a>
          )}
          <a
            className="card-acao"
            href={linkComoChegar(item, localizacaoUsuario)}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Como chegar em ${item.nome}`}
            onClick={() =>
              registrarEvento('clique_como_chegar', {
                negocio_id: String(item.id),
                negocio_nome: item.nome,
                origem: 'card',
              })
            }
          >
            <Navigation size={15} aria-hidden="true" /> Rota
          </a>
          <button
            type="button"
            className="card-acao"
            onClick={() => aoAbrir(item)}
            aria-label={`Ver perfil de ${item.nome}`}
          >
            Ver perfil <ArrowUpRight size={15} aria-hidden="true" />
          </button>
        </div>
      </div>
    </article>
  )
}


function SecaoAgendaCultural() {
  const eventos = eventosDaAgenda()
  const linkDivulgar = montarLinkWhatsApp(
    WHATSAPP_PERTO_DAQUI,
    [
      'Olá! Quero divulgar meu evento na Agenda cultural do PertoDaqui.',
      '',
      'Nome do evento: ',
      'Data: ',
      'Local: ',
      'Descrição: ',
    ].join('\n'),
  )
  return (
    <section className="agenda-cultural" id="agenda">
      <div className="agenda-cabecalho">
        <div>
          <span className="sobretitulo">AGENDA CULTURAL DE RUSSAS</span>
          <h2>O que acontece na cidade</h2>
          <p>
            Festa, feira, show, corrida e celebração: os próximos eventos
            de Russas num lugar só.
          </p>
        </div>
        <a
          className="agenda-divulgar"
          href={linkDivulgar}
          rel="noopener noreferrer"
        >
          <CalendarDays size={17} /> Divulgar meu evento
        </a>
      </div>
      <div className="agenda-lista">
        {eventos.map((evento) => (
          <article className="agenda-card" key={evento.id}>
            <div className="agenda-data" aria-hidden="true">
              <strong>{evento.inicio.getDate()}</strong>
              <span>{MESES_AGENDA[evento.inicio.getMonth()]}</span>
            </div>
            <div className="agenda-info">
              <h3>{evento.titulo}</h3>
              <p className="agenda-quando">
                <Clock size={14} /> {evento.periodoTexto}
                {evento.hora ? ` • ${evento.hora}` : ''}
              </p>
              <p className="agenda-onde">
                <MapPin size={14} /> {evento.local}
              </p>
              <p className="agenda-descricao">{evento.descricao}</p>
              {evento.preco && <p className="agenda-preco">{evento.preco}</p>}
              {evento.fonte && (
                <p className="agenda-fonte">Fonte: {evento.fonte}</p>
              )}
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}

function App() {
  // Ajustes locais antigos continuam preservados no navegador (não
  // apagamos dado de quem já usava), mas a edição pública foi
  // removida: correção/exclusão agora é pelo WhatsApp do Cleber.
  // Na primeira visita a esta versão, migra da chave antiga
  // preservando cadastros manuais reais e descartando os exemplos.
  const [registrosLocais] = useState(() => {
    try {
      const ajustes = localStorage.getItem('pertodaqui-ajustes-locais-v2')
      if (ajustes) {
        const lista = JSON.parse(ajustes)
        return Array.isArray(lista)
          ? lista.filter(Boolean).map(ajustarEstabelecimentoSalvo)
          : []
      }
      const antigos = localStorage.getItem('pertodaqui-estabelecimentos')
      if (!antigos) return []
      const listaAntiga = JSON.parse(antigos)
      if (!Array.isArray(listaAntiga)) return []
      return listaAntiga
        .filter(
          (item) =>
            item &&
            !nomesExemplosFicticios.has(item.nome) &&
            !(item.id >= 1 && item.id <= 3 && !item.osmId),
        )
        .map(ajustarEstabelecimentoSalvo)
    } catch {
      return []
    }
  })
  const listaEstabelecimentos = useMemo(() => {
    const locaisPorId = new Map(
      registrosLocais.map((item) => [String(item.id), item]),
    )
    const baseComEdicoes = estabelecimentosBase.map(
      (item) => locaisPorId.get(String(item.id)) ?? item,
    )
    const somenteLocais = registrosLocais.filter(
      (item) => !idsBase.has(String(item.id)),
    )
    return [...somenteLocais, ...baseComEdicoes]
  }, [registrosLocais])
  const [busca, setBusca] = useState('')
  // Qual campo de busca está mostrando sugestões ao vivo
  // ('principal' | 'fixa' | null).
  const [sugestoesBusca, setSugestoesBusca] = useState(null)
  const [categoriaSelecionada, setCategoriaSelecionada] = useState('Todos')
  const [subcategoriaSelecionada, setSubcategoriaSelecionada] = useState('')
  const [bairroSelecionado, setBairroSelecionado] = useState('')
  const [somenteFavoritos, setSomenteFavoritos] = useState(false)
  const [somenteAbertosAgora, setSomenteAbertosAgora] = useState(false)
  // Relógio da página para o filtro "aberto agora" acompanhar a hora
  // sem precisar recarregar (atualiza a cada minuto).
  const [agora, setAgora] = useState(() => new Date())
  const [paginaConfianca, setPaginaConfianca] = useState(null)
  const [filtrosAbertos, setFiltrosAbertos] = useState(true)
  const [ordenacao, setOrdenacao] = useState('recomendados')
  const [menuAberto, setMenuAberto] = useState(false)
  const [favoritos, setFavoritos] = useState(() => {
    try {
      const salvos = JSON.parse(localStorage.getItem('pertodaqui-favoritos'))
      return Array.isArray(salvos) ? salvos : []
    } catch {
      return []
    }
  })
  // Link direto de perfil: quem chega com ?negocio=<id> (ex.: o link
  // que o comerciante compartilha) já abre com o perfil aberto.
  // Id que não existe simplesmente não abre nada (a limpeza da URL
  // fica no efeito logo abaixo).
  const [estabelecimentoSelecionado, setEstabelecimentoSelecionado] =
    useState(() => {
      try {
        const idNegocio = new URLSearchParams(window.location.search).get(
          'negocio',
        )
        if (!idNegocio) return null
        return (
          estabelecimentosBase.find((item) => String(item.id) === idNegocio) ??
          null
        )
      } catch {
        return null
      }
    })
  const [solicitacaoAberta, setSolicitacaoAberta] = useState(false)
  const [avisoSolicitacao, setAvisoSolicitacao] = useState('')
  const [categoriaSolicitacao, setCategoriaSolicitacao] = useState('')
  const [avisoCompartilhar, setAvisoCompartilhar] = useState('')
  const [imagensCarregadas, setImagensCarregadas] = useState({})
  const [indiceImagemAmpliada, setIndiceImagemAmpliada] = useState(null)
  const imagensPerfilSelecionado = estabelecimentoSelecionado
    ? imagensDoPerfil({
        principal:
          (estabelecimentoSelecionado.imagemId &&
            imagensCarregadas[estabelecimentoSelecionado.imagemId]) ||
          estabelecimentoSelecionado.imagem ||
          (estabelecimentoSelecionado.galeria ?? []).find(Boolean) ||
          (estabelecimentoSelecionado.galeriaIds ?? [])
            .map((id) => imagensCarregadas[id])
            .find(Boolean),
        galeria: estabelecimentoSelecionado.galeria,
        galeriaIds: estabelecimentoSelecionado.galeriaIds,
        imagensCarregadas,
      })
    : []
  const [indiceVitrine, setIndiceVitrine] = useState(0)
  const [abaCategoria, setAbaCategoria] = useState('Alimentação')
  const [indiceAnuncio, setIndiceAnuncio] = useState(0)
  const [vitrinePausada, setVitrinePausada] = useState(false)
  const [anuncioPausado, setAnuncioPausado] = useState(false)
  const retomarVitrineRef = useRef(null)
  const retomarAnuncioRef = useRef(null)
  // Localização da pessoa ("Perto de mim"): fica só na memória da página,
  // nunca é salva no navegador.
  const [localizacaoUsuario, setLocalizacaoUsuario] = useState(null)
  const [statusLocalizacao, setStatusLocalizacao] = useState({
    tipo: 'inativo', // inativo | buscando | ativo | erro
    mensagem: '',
  })
  const [raioKm, setRaioKm] = useState('')
  const [loteResultados, setLoteResultados] = useState({ chave: '', limite: 24 })
  // Medição: uma visita por abertura da página (sem dado pessoal).
  useEffect(() => {
    registrarVisita()
  }, [])

  useEffect(() => {
    const intervalo = setInterval(() => setAgora(new Date()), 60000)
    return () => clearInterval(intervalo)
  }, [])

  // Chegada por link direto: registra a abertura do perfil e limpa
  // da URL um id que não existe, sem quebrar nada.
  const linkDiretoRegistrado = useRef(false)
  useEffect(() => {
    if (linkDiretoRegistrado.current) return
    linkDiretoRegistrado.current = true
    const idNegocio = new URLSearchParams(window.location.search).get('negocio')
    if (!idNegocio) return
    if (estabelecimentoSelecionado) {
      registrarEvento('perfil_aberto', {
        negocio_id: String(estabelecimentoSelecionado.id),
        negocio_nome: estabelecimentoSelecionado.nome,
        categoria: estabelecimentoSelecionado.categoria,
        origem: 'link_direto',
      })
    } else {
      const url = new URL(window.location.href)
      url.searchParams.delete('negocio')
      window.history.replaceState(null, '', url)
    }
    // Só na abertura da página, com o perfil vindo do link.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])


  useEffect(() => {
    try {
      localStorage.setItem(
        'pertodaqui-ajustes-locais-v2',
        JSON.stringify(registrosLocais),
      )
    } catch {
      // Sem espaço/permissão no navegador: o site continua com a
      // base importada normalmente.
    }
  }, [registrosLocais])

  useEffect(() => {
    localStorage.setItem('pertodaqui-favoritos', JSON.stringify(favoritos))
  }, [favoritos])

  // Fecha os modais com Escape; na imagem ampliada, Escape fecha
  // só a ampliação e as setas navegam entre as imagens do perfil.
  useEffect(() => {
    if (!solicitacaoAberta && !estabelecimentoSelecionado && !paginaConfianca) return
    function aoTeclar(event) {
      if (indiceImagemAmpliada !== null) {
        if (event.key === 'Escape') {
          setIndiceImagemAmpliada(null)
        } else if (event.key === 'ArrowRight' && imagensPerfilSelecionado.length > 1) {
          setIndiceImagemAmpliada(
            (atual) => (atual + 1) % imagensPerfilSelecionado.length,
          )
        } else if (event.key === 'ArrowLeft' && imagensPerfilSelecionado.length > 1) {
          setIndiceImagemAmpliada(
            (atual) =>
              (atual - 1 + imagensPerfilSelecionado.length) %
              imagensPerfilSelecionado.length,
          )
        }
        return
      }
      if (event.key !== 'Escape') return
      if (paginaConfianca) {
        setPaginaConfianca(null)
      } else if (solicitacaoAberta) {
        setSolicitacaoAberta(false)
      } else {
        fecharPerfil()
      }
    }
    document.addEventListener('keydown', aoTeclar)
    return () => document.removeEventListener('keydown', aoTeclar)
  }, [
    solicitacaoAberta,
    estabelecimentoSelecionado,
    paginaConfianca,
    indiceImagemAmpliada,
    imagensPerfilSelecionado.length,
  ])

  useEffect(() => {
    let cancelado = false
    const urlsCriadas = []

    async function carregarImagens() {
      const imagens = {}

      for (const item of listaEstabelecimentos) {
        if (item.imagemId) {
          const url = await buscarImagem(item.imagemId)
          if (url) {
            imagens[item.imagemId] = url
            urlsCriadas.push(url)
          }
        }

        for (const id of item.galeriaIds ?? []) {
          const url = await buscarImagem(id)
          if (url) {
            imagens[id] = url
            urlsCriadas.push(url)
          }
        }
      }

      if (!cancelado) {
        setImagensCarregadas(imagens)
      }
    }

    carregarImagens().catch((erro) => {
      console.error('Erro ao carregar imagens:', erro)
    })

    return () => {
      cancelado = true
      urlsCriadas.forEach((url) => URL.revokeObjectURL(url))
    }
  }, [listaEstabelecimentos])

  // Quantos têm horário de funcionamento cadastrado e interpretável:
  // é a base honesta do filtro "Aberto agora" (sem horário, não
  // aparece com o filtro ativo; nenhum horário é inventado).
  const totalComHorario = useMemo(
    () =>
      listaEstabelecimentos.filter(
        (item) => abertoAgora(item.horario, agora) !== null,
      ).length,
    [listaEstabelecimentos, agora],
  )

  const bairros = useMemo(() => {
    const nomes = listaEstabelecimentos
      .map((item) => item.bairro?.trim())
      .filter(Boolean)
    return [...new Set(nomes)].sort((a, b) => a.localeCompare(b, 'pt-BR'))
  }, [listaEstabelecimentos])

  const resultados = useMemo(() => {
    const raio = raioKm === '' ? null : Number(raioKm)
    const filtrados = listaEstabelecimentos
      .map((item) => ({
        ...item,
        // true = aberto pelo horário informado; false = fechado;
        // null = sem horário interpretável (nunca vira "fechado").
        statusAberto: abertoAgora(item.horario, agora),
        // Distância até a pessoa, quando a localização está ativa e o
        // comércio tem coordenadas. Senão fica null.
        distancia: localizacaoUsuario
          ? distanciaKm(localizacaoUsuario, item)
          : null,
      }))
      .filter((item) => {
      // Busca inteligente: sinônimos locais e tolerância a erro de
      // digitação ficam em src/busca.js (testável isoladamente).
      const correspondeTermo = correspondeBusca(item, busca)
      const correspondeAbertoAgora = passaFiltroAbertoAgora(
        item,
        somenteAbertosAgora,
        agora,
      )
      const correspondeCategoria =
        categoriaSelecionada === 'Todos' ||
        item.categoria === categoriaSelecionada
      const correspondeSubcategoria =
        !subcategoriaSelecionada ||
        item.subcategoria === subcategoriaSelecionada
      const correspondeBairro =
        !bairroSelecionado || item.bairro === bairroSelecionado
      const correspondeFavorito =
        !somenteFavoritos || favoritos.includes(item.id)

        // Com um raio escolhido, só entra quem tem coordenadas e está
        // dentro dele. Sem raio, quem não tem localização cadastrada
        // continua aparecendo (no fim da lista, na ordenação "Mais perto").
        const correspondeRaio =
          !localizacaoUsuario ||
          raio === null ||
          (item.distancia !== null && item.distancia <= raio)

        return (
          correspondeTermo &&
          correspondeAbertoAgora &&
          correspondeCategoria &&
          correspondeSubcategoria &&
          correspondeBairro &&
          correspondeFavorito &&
          correspondeRaio
        )
      })

    if (ordenacao === 'perto' && localizacaoUsuario) {
      return [...filtrados].sort((a, b) => {
        if (a.distancia === null && b.distancia === null) {
          return a.nome.localeCompare(b.nome, 'pt-BR')
        }
        if (a.distancia === null) return 1
        if (b.distancia === null) return -1
        return a.distancia - b.distancia
      })
    }
    if (ordenacao === 'nome') {
      return [...filtrados].sort((a, b) =>
        a.nome.localeCompare(b.nome, 'pt-BR'),
      )
    }
    if (ordenacao === 'nota') {
      const notaNumerica = (item) => parseFloat(item.nota) || 0
      return [...filtrados].sort((a, b) => notaNumerica(b) - notaNumerica(a))
    }
    // Recomendados: perfis mais completos primeiro (foto, WhatsApp,
    // endereço e horário), sem inventar avaliação para ninguém.
    const completude = (item) =>
      (item.imagem || item.imagemId ? 4 : 0) +
      (item.telefone ? 3 : 0) +
      (item.endereco ? 2 : 0) +
      (item.horario ? 1 : 0)
    return [...filtrados].sort(
      (a, b) =>
        completude(b) - completude(a) ||
        a.nome.localeCompare(b.nome, 'pt-BR'),
    )
  }, [
    listaEstabelecimentos,
    busca,
    categoriaSelecionada,
    subcategoriaSelecionada,
    bairroSelecionado,
    somenteFavoritos,
    favoritos,
    ordenacao,
    localizacaoUsuario,
    raioKm,
    somenteAbertosAgora,
    agora,
  ])

  // Com 341 comércios, mostra um lote por vez. A chave junta busca,
  // filtros, ordenação e localização: mudou qualquer um, o lote
  // volta sozinho para os primeiros 24.
  const chaveFiltros = JSON.stringify([
    busca,
    categoriaSelecionada,
    subcategoriaSelecionada,
    bairroSelecionado,
    somenteFavoritos,
    somenteAbertosAgora,
    ordenacao,
    localizacaoUsuario,
    raioKm,
  ])
  const limiteResultados =
    loteResultados.chave === chaveFiltros ? loteResultados.limite : 24
  const resultadosVisiveis = resultados.slice(0, limiteResultados)

  // Sugestões ao vivo: enquanto digita, os estabelecimentos que
  // correspondem à pesquisa já aparecem embaixo do campo.
  const sugestoes = busca.trim().length >= 2 ? resultados.slice(0, 6) : []

  function aoDigitarBusca(event, campo) {
    setBusca(event.target.value)
    setSugestoesBusca(event.target.value.trim().length >= 2 ? campo : null)
  }

  // Tecla Buscar/Enter do teclado: confirma a busca (já filtrada ao
  // digitar), fecha o teclado tirando o foco do campo e rola até os
  // resultados, dando visibilidade total ao que foi encontrado.
  function confirmarBusca(event) {
    event.preventDefault()
    setSugestoesBusca(null)
    document.activeElement?.blur()
    requestAnimationFrame(() => {
      document.getElementById('explorar')?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      })
    })
  }

  function escolherSugestao(item) {
    setSugestoesBusca(null)
    document.activeElement?.blur()
    abrirPerfil(item, 'sugestao_busca')
  }

  function listaSugestoes(campo) {
    if (sugestoesBusca !== campo || sugestoes.length === 0) return null
    return (
      <ul className="busca-sugestoes" role="listbox" aria-label="Estabelecimentos encontrados">
        {sugestoes.map((item) => (
          <li key={item.id}>
            <button
              type="button"
              role="option"
              aria-selected="false"
              onPointerDown={(event) => {
                event.preventDefault()
                escolherSugestao(item)
              }}
            >
              <Search size={15} aria-hidden="true" />
              <span className="busca-sugestao-nome">{item.nome}</span>
              <span className="busca-sugestao-meta">
                {item.subcategoria || item.categoria}
                {item.bairro ? ` · ${item.bairro}` : ''}
              </span>
            </button>
          </li>
        ))}
      </ul>
    )
  }

  // Medição da busca: espera a pessoa parar de digitar para registrar
  // o termo e quantos resultados apareceram. Termo curto demais não
  // entra, para não poluir com busca pela metade.
  useEffect(() => {
    const termo = busca.trim()
    if (termo.length < 3) return
    const espera = setTimeout(() => {
      registrarEvento('busca', { termo, resultados: resultados.length })
    }, 900)
    return () => clearTimeout(espera)
  }, [busca, resultados.length])
  const favoritosValidos = favoritos.filter((id) =>
    listaEstabelecimentos.some((item) => item.id === id),
  )

  // Logo e "Início": volta de imediato para o topo (onde ficam as
  // vitrines de publicidade), sem animação suave e sem recarregar.
  function voltarAoTopo(event) {
    event.preventDefault()
    setMenuAberto(false)
    window.history.replaceState(null, '', '#inicio')
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
  }

  function abrirPerfil(item, origem) {
    setIndiceImagemAmpliada(null)
    setEstabelecimentoSelecionado(item)
    setAvisoCompartilhar('')
    const url = new URL(window.location.href)
    url.searchParams.set('negocio', String(item.id))
    window.history.replaceState(null, '', url)
    registrarEvento('perfil_aberto', {
      negocio_id: String(item.id),
      negocio_nome: item.nome,
      categoria: item.categoria,
      origem,
    })
  }

  function fecharPerfil() {
    setIndiceImagemAmpliada(null)
    setEstabelecimentoSelecionado(null)
    setAvisoCompartilhar('')
    const url = new URL(window.location.href)
    if (url.searchParams.has('negocio')) {
      url.searchParams.delete('negocio')
      window.history.replaceState(null, '', url)
    }
  }

  function linkDoPerfil(item) {
    return montarLinkPerfil(item, window.location.href)
  }

  // Compartilhar o perfil: usa a folha de compartilhamento do
  // aparelho quando existe (WhatsApp, Instagram etc.); sem ela,
  // copia o link.
  async function compartilharPerfil(item) {
    const link = linkDoPerfil(item)
    const texto = `Olha o ${item.nome} no PertoDaqui, o guia de comércios de Russas:`
    try {
      if (navigator.share) {
        await navigator.share({ title: `${item.nome} no PertoDaqui`, text: texto, url: link })
        registrarEvento('perfil_compartilhado', {
          negocio_id: String(item.id),
          negocio_nome: item.nome,
          metodo: 'aparelho',
        })
        return
      }
      throw new Error('sem compartilhamento do aparelho')
    } catch (erro) {
      // Pessoa cancelou a folha de compartilhamento: nao insiste.
      if (erro?.name === 'AbortError') return
      try {
        await navigator.clipboard.writeText(link)
        setAvisoCompartilhar('Link do perfil copiado!')
        registrarEvento('perfil_compartilhado', {
          negocio_id: String(item.id),
          negocio_nome: item.nome,
          metodo: 'copiar_link',
        })
      } catch {
        setAvisoCompartilhar(`Copie o link do perfil: ${link}`)
      }
    }
  }

  function limparFiltros() {
    setBusca('')
    setCategoriaSelecionada('Todos')
    setSubcategoriaSelecionada('')
    setBairroSelecionado('')
    setSomenteFavoritos(false)
    setSomenteAbertosAgora(false)
    setRaioKm('')
    setOrdenacao('recomendados')
  }

  // "Perto de mim": só pede a localização quando a pessoa clica no botão.
  async function ativarPertoDeMim(irParaResultados = false) {
    setStatusLocalizacao({
      tipo: 'buscando',
      mensagem: 'Buscando sua localização…',
    })
    try {
      const localizacao = await obterLocalizacaoAtual()
      setLocalizacaoUsuario(localizacao)
      setStatusLocalizacao({
        tipo: 'ativo',
        mensagem:
          'Localização ativada. Mostrando primeiro os comércios mais perto de você.',
      })
      setOrdenacao('perto')
      if (irParaResultados) {
        document
          .getElementById('explorar')
          ?.scrollIntoView({ behavior: 'smooth' })
      }
    } catch (erro) {
      setLocalizacaoUsuario(null)
      setStatusLocalizacao({ tipo: 'erro', mensagem: erro.message })
    }
  }

  function desativarPertoDeMim() {
    setLocalizacaoUsuario(null)
    setStatusLocalizacao({ tipo: 'inativo', mensagem: '' })
    setRaioKm('')
    setOrdenacao((atual) => (atual === 'perto' ? 'recomendados' : atual))
  }

  function abrirSolicitacao() {
    registrarEvento('clique_divulgar')
    setMenuAberto(false)
    setAvisoSolicitacao('')
    setSolicitacaoAberta(true)
  }

  function fecharSolicitacao() {
    setSolicitacaoAberta(false)
    setAvisoSolicitacao('')
    setCategoriaSolicitacao('')
  }

  function enviarSolicitacao(event) {
    event.preventDefault()
    const dados = new FormData(event.currentTarget)
    const campos = Object.fromEntries(
      ['nome', 'categoria', 'bairro', 'ruaNumero', 'whatsapp'].map(
        (nome) => [nome, String(dados.get(nome) ?? '').trim()],
      ),
    )
    const obrigatorios = [
      ['nome', 'o nome do negócio'],
      ['categoria', 'a categoria'],
      ['bairro', 'o bairro'],
      ['ruaNumero', 'a rua com o número'],
      ['whatsapp', 'o WhatsApp do negócio'],
    ]
    const faltando = obrigatorios.find(([nome]) => !campos[nome])
    if (faltando) {
      setAvisoSolicitacao(
        `Falta preencher ${faltando[1]}. Complete esse campo para enviar, por favor.`,
      )
      return
    }
    setAvisoSolicitacao('')
    window.location.href = montarLinkSolicitacao(
      campos,
      WHATSAPP_PERTO_DAQUI,
    )
    fecharSolicitacao()
  }

  const estabelecimentosVitrine = useMemo(() => {
    // Vitrine só com foto real: Mi Glow Nails (arte própria) e
    // estabelecimentos novos das varreduras com foto de perfil
    // real e WhatsApp cadastrado. Nada de imagem ilustrativa.
    const fotoReal = (item) =>
      (item.imagemId && imagensCarregadas[item.imagemId]) ||
      item.imagem ||
      (item.galeria ?? []).find(Boolean)
    const miGlow = listaEstabelecimentos
      .filter((item) => String(item.id) === miGlowNails.id)
      .map((item) => ({ ...item, imagemSrc: fotoReal(item) || imagemDestaqueMiGlow }))
    const novosComFoto = listaEstabelecimentos
      .filter((item) => item.novo && item.telefone && fotoReal(item))
      .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
      .filter((_, indice) => indice % 37 === 0)
      .slice(0, 5)
      .map((item) => ({ ...item, imagemSrc: fotoReal(item) }))
    return [...miGlow, ...novosComFoto]
  }, [listaEstabelecimentos, imagensCarregadas])

  // Intercala estabelecimento existente e "Anuncie aqui" nas duas
  // vitrines: estabelecimento, anúncio, estabelecimento, anúncio...
  const slidesVitrine = useMemo(
    () => intercalarComAnuncieAqui(estabelecimentosVitrine),
    [estabelecimentosVitrine],
  )
  const slidesAnuncio = slidesVitrine
  const slideVitrineAtual =
    slidesVitrine.length > 0
      ? slidesVitrine[indiceVitrine % slidesVitrine.length]
      : null
  const slideAnuncioAtual =
    slidesAnuncio.length > 0
      ? slidesAnuncio[indiceAnuncio % slidesAnuncio.length]
      : null
  const estabelecimentoVitrine =
    slideVitrineAtual?.tipo === 'estabelecimento' ? slideVitrineAtual.item : null
  const linkAnunciar = montarLinkWhatsApp(
    WHATSAPP_PERTO_DAQUI,
    'Olá! Quero anunciar meu estabelecimento no PertoDaqui e ter mais visibilidade. Pode me passar as informações?',
  )

  // Pausa temporária das vitrines: toque/foco pausam, mas a
  // rotação retoma sozinha após alguns segundos. Antes, o
  // onTouchStart pausava sem nunca retomar no celular e a
  // vitrine parava de rodar para sempre após o primeiro toque.
  function pausarTemporariamente(setPausada, timerRef) {
    setPausada(true)
    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => setPausada(false), 10000)
  }
  function retomarAgora(setPausada, timerRef) {
    if (timerRef.current) clearTimeout(timerRef.current)
    setPausada(false)
  }

  // Alternância automática confortável (6s), pausada em hover,
  // foco ou toque e desligada para quem prefere menos movimento.
  useEffect(() => {
    if (slidesVitrine.length < 2 || vitrinePausada) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const intervalo = setInterval(() => {
      setIndiceVitrine((atual) => (atual + 1) % slidesVitrine.length)
    }, 6000)
    return () => clearInterval(intervalo)
  }, [slidesVitrine.length, vitrinePausada])

  useEffect(() => {
    if (slidesAnuncio.length < 2 || anuncioPausado) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const intervalo = setInterval(() => {
      setIndiceAnuncio((atual) => (atual + 1) % slidesAnuncio.length)
    }, 6000)
    return () => clearInterval(intervalo)
  }, [slidesAnuncio.length, anuncioPausado])
  function alternarFavorito(id) {
    setFavoritos((atuais) =>
      atuais.includes(id)
        ? atuais.filter((item) => item !== id)
        : [...atuais, id],
    )
  }


  // Blocos de destaque da home (sem inventar popularidade):
  // categorias com contagem real e, com localização ativa,
  // os mais perto de você.
  const contagemCategorias = useMemo(() => {
    const contagem = new Map()
    for (const item of listaEstabelecimentos) {
      contagem.set(item.categoria, (contagem.get(item.categoria) ?? 0) + 1)
    }
    return contagem
  }, [listaEstabelecimentos])

  const totalBairros = useMemo(
    () =>
      new Set(
        listaEstabelecimentos
          .map((item) => item.bairro?.trim())
          .filter(Boolean),
      ).size,
    [listaEstabelecimentos],
  )
  const totalComWhatsApp = useMemo(
    () => listaEstabelecimentos.filter((item) => item.telefone).length,
    [listaEstabelecimentos],
  )
  // Abas por categoria (modelo Directing): comércios da aba com
  // foto real primeiro, sem inventar popularidade.
  const itensAbaCategoria = useMemo(
    () =>
      listaEstabelecimentos
        .filter((item) => item.categoria === abaCategoria)
        .sort((a, b) => {
          const fotoA = a.imagem ? 0 : 1
          const fotoB = b.imagem ? 0 : 1
          return fotoA - fotoB || a.nome.localeCompare(b.nome, 'pt-BR')
        })
        .slice(0, 8),
    [listaEstabelecimentos, abaCategoria],
  )
  const pertoDestaque = useMemo(() => {
    if (!localizacaoUsuario) return []
    return listaEstabelecimentos
      .map((item) => ({ item, distancia: distanciaKm(localizacaoUsuario, item) }))
      .filter(({ distancia }) => distancia !== null)
      .sort((a, b) => a.distancia - b.distancia)
      .slice(0, 8)
      .map(({ item }) => item)
  }, [listaEstabelecimentos, localizacaoUsuario])
  const semFiltroAtivo =
    !busca.trim() &&
    categoriaSelecionada === 'Todos' &&
    !subcategoriaSelecionada &&
    !bairroSelecionado &&
    !somenteFavoritos &&
    !somenteAbertosAgora

  function escolherCategoria(nome) {
    setCategoriaSelecionada(nome)
    setSubcategoriaSelecionada('')
    document.getElementById('explorar')?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <div className="site">
      {/* Área fixa no topo: barra do cabeçalho + banner de anúncios,
          os dois visíveis durante a rolagem. */}
      <div className="cabecalho-fixo">
      <header className="topbar">
        <a className="marca" href="#inicio" onClick={voltarAoTopo} aria-label="PertoDaqui — voltar ao início">
          <span className="marca-simbolo"><MapPin size={23} /></span>
          <span>Perto<span className="marca-destaque">Daqui</span></span>
        </a>

        <nav
          id="navegacao-principal"
          className={`navegacao ${menuAberto ? 'navegacao-aberta' : ''}`}
        >
          <a className="nav-ativo" href="#inicio" onClick={voltarAoTopo}>Início</a>
          <a href="#explorar" onClick={() => setMenuAberto(false)}>Comércios</a>
          <a href="#agenda" onClick={() => setMenuAberto(false)}>Agenda</a>
          <a href="#sobre" onClick={() => setMenuAberto(false)}>Sobre nós</a>
          <button type="button" className="nav-divulgar" onClick={abrirSolicitacao}>
            <Store size={16} /> Divulgar meu negócio
          </button>
        </nav>

        <div className="acoes-topo">
          <button className="botao-anunciar" onClick={abrirSolicitacao}>
            <Store size={17} />
            Divulgar meu negócio
          </button>
          <button
            type="button"
            className="botao-menu"
            aria-label={menuAberto ? 'Fechar menu' : 'Abrir menu'}
            aria-expanded={menuAberto}
            aria-controls="navegacao-principal"
            onClick={() => setMenuAberto((aberto) => !aberto)}
          >
            {menuAberto ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </header>

      <section
        className="anuncios-destaque"
        aria-label="Vitrine de anúncios"
        onMouseEnter={() => setAnuncioPausado(true)}
        onMouseLeave={() => retomarAgora(setAnuncioPausado, retomarAnuncioRef)}
        onFocus={() => pausarTemporariamente(setAnuncioPausado, retomarAnuncioRef)}
        onBlur={() => retomarAgora(setAnuncioPausado, retomarAnuncioRef)}
        onTouchStart={() => pausarTemporariamente(setAnuncioPausado, retomarAnuncioRef)}
        onTouchEnd={() => pausarTemporariamente(setAnuncioPausado, retomarAnuncioRef)}
      >
        <div className="anuncios-container">
          {slideAnuncioAtual?.tipo === 'anuncie-aqui' ? (
            <a
              className="anuncio-slide anuncio-anuncie"
              href={linkAnunciar}
              rel="noopener noreferrer"
              aria-label="Anuncie aqui seu estabelecimento e tenha mais visibilidade. Falar no WhatsApp"
            >
              <span className="anuncio-anuncie-texto">
                <strong>Anuncie aqui seu estabelecimento</strong>
                <span>e tenha mais visibilidade no PertoDaqui</span>
              </span>
              <span className="anuncio-anuncie-cta">
                <MessageCircle size={17} /> Falar no WhatsApp
              </span>
            </a>
          ) : slideAnuncioAtual?.item ? (
            <button
              type="button"
              className="anuncio-slide anuncio-estabelecimento"
              onClick={() => abrirPerfil(slideAnuncioAtual.item, 'vitrine-banner')}
              aria-label={`Ver perfil de ${slideAnuncioAtual.item.nome}`}
            >
              <img
                src={
                  String(slideAnuncioAtual.item.id) === miGlowNails.id
                    ? `${import.meta.env.BASE_URL}images/mi-glow-nails-banner.svg`
                    : slideAnuncioAtual.item.imagemSrc
                }
                alt={slideAnuncioAtual.item.nome}
                decoding="async"
              />
              <span className="anuncio-estabelecimento-texto">
                <strong>{slideAnuncioAtual.item.nome}</strong>
                <span>
                  {slideAnuncioAtual.item.subcategoria || slideAnuncioAtual.item.categoria}
                  {' · '}Russas, CE
                </span>
              </span>
              <span className="anuncio-ver-perfil">Ver perfil</span>
            </button>
          ) : null}
        </div>

        <div className="anuncio-controles">
          <button
            type="button"
            className="anuncio-seta"
            aria-label="Anúncio anterior"
            onClick={() => setIndiceAnuncio((atual) => (atual - 1 + slidesAnuncio.length) % slidesAnuncio.length)}
          >
            ‹
          </button>
          {slidesAnuncio.map((slide, indice) => (
            <button
              key={`${slide.id}-${indice}`}
              type="button"
              className={`anuncio-indicador ${indice === indiceAnuncio % slidesAnuncio.length ? 'ativo' : ''}`}
              aria-label={slide.tipo === 'anuncie-aqui' ? 'Mostrar anúncio Anuncie aqui' : `Mostrar ${slide.item.nome}`}
              aria-current={indice === indiceAnuncio % slidesAnuncio.length ? 'true' : undefined}
              onClick={() => setIndiceAnuncio(indice)}
            />
          ))}
          <button
            type="button"
            className="anuncio-seta"
            aria-label="Próximo anúncio"
            onClick={() => setIndiceAnuncio((atual) => (atual + 1) % slidesAnuncio.length)}
          >
            ›
          </button>
        </div>
      </section>
      </div>

      <main id="inicio">
        <section
          className="hero hero-noite"
          style={{
            backgroundImage: `linear-gradient(100deg, rgba(7, 38, 30, .92) 30%, rgba(7, 38, 30, .55) 65%, rgba(7, 38, 30, .48)), url(${import.meta.env.BASE_URL}images/russas-noite.svg)`,
          }}
        >
          <div className="hero-conteudo">
            <div className="etiqueta-hero">
              <Sparkles size={15} />
              <span>Descubra o melhor de Russas, Ceará</span>
            </div>

            <h1>
              Sua cidade tem
              <br />
              muito mais <span>perto daqui.</span>
            </h1>

            <p className="hero-descricao">
              Comércios, serviços e a agenda da cidade num lugar só.
              Ache perto, fale no WhatsApp e valorize quem é daqui.
            </p>

            <form className="busca-principal" onSubmit={confirmarBusca} role="search">
              <Search size={21} />
              <input
                type="search"
                enterKeyHint="search"
                autoComplete="off"
                placeholder="O que você está procurando?"
                aria-label="Buscar comércio, serviço ou bairro"
                aria-expanded={sugestoesBusca === 'principal' && sugestoes.length > 0}
                value={busca}
                onChange={(event) => aoDigitarBusca(event, 'principal')}
                onFocus={() => busca.trim().length >= 2 && setSugestoesBusca('principal')}
                onBlur={() => setTimeout(() => setSugestoesBusca(null), 150)}
              />
              <button type="submit">
                Buscar <ArrowRight size={17} />
              </button>
              {listaSugestoes('principal')}
            </form>

            <div className="localizacao">
              <MapPin size={16} />
              <span>Você está explorando:</span>
              <span className="cidade-selecionada">Russas, Ceará</span>
            </div>

            <ControlePertoDeMim
              status={statusLocalizacao}
              localizacaoAtiva={Boolean(localizacaoUsuario)}
              aoAtivar={() => ativarPertoDeMim(true)}
              aoDesativar={desativarPertoDeMim}
            />
          </div>

          <div
            className="hero-visual"
            onMouseEnter={() => setVitrinePausada(true)}
            onMouseLeave={() => retomarAgora(setVitrinePausada, retomarVitrineRef)}
            onFocus={() => pausarTemporariamente(setVitrinePausada, retomarVitrineRef)}
            onBlur={() => retomarAgora(setVitrinePausada, retomarVitrineRef)}
            onTouchStart={() => pausarTemporariamente(setVitrinePausada, retomarVitrineRef)}
            onTouchEnd={() => pausarTemporariamente(setVitrinePausada, retomarVitrineRef)}
          >
            {slideVitrineAtual?.tipo === 'anuncie-aqui' ? (
              <a
                className="hero-vitrine-anuncie"
                href={linkAnunciar}
                rel="noopener noreferrer"
                aria-label="Anuncie aqui seu estabelecimento e tenha mais visibilidade. Falar no WhatsApp"
              >
                <span className="hero-vitrine-anuncie-selo">
                  <Sparkles size={15} /> Vitrine PertoDaqui
                </span>
                <strong>Anuncie aqui seu estabelecimento</strong>
                <span>e tenha mais visibilidade para quem procura em Russas</span>
                <span className="hero-vitrine-anuncie-cta">
                  <MessageCircle size={18} /> Falar no WhatsApp
                </span>
              </a>
            ) : (
              <button
                type="button"
                className="hero-vitrine-imagem"
                onClick={() => estabelecimentoVitrine && abrirPerfil(estabelecimentoVitrine, 'vitrine')}
                aria-label={estabelecimentoVitrine ? `Ver perfil de ${estabelecimentoVitrine.nome}` : "Conheça os estabelecimentos da sua cidade"}
              >
                <img
                  src={estabelecimentoVitrine?.imagemSrc || imagemDestaqueMiGlow}
                  alt={estabelecimentoVitrine ? estabelecimentoVitrine.nome : "Ambiente de estabelecimento local"}
                  width="1600"
                  height="1200"
                  decoding="async"
                />
              </button>
            )}

            {estabelecimentoVitrine && String(estabelecimentoVitrine.id) !== miGlowNails.id && (
              <div className="cartao-flutuante">
                <span className="flutuante-icone"><MapPinned size={20} /></span>
                <div>
                  <strong>{estabelecimentoVitrine.nome}</strong>
                  <span>{estabelecimentoVitrine.subcategoria || estabelecimentoVitrine.categoria}</span>
                </div>
                <ArrowUpRight size={20} />
              </div>
            )}

            {estabelecimentoVitrine && (
              <div className="hero-selo">
                <Sparkles size={15} />{' '}
                {estabelecimentoVitrine.perfilConfirmado
                  ? 'Perfil confirmado pelo dono'
                  : estabelecimentoVitrine.novo
                    ? 'Novo no PertoDaqui'
                    : 'Negócio local de Russas'}
              </div>
            )}

            {slidesVitrine.length > 1 && (
              <>
                <button
                  type="button"
                  className="vitrine-seta vitrine-anterior"
                  onClick={() => setIndiceVitrine((atual) => (atual - 1 + slidesVitrine.length) % slidesVitrine.length)}
                  aria-label="Item anterior da vitrine"
                >
                  ‹
                </button>
                <button
                  type="button"
                  className="vitrine-seta vitrine-proximo"
                  onClick={() => setIndiceVitrine((atual) => (atual + 1) % slidesVitrine.length)}
                  aria-label="Próximo item da vitrine"
                >
                  ›
                </button>
                <div className="vitrine-indicadores">
                  {slidesVitrine.map((slide, indice) => (
                    <button
                      key={`${slide.id}-${indice}`}
                      type="button"
                      className={indice === indiceVitrine % slidesVitrine.length ? "vitrine-indicador ativo" : "vitrine-indicador"}
                      onClick={() => setIndiceVitrine(indice)}
                      aria-label={slide.tipo === 'anuncie-aqui' ? 'Mostrar anúncio Anuncie aqui' : `Mostrar ${slide.item.nome}`}
                    />
                  ))}
                </div>
              </>
            )}
          </div>
          <p className="hero-foto-credito">
            Russas à noite — Igreja Matriz iluminada. Foto: Prefeitura de
            Russas (@prefeituraderussasoficial)
          </p>
        </section>

        <section className="contadores-home" aria-label="Números do PertoDaqui">
          <div className="contador-item">
            <strong><ContadorAnimado valor={listaEstabelecimentos.length} /></strong>
            <span>estabelecimentos em Russas</span>
          </div>
          <div className="contador-item">
            <strong><ContadorAnimado valor={categorias.length - 1} /></strong>
            <span>categorias para explorar</span>
          </div>
          <div className="contador-item">
            <strong><ContadorAnimado valor={totalBairros} /></strong>
            <span>bairros com comércios</span>
          </div>
          <div className="contador-item">
            <strong><ContadorAnimado valor={totalComWhatsApp} /></strong>
            <span>com telefone ou WhatsApp</span>
          </div>
        </section>

        {semFiltroAtivo && (
          <section className="destaques-home" aria-label="Destaques do PertoDaqui">
            <div className="bloco-destaque">
              <div className="bloco-cabecalho">
                <div>
                  <span className="sobretitulo">CATEGORIAS</span>
                  <h2>Explore por categoria</h2>
                </div>
                <span className="bloco-total">
                  {listaEstabelecimentos.length.toLocaleString('pt-BR')} estabelecimentos em Russas
                </span>
              </div>
              <div className="categorias-destaque">
                {categorias
                  .filter(({ nome }) => nome !== 'Todos')
                  .map(({ nome, icone: Icon }, indiceCategoria) => (
                    <button
                      key={nome}
                      type="button"
                      className={`categoria-destaque categoria-cor-${indiceCategoria % 6}`}
                      onClick={() => escolherCategoria(nome)}
                    >
                      <Icon size={20} aria-hidden="true" />
                      <span>{nome}</span>
                      <strong>{contagemCategorias.get(nome) ?? 0}</strong>
                    </button>
                  ))}
              </div>
            </div>


            <div className="bloco-destaque">
              <div className="bloco-cabecalho">
                <div>
                  <span className="sobretitulo">EXPLORE POR ABA</span>
                  <h2>Comércios por categoria</h2>
                </div>
                <button
                  type="button"
                  className="ver-todos"
                  onClick={() => escolherCategoria(abaCategoria)}
                >
                  Ver todos de {abaCategoria} <ArrowRight size={17} />
                </button>
              </div>
              <div className="abas-categoria" role="tablist" aria-label="Categorias">
                {categorias
                  .filter(({ nome }) => nome !== 'Todos')
                  .map(({ nome, icone: Icon }) => (
                    <button
                      key={nome}
                      type="button"
                      role="tab"
                      aria-selected={abaCategoria === nome}
                      className={`aba-categoria ${abaCategoria === nome ? 'aba-ativa' : ''}`}
                      onClick={() => setAbaCategoria(nome)}
                    >
                      <Icon size={16} aria-hidden="true" /> {nome}
                      <strong>{contagemCategorias.get(nome) ?? 0}</strong>
                    </button>
                  ))}
              </div>
              <div className="trilho-cards" key={abaCategoria}>
                {itensAbaCategoria.map((item) => (
                  <CardEstabelecimento
                    key={item.id}
                    item={item}
                    imagensCarregadas={imagensCarregadas}
                    favorito={favoritos.includes(item.id)}
                    aoAlternarFavorito={alternarFavorito}
                    aoAbrir={(selecionado) => abrirPerfil(selecionado, 'aba_categoria')}
                    localizacaoUsuario={localizacaoUsuario}
                    agora={agora}
                  />
                ))}
              </div>
            </div>

            <div className="como-funciona">
              <div className="bloco-cabecalho">
                <div>
                  <span className="sobretitulo">COMO FUNCIONA</span>
                  <h2>Simples, do jeito da cidade</h2>
                </div>
              </div>
              <div className="como-funciona-passos">
                <article>
                  <span className="passo-icone"><Search size={22} /></span>
                  <strong>1. Busque</strong>
                  <p>Digite o nome, o serviço ou o bairro. A busca acha mesmo sem espaço e sem acento.</p>
                </article>
                <article>
                  <span className="passo-icone"><MapPinned size={22} /></span>
                  <strong>2. Ache perto</strong>
                  <p>Veja endereço, distância e quem está aberto agora, direto no card.</p>
                </article>
                <article>
                  <span className="passo-icone"><MessageCircle size={22} /></span>
                  <strong>3. Fale no WhatsApp</strong>
                  <p>Um toque e você conversa com o dono, sem intermediário e sem comissão.</p>
                </article>
              </div>
              <figure className="depoimento-home">
                <blockquote>
                  Duas clientes novas encontraram a Mi Glow Nails pelo
                  PertoDaqui, contaram para a dona, e ela contou para a gente.
                </blockquote>
                <figcaption>
                  <BadgeCheck size={16} /> Mi Glow Nails — perfil confirmado
                  pelo dono, em Russas
                </figcaption>
              </figure>
            </div>

            {localizacaoUsuario && pertoDestaque.length > 0 && (
              <div className="bloco-destaque">
                <div className="bloco-cabecalho">
                  <div>
                    <span className="sobretitulo">PERTO DE VOCÊ</span>
                    <h2>Os mais perto agora</h2>
                  </div>
                </div>
                <div className="trilho-cards">
                  {pertoDestaque.map((item) => (
                    <CardEstabelecimento
                      key={item.id}
                      item={item}
                      imagensCarregadas={imagensCarregadas}
                      favorito={favoritos.includes(item.id)}
                      aoAlternarFavorito={alternarFavorito}
                      aoAbrir={(selecionado) => abrirPerfil(selecionado, 'perto_de_voce')}
                      localizacaoUsuario={localizacaoUsuario}
                      agora={agora}
                    />
                  ))}
                </div>
              </div>
            )}

          </section>
        )}

        <section className="explorar" id="explorar">
          <form className="busca-fixa" role="search" onSubmit={confirmarBusca}>
            <Search size={18} aria-hidden="true" />
            <input
              type="search"
              enterKeyHint="search"
              autoComplete="off"
              placeholder="Buscar comércio, serviço ou bairro…"
              aria-label="Buscar comércio, serviço ou bairro"
              aria-expanded={sugestoesBusca === 'fixa' && sugestoes.length > 0}
              value={busca}
              onChange={(event) => aoDigitarBusca(event, 'fixa')}
              onFocus={() => busca.trim().length >= 2 && setSugestoesBusca('fixa')}
              onBlur={() => setTimeout(() => setSugestoesBusca(null), 150)}
            />
            {busca && (
              <button
                type="button"
                className="busca-limpar"
                aria-label="Limpar busca"
                onClick={() => { setBusca(''); setSugestoesBusca(null) }}
              >
                <X size={16} />
              </button>
            )}
            {listaSugestoes('fixa')}
          </form>
          <div className="secao-cabecalho">
            <div>
              <span className="sobretitulo">EXPLORE RUSSAS</span>
              <h2>O que você procura hoje?</h2>
              <p>Descubra estabelecimentos e serviços perto de você.</p>
            </div>
            <button type="button" className="ver-todos" onClick={limparFiltros}>
              Ver todos <ArrowRight size={17} />
            </button>
          </div>

          <div className="categorias">
            {categorias.map(({ nome, icone: Icon }) => (
              <button
                key={nome}
                className={`categoria ${categoriaSelecionada === nome ? 'categoria-ativa' : ''}`}
                onClick={() => {
                  setCategoriaSelecionada(nome)
                  setSubcategoriaSelecionada('')
                }}
              >
                <Icon size={18} />
                {nome}
              </button>
            ))}
            <button
              type="button"
              className={`filtro ${filtrosAbertos ? 'filtro-ativo' : ''}`}
              aria-expanded={filtrosAbertos}
              onClick={() => setFiltrosAbertos((aberto) => !aberto)}
            >
              <SlidersHorizontal size={17} /> Filtros
            </button>
          </div>

          {filtrosAbertos && (
            <div className="painel-filtros">
              <div className="filtro-subcategoria">
                <label htmlFor="filtro-bairro">Bairro</label>
                <select
                  id="filtro-bairro"
                  value={bairroSelecionado}
                  onChange={(event) => setBairroSelecionado(event.target.value)}
                >
                  <option value="">Todos os bairros</option>
                  {bairros.map((bairro) => (
                    <option key={bairro} value={bairro}>
                      {bairro}
                    </option>
                  ))}
                </select>
              </div>

              <div className="filtro-subcategoria">
                <label htmlFor="filtro-subcategoria">Tipo de negócio</label>
                <select
                  id="filtro-subcategoria"
                  value={subcategoriaSelecionada}
                  onChange={(event) => setSubcategoriaSelecionada(event.target.value)}
                  disabled={categoriaSelecionada === 'Todos'}
                >
                  <option value="">
                    {categoriaSelecionada === 'Todos'
                      ? 'Escolha uma categoria primeiro'
                      : 'Todos os tipos'}
                  </option>
                  {(subcategoriasPorCategoria[categoriaSelecionada] ?? []).map((subcategoria) => (
                    <option key={subcategoria} value={subcategoria}>
                      {subcategoria}
                    </option>
                  ))}
                </select>
              </div>

              <div className="filtro-perto-de-mim">
                <ControlePertoDeMim
                  status={statusLocalizacao}
                  localizacaoAtiva={Boolean(localizacaoUsuario)}
                  aoAtivar={() => ativarPertoDeMim(false)}
                  aoDesativar={desativarPertoDeMim}
                  anunciarStatus={false}
                />
                <div className="filtro-subcategoria">
                  <label htmlFor="filtro-raio">Distância de você</label>
                  <select
                    id="filtro-raio"
                    value={raioKm}
                    disabled={!localizacaoUsuario}
                    onChange={(event) => setRaioKm(event.target.value)}
                  >
                    {opcoesRaio.map((opcao) => (
                      <option key={opcao.valor || 'qualquer'} value={opcao.valor}>
                        {opcao.rotulo}
                      </option>
                    ))}
                  </select>
                  {!localizacaoUsuario && (
                    <span className="ajuda-filtro-raio">
                      Ative o “Perto de mim” para filtrar por distância.
                    </span>
                  )}
                  {localizacaoUsuario && raioKm !== '' && (
                    <span className="ajuda-filtro-raio">
                      Comércios sem localização cadastrada não entram neste
                      raio.
                    </span>
                  )}
                </div>
              </div>

              <button
                type="button"
                className={`filtro-favoritos ${somenteFavoritos ? 'filtro-favoritos-ativo' : ''}`}
                aria-pressed={somenteFavoritos}
                onClick={() => setSomenteFavoritos((atual) => !atual)}
              >
                <Heart size={16} fill={somenteFavoritos ? 'currentColor' : 'none'} />
                Só favoritos ({favoritosValidos.length})
              </button>

              <div className="filtro-aberto-agora">
                <button
                  type="button"
                  className={`filtro-favoritos ${somenteAbertosAgora ? 'filtro-favoritos-ativo' : ''}`}
                  aria-pressed={somenteAbertosAgora}
                  onClick={() =>
                    setSomenteAbertosAgora((atual) => !atual)
                  }
                >
                  <Clock size={16} /> Aberto agora
                </button>
                {somenteAbertosAgora && (
                  <span className="ajuda-filtro-raio">
                    Mostrando só quem tem horário de funcionamento
                    cadastrado e está aberto agora ({totalComHorario} de{' '}
                    {listaEstabelecimentos.length} têm horário cadastrado).
                    Quem não informou o horário não aparece com este filtro
                    ativo.
                  </span>
                )}
              </div>
            </div>
          )}

          <div className="resultados-cabecalho">
            <div>
              <h3>Descobertas para você</h3>
              <span>{resultados.length} estabelecimentos encontrados</span>
              {localizacaoUsuario && ordenacao === 'perto' && (
                <span className="nota-proximidade">
                  {raioKm === ''
                    ? 'Do mais perto para o mais longe. Comércios sem localização cadastrada aparecem no fim.'
                    : `Mostrando só comércios com localização cadastrada a até ${raioKm} km de você.`}
                </span>
              )}
            </div>
            <button
              type="button"
              className="ordenar"
              aria-label="Mudar a ordenação dos resultados"
              onClick={() =>
                setOrdenacao((atual) => {
                  if (atual === 'recomendados') return 'nome'
                  if (atual === 'nome') return 'nota'
                  if (atual === 'nota') {
                    return localizacaoUsuario ? 'perto' : 'recomendados'
                  }
                  return 'recomendados'
                })
              }
            >
              {rotulosOrdenacao[ordenacao]} <ChevronDown size={16} />
            </button>
          </div>

          <div className="grade-estabelecimentos">
            {resultadosVisiveis.map((item) => (
              <CardEstabelecimento
                key={item.id}
                item={item}
                imagensCarregadas={imagensCarregadas}
                favorito={favoritos.includes(item.id)}
                aoAlternarFavorito={alternarFavorito}
                aoAbrir={(selecionado) => abrirPerfil(selecionado, 'card')}
                localizacaoUsuario={localizacaoUsuario}
                agora={agora}
              />
            ))}
            {resultados.length === 0 && (
              <div className="sem-resultados">
                <p>
                  {somenteAbertosAgora
                    ? `Nenhum estabelecimento aberto agora com esses filtros. Só ${totalComHorario} de ${listaEstabelecimentos.length} têm horário de funcionamento cadastrado, e nenhum deles está aberto neste momento. Desative o “Aberto agora” para ver todos.`
                    : somenteFavoritos && favoritos.length === 0
                      ? 'Você ainda não tem favoritos. Toque no coração de um estabelecimento para guardar ele aqui.'
                      : localizacaoUsuario && raioKm !== ''
                      ? `Nenhum comércio com localização cadastrada a até ${raioKm} km de você com esses filtros. Tente aumentar a distância ou limpar os filtros.`
                      : 'Nenhum estabelecimento encontrado com esses filtros.'}
                </p>
                <button type="button" className="botao-limpar-filtros" onClick={limparFiltros}>
                  Limpar filtros e ver todos
                </button>
              </div>
            )}
          </div>

          {resultados.length > 0 && (
            <div className="mostrar-mais">
              <span>
                Mostrando {resultadosVisiveis.length} de {resultados.length}{' '}
                estabelecimentos
              </span>
              {limiteResultados < resultados.length && (
                <button
                  type="button"
                  className="botao-mostrar-mais"
                  onClick={() =>
                    setLoteResultados({
                      chave: chaveFiltros,
                      limite: limiteResultados + 24,
                    })
                  }
                >
                  Mostrar mais
                </button>
              )}
            </div>
          )}
        </section>

        <SecaoAgendaCultural />

        <section className="sobre" id="sobre">
          <div className="sobre-texto">
            <span className="sobretitulo">SOBRE O PERTODAQUI</span>
            <h2>Nasceu em Russas, para Russas.</h2>
            <p>
              O PertoDaqui foi criado pelo Cleber, desenvolvedor fullstack e
              morador de Russas, no Ceará. A ideia nasceu de uma dificuldade
              simples: quando ele precisava encontrar um comércio ou serviço
              específico da cidade, buscava no Google e nas redes sociais e,
              muitas vezes, simplesmente não achava.
            </p>
            <p>
              O problema não era falta de negócio bom em Russas. Era falta de
              um lugar só da cidade onde encontrar tudo isso: quem vende, quem
              conserta, quem atende, em qual bairro fica e como chamar no
              WhatsApp.
            </p>
            <p>
              O objetivo do PertoDaqui é aproximar quem procura de quem
              oferece, aqui mesmo: buscar por categoria, bairro ou
              proximidade, ver onde fica, traçar a rota e falar direto com o
              negócio. E, para o pequeno empreendedor, ser encontrado por
              quem já está procurando, sem depender só de rede social.
            </p>
          </div>
          <div className="sobre-destaques">
            <div className="sobre-destaque">
              <span className="sobre-destaque-icone"><MapPinned size={22} /></span>
              <div>
                <strong>Só Russas</strong>
                <p>Busca feita para a cidade, bairro a bairro.</p>
              </div>
            </div>
            <div className="sobre-destaque">
              <span className="sobre-destaque-icone"><LocateFixed size={22} /></span>
              <div>
                <strong>Perto de você</strong>
                <p>Encontre por proximidade e trace a rota.</p>
              </div>
            </div>
            <div className="sobre-destaque">
              <span className="sobre-destaque-icone"><MessageCircle size={22} /></span>
              <div>
                <strong>Direto no WhatsApp</strong>
                <p>Sem intermediário entre cliente e negócio.</p>
              </div>
            </div>
          </div>
        </section>

        <section className="chamada-cadastro" id="divulgar">
          <div className="chamada-icone"><Store size={27} /></div>
          <div>
            <span>VOCÊ TEM UM NEGÓCIO LOCAL?</span>
            <h2>Seu negócio merece ser descoberto.</h2>
            <p>Faça parte da plataforma que aproxima pessoas e negócios da região.</p>
          </div>
          <button onClick={abrirSolicitacao}>Quero divulgar meu negócio <ArrowRight size={18} /></button>
        </section>
      </main>

      {solicitacaoAberta && (
        <div className="modal-fundo" onClick={fecharSolicitacao}>
          <section
            className="modal-detalhes formulario-cadastro"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              className="modal-fechar"
              type="button"
              onClick={fecharSolicitacao}
              aria-label="Fechar solicitação"
            >
              ×
            </button>
            <div className="modal-conteudo">
              <span className="card-categoria">DIVULGUE SEU NEGÓCIO</span>
              <h2>Adicionar meu negócio</h2>
              <p>
                Preencha os dados abaixo para cadastrar seu negócio no
                PertoDaqui. Ao enviar, você será direcionado ao nosso
                WhatsApp para concluir o cadastro e completar as
                informações do seu perfil.
              </p>
              <form className="formulario-estabelecimento" onSubmit={enviarSolicitacao} noValidate>
                <label>Nome do negócio
                  <input name="nome" required maxLength="80" placeholder="Ex.: Borracharia do Zé" />
                </label>
                <label>Categoria
                  <select
                    name="categoria"
                    required
                    value={categoriaSolicitacao}
                    onChange={(event) => setCategoriaSolicitacao(event.target.value)}
                  >
                    <option value="">Selecione uma categoria</option>
                    {categorias.filter((categoria) => categoria.nome !== 'Todos').map((categoria) => (
                      <option key={categoria.nome} value={categoria.nome}>{categoria.nome}</option>
                    ))}
                  </select>
                </label>
                <label>Bairro
                  <input name="bairro" required maxLength="60" placeholder="Ex.: Centro" />
                </label>
                <label>Rua com número
                  <input name="ruaNumero" required maxLength="120" placeholder="Ex.: Rua Coronel José Saboia, 123" autoComplete="street-address" />
                </label>
                <label>WhatsApp do negócio
                  <input name="whatsapp" required inputMode="tel" maxLength="20" placeholder="Ex.: (88) 99999-9999" />
                </label>
                {avisoSolicitacao && (
                  <p className="aviso-formulario" role="alert">
                    {avisoSolicitacao}
                  </p>
                )}
                <button className="botao-cancelar-formulario" type="button" onClick={fecharSolicitacao}>
                  Cancelar
                </button>
                <button className="modal-whatsapp" type="submit">
                  <MessageCircle size={18} /> Enviar pelo WhatsApp
                </button>
              </form>
            </div>
          </section>
        </div>
      )}

      {estabelecimentoSelecionado && (
        <div className="modal-fundo" onClick={fecharPerfil}>
          <section
            className="modal-detalhes"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              className="modal-fechar"
              onClick={fecharPerfil}
              aria-label="Fechar detalhes"
            >
              ×
            </button>

            {imagensPerfilSelecionado.length > 0 ? (
              <button
                type="button"
                className="modal-imagem-botao"
                onClick={() => setIndiceImagemAmpliada(0)}
                aria-label={`Ampliar imagem de ${estabelecimentoSelecionado.nome}`}
              >
                <FotoEstabelecimento
                  item={estabelecimentoSelecionado}
                  imagensCarregadas={imagensCarregadas}
                  className="modal-imagem"
                />
              </button>
            ) : (
              <FotoEstabelecimento
                item={estabelecimentoSelecionado}
                imagensCarregadas={imagensCarregadas}
                className="modal-imagem"
              />
            )}

            <div className="modal-conteudo">
              <span className="card-categoria">
                {estabelecimentoSelecionado.categoria}
                {estabelecimentoSelecionado.subcategoria && ` • ${estabelecimentoSelecionado.subcategoria}`}
              </span>

              <h2>{estabelecimentoSelecionado.nome}</h2>

              <div className="card-selos">
                {estabelecimentoSelecionado.perfilConfirmado && (
                  <span className="selo-confirmado">
                    <BadgeCheck size={13} aria-hidden="true" /> Perfil confirmado pelo dono
                  </span>
                )}
                {abertoAgora(estabelecimentoSelecionado.horario, agora) === true && (
                  <span className="card-aberto-agora">
                    <Clock size={13} aria-hidden="true" /> Aberto agora
                  </span>
                )}
              </div>

              {estabelecimentoSelecionado.nota && (
                <span className="nota">
                  {parseFloat(estabelecimentoSelecionado.nota) > 0 && (
                    <Star size={15} fill="currentColor" />
                  )}{' '}
                  {estabelecimentoSelecionado.nota}
                </span>
              )}

              <p>{descricaoExibida(estabelecimentoSelecionado)}</p>

              <div className="modal-informacoes">
                <div>
                  <MapPin size={19} />
                  <a
                    className="modal-endereco-link"
                    href={linkComoChegar(
                      estabelecimentoSelecionado,
                      localizacaoUsuario,
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Como chegar em ${estabelecimentoSelecionado.nome} pelo Google Maps`}
                    onClick={() =>
                      registrarEvento('clique_como_chegar', {
                        negocio_id: String(estabelecimentoSelecionado.id),
                        negocio_nome: estabelecimentoSelecionado.nome,
                        origem: 'perfil_endereco',
                      })
                    }
                  >
                    {estabelecimentoSelecionado.endereco ||
                      estabelecimentoSelecionado.local ||
                      'Russas - CE'}
                  </a>
                </div>
                {localizacaoUsuario &&
                  (distanciaKm(localizacaoUsuario, estabelecimentoSelecionado) !==
                  null ? (
                    <div>
                      <Navigation size={19} />
                      <span>
                        {formatarDistancia(
                          distanciaKm(
                            localizacaoUsuario,
                            estabelecimentoSelecionado,
                          ),
                        )}
                      </span>
                    </div>
                  ) : (
                    <div>
                      <Navigation size={19} />
                      <span>Sem localização cadastrada</span>
                    </div>
                  ))}

                <div>
                  <Store size={19} />
                  <span>{estabelecimentoSelecionado.horario || 'Horário não informado'}</span>
                </div>
              </div>

              {(estabelecimentoSelecionado.instagram ||
                estabelecimentoSelecionado.site ||
                estabelecimentoSelecionado.facebook ||
                estabelecimentoSelecionado.tiktok) && (
                <div className="modal-redes-sociais">
                  {estabelecimentoSelecionado.instagram && (
                    <a href={estabelecimentoSelecionado.instagram} target="_blank" rel="noopener noreferrer" title="Instagram">Instagram</a>
                  )}
                  {estabelecimentoSelecionado.site && (
                    <a href={estabelecimentoSelecionado.site} target="_blank" rel="noopener noreferrer" title="Site">Site</a>
                  )}
                  {estabelecimentoSelecionado.facebook && (
                    <a href={estabelecimentoSelecionado.facebook} target="_blank" rel="noopener noreferrer" title="Facebook">Facebook</a>
                  )}
                  {estabelecimentoSelecionado.tiktok && (
                    <a href={estabelecimentoSelecionado.tiktok} target="_blank" rel="noopener noreferrer" title="TikTok">TikTok</a>
                  )}
                </div>
              )}

              {imagensPerfilSelecionado.length > 1 && (
                <div className="modal-galeria">
                  <h3>Fotos do estabelecimento</h3>
                  <div className="modal-galeria-imagens">
                    {imagensPerfilSelecionado.slice(1).map((foto, indice) => (
                      <button
                        key={`${foto}-${indice}`}
                        type="button"
                        className="modal-galeria-botao"
                        onClick={() => setIndiceImagemAmpliada(indice + 1)}
                        aria-label={`Ampliar foto ${indice + 2} de ${estabelecimentoSelecionado.nome}`}
                      >
                        <img
                          src={foto}
                          alt={`Foto ${indice + 2} de ${estabelecimentoSelecionado.nome}`}
                          loading="lazy"
                          decoding="async"
                        />
                      </button>
                    ))}
                  </div>
                </div>
              )}
              <div className="modal-compartilhar">
                <button
                  type="button"
                  className="botao-compartilhar"
                  onClick={() => compartilharPerfil(estabelecimentoSelecionado)}
                >
                  <Share2 size={17} /> Compartilhar perfil
                </button>
              </div>
              {avisoCompartilhar && (
                <p className="aviso-compartilhar" role="status">
                  {avisoCompartilhar}
                </p>
              )}

              <div className="modal-confianca">
                <a
                  className="botao-confianca"
                  href={montarLinkConfianca(
                    estabelecimentoSelecionado,
                    'dono',
                    WHATSAPP_PERTO_DAQUI,
                    window.location.href,
                  )}
                  rel="noopener noreferrer"
                  onClick={() =>
                    registrarEvento('clique_reivindicar_perfil', {
                      negocio_id: String(estabelecimentoSelecionado.id),
                      negocio_nome: estabelecimentoSelecionado.nome,
                    })
                  }
                >
                  <BadgeCheck size={16} /> Sou o dono deste negócio
                </a>
                <a
                  className="botao-confianca"
                  href={montarLinkConfianca(
                    estabelecimentoSelecionado,
                    'correcao',
                    WHATSAPP_PERTO_DAQUI,
                    window.location.href,
                  )}
                  rel="noopener noreferrer"
                  onClick={() =>
                    registrarEvento('clique_correcao_exclusao', {
                      negocio_id: String(estabelecimentoSelecionado.id),
                      negocio_nome: estabelecimentoSelecionado.nome,
                    })
                  }
                >
                  <Flag size={16} /> Pedir correção ou exclusão
                </a>
              </div>

              <a
                className="modal-como-chegar"
                href={linkComoChegar(
                  estabelecimentoSelecionado,
                  localizacaoUsuario,
                )}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Como chegar em ${estabelecimentoSelecionado.nome} pelo Google Maps`}
                onClick={() =>
                  registrarEvento('clique_como_chegar', {
                    negocio_id: String(estabelecimentoSelecionado.id),
                    negocio_nome: estabelecimentoSelecionado.nome,
                    origem: 'perfil',
                  })
                }
              >
                <Navigation size={18} /> Como chegar
              </a>

              {montarLinkWhatsApp(estabelecimentoSelecionado.telefone, '') ? (
                <a
                  className="modal-whatsapp"
                  href={montarLinkWhatsApp(
                    estabelecimentoSelecionado.telefone,
                    `Olá! Encontrei ${estabelecimentoSelecionado.nome} no PertoDaqui e gostaria de mais informações.`,
                  )}
                  rel="noopener noreferrer"
                  onClick={() =>
                    registrarEvento('clique_whatsapp', {
                      negocio_id: String(estabelecimentoSelecionado.id),
                      negocio_nome: estabelecimentoSelecionado.nome,
                      categoria: estabelecimentoSelecionado.categoria,
                    })
                  }
                >
                  Conversar pelo WhatsApp
                </a>
              ) : (
                <button className="modal-whatsapp" disabled>
                  WhatsApp não cadastrado
                </button>
              )}
            </div>
          </section>
        </div>
      )}

      {paginaConfianca && (
        <div className="modal-fundo" onClick={() => setPaginaConfianca(null)}>
          <section
            className="modal-detalhes pagina-confianca"
            role="dialog"
            aria-modal="true"
            aria-label={
              paginaConfianca === 'contato'
                ? 'Contato do PertoDaqui'
                : paginaConfianca === 'privacidade'
                  ? 'Privacidade no PertoDaqui'
                  : 'Termos de uso do PertoDaqui'
            }
            onClick={(event) => event.stopPropagation()}
          >
            <button
              className="modal-fechar"
              type="button"
              onClick={() => setPaginaConfianca(null)}
              aria-label="Fechar página"
            >
              ×
            </button>
            <div className="modal-conteudo">
              {paginaConfianca === 'contato' && (
                <>
                  <span className="card-categoria">CONTATO</span>
                  <h2>Fale com o PertoDaqui</h2>
                  <p>
                    O PertoDaqui é um guia de comércios e serviços de
                    Russas, Ceará, feito para aproximar quem procura de
                    quem oferece, aqui mesmo na cidade.
                  </p>
                  <p>
                    Para adicionar seu negócio, completar um perfil,
                    corrigir uma informação ou pedir a exclusão de um
                    perfil, chame no WhatsApp. É por lá que a gente
                    resolve, sem cadastro e sem senha nesta fase.
                  </p>
                  <a
                    className="modal-whatsapp"
                    href={montarLinkWhatsApp(
                      WHATSAPP_PERTO_DAQUI,
                      'Olá! Quero falar com o PertoDaqui.',
                    )}
                    rel="noopener noreferrer"
                  >
                    <MessageCircle size={18} /> Chamar no WhatsApp
                  </a>
                </>
              )}

              {paginaConfianca === 'privacidade' && (
                <>
                  <span className="card-categoria">PRIVACIDADE</span>
                  <h2>Como seus dados são tratados</h2>
                  <p>
                    <strong>Dados dos negócios.</strong> Parte dos perfis
                    veio de dados públicos do OpenStreetMap (©
                    OpenStreetMap contributors). Quando o comerciante
                    envia os dados pelo WhatsApp — nome do negócio,
                    categoria, bairro, WhatsApp, Instagram, horário e
                    foto —, essas informações são usadas para publicar e
                    completar o perfil dele no PertoDaqui.
                  </p>
                  <p>
                    <strong>Sua localização.</strong> O botão “Perto de
                    mim” só pede a localização quando você toca nele.
                    Ela fica apenas na memória da página enquanto a aba
                    está aberta, não é salva no aparelho e não é enviada
                    para o PertoDaqui.
                  </p>
                  <p>
                    <strong>Medição de uso.</strong> Para saber o que o
                    povo de Russas procura, o site pode registrar de
                    forma agregada visitas, termos buscados e cliques em
                    WhatsApp e “Como chegar”, sem coletar seu nome,
                    telefone ou localização.
                  </p>
                  <p>
                    <strong>Favoritos.</strong> Os favoritos ficam salvos
                    só no seu navegador, neste aparelho. Não há edição
                    pública de perfil no site: correção e exclusão são
                    pedidas pelo WhatsApp do PertoDaqui e feitas no
                    código, valendo para todos.
                  </p>
                  <p>
                    <strong>Correção e exclusão.</strong> Se você é dono de
                    um negócio e quer corrigir ou excluir o perfil, ou se
                    encontrou uma informação errada, use o botão “Pedir
                    correção ou exclusão” no próprio perfil ou chame no
                    WhatsApp pelo botão “Contato” aqui embaixo. A gente
                    corrige ou exclui no código, para todos verem.
                  </p>
                </>
              )}

              {paginaConfianca === 'termos' && (
                <>
                  <span className="card-categoria">TERMOS DE USO</span>
                  <h2>Regras simples do PertoDaqui</h2>
                  <p>
                    O PertoDaqui é um guia para encontrar comércios e
                    serviços em Russas, Ceará. A negociação, o pagamento
                    e a entrega acontecem direto entre você e o negócio,
                    pelo WhatsApp ou no local. O PertoDaqui não vende
                    produtos nem recebe pagamento pelas compras.
                  </p>
                  <p>
                    As informações dos perfis vêm de dados públicos do
                    OpenStreetMap e do que cada comerciante envia. A
                    gente confere o que dá, mas horário, preço e
                    disponibilidade podem mudar: confirme com o negócio
                    antes de ir.
                  </p>
                  <p>
                    Perfil sem foto real aparece com as iniciais do nome
                    e o aviso “Sem foto ainda”: o PertoDaqui não usa
                    imagem ilustrativa de outro lugar como se fosse o
                    negócio. Perfil marcado como “confirmado pelo dono”
                    foi confirmado com o próprio comerciante.
                  </p>
                  <p>
                    Se você é dono de um negócio, pode reivindicar e
                    completar seu perfil pelo botão “Sou o dono deste
                    negócio” no perfil, ou pedir correção e exclusão
                    pelo botão “Pedir correção ou exclusão”, que abre o
                    WhatsApp do PertoDaqui. A alteração é feita no
                    código e vale para todos. Informações falsas ou de negócio que não é
                    seu podem ser removidas.
                  </p>
                  <p>
                    Nesta fase, o PertoDaqui ainda está em construção e
                    validação em Russas. Recursos podem mudar conforme a
                    gente aprende com comerciantes e clientes da cidade.
                  </p>
                </>
              )}
            </div>
          </section>
        </div>
      )}

      <button
        type="button"
        className="voltar-topo"
        aria-label="Voltar ao topo e à busca"
        onClick={voltarAoTopo}
      >
        <ArrowUp size={19} aria-hidden="true" />
        <span>Topo</span>
      </button>

      {estabelecimentoSelecionado &&
        indiceImagemAmpliada !== null &&
        imagensPerfilSelecionado[indiceImagemAmpliada] && (
          <div
            className="imagem-ampliada-fundo"
            role="dialog"
            aria-modal="true"
            aria-label={`Imagem ampliada de ${estabelecimentoSelecionado.nome}`}
            onClick={() => setIndiceImagemAmpliada(null)}
          >
            <button
              type="button"
              className="imagem-ampliada-fechar"
              onClick={() => setIndiceImagemAmpliada(null)}
              aria-label="Fechar imagem ampliada"
            >
              <X size={24} />
            </button>
            {imagensPerfilSelecionado.length > 1 && (
              <button
                type="button"
                className="imagem-ampliada-nav imagem-ampliada-anterior"
                onClick={(event) => {
                  event.stopPropagation()
                  setIndiceImagemAmpliada(
                    (atual) =>
                      (atual - 1 + imagensPerfilSelecionado.length) %
                      imagensPerfilSelecionado.length,
                  )
                }}
                aria-label="Imagem anterior"
              >
                <ChevronLeft size={28} />
              </button>
            )}
            <img
              className="imagem-ampliada"
              src={imagensPerfilSelecionado[indiceImagemAmpliada]}
              alt={`Imagem ${indiceImagemAmpliada + 1} de ${estabelecimentoSelecionado.nome}`}
              onClick={(event) => event.stopPropagation()}
            />
            {imagensPerfilSelecionado.length > 1 && (
              <button
                type="button"
                className="imagem-ampliada-nav imagem-ampliada-proxima"
                onClick={(event) => {
                  event.stopPropagation()
                  setIndiceImagemAmpliada(
                    (atual) => (atual + 1) % imagensPerfilSelecionado.length,
                  )
                }}
                aria-label="Próxima imagem"
              >
                <ChevronRight size={28} />
              </button>
            )}
            <span className="imagem-ampliada-contador">
              {indiceImagemAmpliada + 1} de {imagensPerfilSelecionado.length}
            </span>
          </div>
        )}

      <footer className="rodape">
        <a className="marca" href="#inicio" onClick={voltarAoTopo} aria-label="PertoDaqui — voltar ao início">
          <span className="marca-simbolo"><MapPin size={21} /></span>
          <span>Perto<span className="marca-destaque">Daqui</span></span>
        </a>
        <p>Descubra o que tem por perto.</p>
        <nav className="rodape-links" aria-label="Contato, privacidade e termos">
          <button type="button" onClick={() => setPaginaConfianca('contato')}>
            Contato
          </button>
          <button
            type="button"
            onClick={() => setPaginaConfianca('privacidade')}
          >
            Privacidade
          </button>
          <button type="button" onClick={() => setPaginaConfianca('termos')}>
            Termos de uso
          </button>
        </nav>
        <span>© {new Date().getFullYear()} PertoDaQui</span>
        <span className="rodape-atribuicao">
          Dados de lugares: ©{' '}
          <a
            href="https://www.openstreetmap.org/copyright"
            target="_blank"
            rel="noopener noreferrer"
          >
            OpenStreetMap contributors
          </a>
        </span>
      </footer>
    </div>
  )
}

export default App



























const subcategoriasPorCategoria = {
  'Alimentação': [
    'Restaurante', 'Pizzaria', 'Hamburgueria', 'Lanchonete',
    'Cafeteria', 'Padaria', 'Doceria', 'Sorveteria',
    'Açaíteria', 'Bar', 'Marmitaria', 'Frigorífico e carnes',
    'Espetinho e churrascaria', 'Pastelaria'
  ],
  'Comércio': [
    'Loja de roupas', 'Loja de calçados', 'Mercado', 'Mercadinho', 'Supermercado', 'Bodega', 'Mercantil',
    'Mercearia', 'Eletrônicos', 'Móveis', 'Cosméticos',
    'Papelaria', 'Material esportivo', 'Brinquedos', 'Presentes', 'Comunicação visual',
    'Ótica', 'Artigos para bebê', 'Arte e artesanato',
    'Shopping e centro comercial'
  ],
  'Beleza e estética': [
    'Salão de beleza', 'Barbearia', 'Manicure',
    'Maquiagem', 'Depilação', 'Estética', 'Sobrancelhas'
  ],
  'Saúde e bem-estar': [
    'Clínica médica', 'Odontologia', 'Farmácia',
    'Academia', 'Fisioterapia', 'Psicologia',
    'Nutrição', 'Personal trainer', 'Laboratório'
  ],
  'Serviços': [
    'Eletricista', 'Encanador', 'Mecânico',
    'Limpeza', 'Refrigeração', 'Costura',
    'Assistência residencial', 'Transporte e mototáxi', 'Transporte',
    'Locação de equipamentos', 'Máquinas e equipamentos',
    'Oficina de bicicletas'
  ],
  'Educação': [
    'Escola', 'Curso profissionalizante', 'Idiomas',
    'Reforço escolar', 'Informática', 'Aulas particulares',
    'Universidade'
  ],
  'Casa e construção': [
    'Material de construção', 'Imobiliária',
    'Arquitetura', 'Engenharia', 'Decoração',
    'Móveis planejados', 'Pintura', 'Pedreiro', 'Vidraçaria', 'Metalúrgica',
    'Gás de cozinha', 'Energia solar', 'Produtos de limpeza'
  ],
  'Automotivo': [
    'Oficina mecânica', 'Oficina de moto', 'Lava-jato', 'Estética automotiva', 'Autopeças',
    'Borracharia', 'Autoelétrica', 'Funilaria',
    'Acessórios automotivos', 'Posto de combustível',
    'Concessionária e loja de veículos'
  ],
  'Pets e animais': [
    'Pet shop', 'Veterinária', 'Banho e tosa',
    'Agropecuária', 'Produtos para animais'
  ],
  'Tecnologia': [
    'Desenvolvimento de sites', 'Marketing digital',
    'Design gráfico', 'Assistência técnica',
    'Informática', 'Sistemas e aplicativos',
    'Internet e telecom', 'Celulares e acessórios'
  ],
  'Eventos e lazer': [
    'Fotografia', 'Buffet', 'Decoração de festas',
    'Turismo', 'Espaço para eventos',
    'Música e entretenimento'
  ],
  'Profissionais': [
    'Advocacia', 'Contabilidade', 'Consultoria',
    'Serviços administrativos', 'Recursos humanos',
    'Consultoria empresarial', 'Banco e financeira', 'Lotérica'
  ],
}

































