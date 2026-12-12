import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Search,
  MapPin,
  ChevronDown,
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
  Pencil,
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
} from 'lucide-react'
import './App.css'
import comerciosImportados from './data/comerciosImportados.json'
import { salvarImagem, buscarImagem } from './imageStorage'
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
  cepValido,
  formatarCep,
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
// Esta base vem sempre do código; o navegador guarda só cadastros
// novos e edições da pessoa (ver registrosLocais mais abaixo), para
// quem já abriu o site não ficar preso numa lista antiga salva.
const estabelecimentosImportados = comerciosImportados.map((item) => ({
  ...item,
  id: item.osmId,
  nota: '',
  destaque: '',
  imagem: '',
  imagemId: null,
  galeria: [],
  galeriaIds: [],
  facebook: '',
  tiktok: '',
}))

// Mi Glow Nails: primeiro negócio cadastrado com arte própria no
// PertoDaqui (banner do cabeçalho + destaque do hero). Entra na base
// do código, junto dos importados, para aparecer em qualquer
// dispositivo. Sem telefone/endereço/horário inventados: só os dados
// da arte (nome, slogan e Instagram).
const imagemDestaqueMiGlow = `${import.meta.env.BASE_URL}images/mi-glow-nails-destaque.svg`

const miGlowNails = {
  id: 'mi-glow-nails',
  nome: 'Mi Glow Nails',
  categoria: 'Beleza e estética',
  subcategoria: 'Manicure',
  descricao:
    'Unhas bem cuidadas e sempre lindas, com higiene e segurança em todo atendimento. Atendimento com a Michelle: seu brilho, nosso cuidado!',
  bairro: '',
  local: 'Russas, CE',
  endereco: '',
  horario: '',
  telefone: '',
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
}

const estabelecimentosBase = [miGlowNails, ...estabelecimentosImportados]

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

const anuncios = [
  {
    // Arte real da Mi Glow Nails (2272×200), primeiro anúncio.
    id: 'mi-glow-nails',
    titulo: 'Mi Glow Nails — Seu brilho, nosso cuidado!',
    descricao: 'Unhas bem cuidadas, com higiene e segurança em todo atendimento.',
    imagem: `${import.meta.env.BASE_URL}images/mi-glow-nails-banner.svg`,
  },
  {
    id: 1,
    titulo: 'Seu negócio merece ser encontrado',
    descricao: 'Divulgue sua empresa e fique mais perto de quem procura seus serviços.',
    imagem: 'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=1920',
  },
  {
    id: 2,
    titulo: 'Descubra novos sabores na cidade',
    descricao: 'Conheça lugares especiais e encontre novas experiências perto de você.',
    imagem: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=1920',
  },
  {
    id: 3,
    titulo: 'Valorize os negócios locais',
    descricao: 'Encontre lojas, profissionais e serviços que fazem parte da sua região.',
    imagem: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=1920',
  },
]

// Imagens ilustrativas por categoria/subcategoria (Unsplash), usadas
// só quando o comércio ainda não tem foto real cadastrada. Elas são
// exibidas sempre com o selo "Imagem ilustrativa", para ninguém
// confundir com a foto verdadeira do lugar. Cada URL foi verificada
// (HTTP 200) antes de entrar aqui; se alguma falhar no navegador, o
// card volta para o placeholder com iniciais.
const imagensIlustrativasPorCategoria = {
  'Alimentação': '1517248135467-4c7edcad34c4',
  'Comércio': '1441986300917-64674bd600d8',
  'Beleza e estética': '1560066984-138dadb4c035',
  'Saúde e bem-estar': '1666214280557-f1b5022eb634',
  'Serviços': '1504148455328-c376907d081c',
  'Educação': '1580582932707-520aed937b7b',
  'Casa e construção': '1503387762-592deb58ef4e',
  'Automotivo': '1486262715619-67b85e0b08d3',
  'Pets e animais': '1548199973-03cce0bbc87b',
  'Tecnologia': '1511707171634-5f897ff02aa9',
  'Eventos e lazer': '1530103862676-de8c9debad1d',
  'Profissionais': '1497366216548-37526070297c',
}

const imagensIlustrativasPorSubcategoria = {
  Pizzaria: '1513104890138-7c749659a591',
  Hamburgueria: '1568901346375-23c9450c58cd',
  Lanchonete: '1555396273-367ea4eb4db5',
  Cafeteria: '1501339847302-ac426a4a7cbb',
  Padaria: '1509440159596-0249088772ff',
  Doceria: '1551024506-0bccd828d307',
  Sorveteria: '1563805042-7684c019e1cb',
  'Açaíteria': '1490474418585-ba9bad8fd0ea',
  Bar: '1514933651103-005eec06c04b',
  Marmitaria: '1546069901-ba9599a7e63c',
  'Loja de calçados': '1542291026-7eec264c27ff',
  Mercado: '1542838132-92c53300491e',
  Mercearia: '1542838132-92c53300491e',
  'Eletrônicos': '1498049794561-7780e7231661',
  'Móveis': '1555041469-a586c61ea9bc',
  'Cosméticos': '1596462502278-27bfdc403348',
  Papelaria: '1456735190827-d1262f71b8a3',
  'Material esportivo': '1517649763962-0c623066013b',
  'Ótica': '1511499767150-a48a237f0083',
  'Artigos para bebê': '1519689680058-324335c77eba',
  Barbearia: '1503951914875-452162b0f3f1',
  Manicure: '1604654894610-df63bc536371',
  'Estética': '1570172619644-dfd03ed5d881',
  Odontologia: '1588776814546-1ffcf47267a5',
  'Farmácia': '1585435557343-3b092031a831',
  Academia: '1534438327276-14e5300c3a48',
  'Nutrição': '1490645935967-10de6ba17061',
  'Laboratório': '1579154204601-01588f351e67',
  Eletricista: '1621905251189-08b45d6a269e',
  Limpeza: '1581578731548-c64695cc6952',
  'Produtos de limpeza': '1581578731548-c64695cc6952',
  Costura: '1537832816519-689ad163238b',
  'Transporte e mototáxi': '1558981403-c5f9899a28bc',
  'Oficina de bicicletas': '1485965120184-e220f721d03e',
  'Curso profissionalizante': '1522202176988-66273c2fd55f',
  Universidade: '1541339907198-e08756dedf3f',
  'Imobiliária': '1560518883-ce09059eeffa',
  'Decoração': '1616486338812-3dadae4b4ace',
  'Decoração de festas': '1530103862676-de8c9debad1d',
  Pintura: '1562259949-e8e7689d7828',
  'Energia solar': '1509391366360-2e959784a276',
  'Lava-jato': '1520340356584-f9917d1eea6f',
  'Autopeças': '1487754180451-c456f719a1fc',
  'Posto de combustível': '1616401784845-180882ba9ba8',
  'Concessionária e loja de veículos': '1502877338535-766e1452684a',
  'Veterinária': '1629909613654-28e377c37b09',
  'Agropecuária': '1500595046743-cd271d694d30',
  'Marketing digital': '1460925895917-afdab827c52f',
  'Design gráfico': '1561070791-2526d30994b5',
  'Sistemas e aplicativos': '1555066931-4365d14bab8c',
  'Internet e telecom': '1544197150-b99a580bb7a8',
  Fotografia: '1516035069371-29a1b244cc32',
  Buffet: '1555244162-803834f70033',
  Turismo: '1566073771259-6a8506099945',
  'Música e entretenimento': '1511671782779-c97d3d27a1d4',
  Advocacia: '1589829545856-d10d557cf95f',
  Contabilidade: '1554224155-6726b3ff858f',
  'Banco e financeira': '1541354329998-f4d9a9f9297f',
  'Lotérica': '1526304640581-d334cdbbf45e',
}

function imagemIlustrativa(item, largura = 800) {
  const foto =
    imagensIlustrativasPorSubcategoria[item.subcategoria] ??
    imagensIlustrativasPorCategoria[item.categoria] ??
    imagensIlustrativasPorCategoria['Comércio']
  return `https://images.unsplash.com/photo-${foto}?w=${largura}`
}

// Destaques de demonstração da vitrine do hero: 5 comércios reais
// importados, de categorias diferentes, para a vitrine rotacionar
// enquanto nenhum comerciante cadastrou foto de verdade. São
// exibidos com o selo "Destaque de demonstração" — não pagaram
// destaque. Comércio cadastrado com foto real entra na frente.
const idsDestaquesDemonstracao = [
  'node/7165030125', // Donna Fê — Comércio
  'node/7073894579', // Ki Pizza Delivery — Alimentação
  'way/1576925664', // Prime Cell — Tecnologia
  'node/7141747479', // Adélia Alice Estética e Bem Estar — Beleza
  'way/1560573834', // Prime center academia — Saúde e bem-estar
]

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

// Foto real do comércio tem prioridade. Sem foto real, mostra uma
// imagem ilustrativa da categoria/subcategoria com o selo "Imagem
// ilustrativa". Se a imagem ilustrativa falhar ao carregar, cai para
// o placeholder com iniciais em vez de imagem quebrada.
function FotoEstabelecimento({ item, imagensCarregadas, className }) {
  const [ilustrativaFalhou, setIlustrativaFalhou] = useState('')
  const foto =
    (item.imagemId && imagensCarregadas[item.imagemId]) ||
    item.imagem ||
    (item.galeria ?? []).find(Boolean) ||
    (item.galeriaIds ?? [])
      .map((id) => imagensCarregadas[id])
      .find(Boolean)
  if (foto) {
    return <img className={className} src={foto} alt={item.nome} loading="lazy" decoding="async" width="800" height="600" />
  }
  const ilustrativa = imagemIlustrativa(item)
  if (ilustrativaFalhou !== ilustrativa) {
    return (
      <div className={`${className} foto-ilustrativa`}>
        <img
          src={ilustrativa}
          alt={`Imagem ilustrativa de ${item.subcategoria || item.categoria}`}
          loading="lazy"
          decoding="async"
          width="800"
          height="600"
          onError={() => setIlustrativaFalhou(ilustrativa)}
        />
        <span className="selo-imagem-ilustrativa">Imagem ilustrativa</span>
      </div>
    )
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
      <span className="foto-placeholder-iniciais">
        {iniciaisDoNome(item.nome)}
      </span>
      <span className="foto-placeholder-icone">
        <IconeCategoria size={30} />
      </span>
      <span className="foto-placeholder-texto">Foto em breve</span>
    </div>
  )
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

function App() {
  // Só cadastros novos e edições ficam no navegador. Na primeira
  // visita a esta versão, migra da chave antiga preservando cadastros
  // manuais reais e descartando os 3 exemplos fictícios.
  const [registrosLocais, setRegistrosLocais] = useState(() => {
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
  const [categoriaSelecionada, setCategoriaSelecionada] = useState('Todos')
  const [subcategoriaSelecionada, setSubcategoriaSelecionada] = useState('')
  const [categoriaFormulario, setCategoriaFormulario] = useState('')
  const [subcategoriaFormulario, setSubcategoriaFormulario] = useState('')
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
  const [cadastroAberto, setCadastroAberto] = useState(false)
  const [solicitacaoAberta, setSolicitacaoAberta] = useState(false)
  const [avisoSolicitacao, setAvisoSolicitacao] = useState('')
  const [cepSolicitacao, setCepSolicitacao] = useState('')
  // Imagem principal/logo escolhida no formulário "Divulgar meu
  // negócio": serve só de prévia aqui; o wa.me não anexa arquivo,
  // então o comerciante anexa a imagem na conversa do WhatsApp.
  const [imagemSolicitacao, setImagemSolicitacao] = useState(null)
  const [avisoCompartilhar, setAvisoCompartilhar] = useState('')
  const [estabelecimentoEditando, setEstabelecimentoEditando] = useState(null)
  const [fotoPrincipal, setFotoPrincipal] = useState(null)
  const [fotosGaleria, setFotosGaleria] = useState([])
  const [imagensCarregadas, setImagensCarregadas] = useState({})
  const [indiceVitrine, setIndiceVitrine] = useState(0)
  const [indiceAnuncio, setIndiceAnuncio] = useState(0)
  // Localização da pessoa ("Perto de mim"): fica só na memória da página,
  // nunca é salva no navegador.
  const [localizacaoUsuario, setLocalizacaoUsuario] = useState(null)
  const [statusLocalizacao, setStatusLocalizacao] = useState({
    tipo: 'inativo', // inativo | buscando | ativo | erro
    mensagem: '',
  })
  const [raioKm, setRaioKm] = useState('')
  const [loteResultados, setLoteResultados] = useState({ chave: '', limite: 24 })
  // Coordenadas do formulário de cadastro/edição (texto, para a pessoa
  // poder digitar ou preencher com o botão de localização atual).
  const [latitudeFormulario, setLatitudeFormulario] = useState('')
  const [longitudeFormulario, setLongitudeFormulario] = useState('')
  const [statusLocalizacaoFormulario, setStatusLocalizacaoFormulario] =
    useState({ tipo: 'inativo', mensagem: '' })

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
    const intervalo = setInterval(() => {
      setIndiceAnuncio((atual) => (atual + 1) % anuncios.length)
    }, 5000)

    return () => clearInterval(intervalo)
  }, [])

  useEffect(() => {
    try {
      localStorage.setItem(
        'pertodaqui-ajustes-locais-v2',
        JSON.stringify(registrosLocais),
      )
    } catch {
      // Sem espaço/permissão no navegador: o site continua com a
      // base importada, só não guarda as edições locais.
    }
  }, [registrosLocais])

  useEffect(() => {
    localStorage.setItem('pertodaqui-favoritos', JSON.stringify(favoritos))
  }, [favoritos])

  // Prévias das fotos: a URL de cada arquivo é criada uma única vez
  // (useMemo) e liberada com revoke quando a foto muda ou o formulário fecha.
  const previaPrincipal = useMemo(
    () => (fotoPrincipal ? URL.createObjectURL(fotoPrincipal) : null),
    [fotoPrincipal],
  )
  useEffect(() => {
    return () => {
      if (previaPrincipal) URL.revokeObjectURL(previaPrincipal)
    }
  }, [previaPrincipal])

  const previaImagemSolicitacao = useMemo(
    () =>
      imagemSolicitacao ? URL.createObjectURL(imagemSolicitacao) : null,
    [imagemSolicitacao],
  )
  useEffect(() => {
    return () => {
      if (previaImagemSolicitacao)
        URL.revokeObjectURL(previaImagemSolicitacao)
    }
  }, [previaImagemSolicitacao])

  const previasGaleria = useMemo(
    () => fotosGaleria.map((foto) => URL.createObjectURL(foto)),
    [fotosGaleria],
  )
  useEffect(() => {
    return () => previasGaleria.forEach((url) => URL.revokeObjectURL(url))
  }, [previasGaleria])

  // Fecha os modais com a tecla Escape.
  useEffect(() => {
    if (!cadastroAberto && !solicitacaoAberta && !estabelecimentoSelecionado && !paginaConfianca) return
    function aoTeclar(event) {
      if (event.key !== 'Escape') return
      if (paginaConfianca) {
        setPaginaConfianca(null)
      } else if (solicitacaoAberta) {
        setSolicitacaoAberta(false)
      } else if (cadastroAberto) {
        setCadastroAberto(false)
        setEstabelecimentoEditando(null)
        setCategoriaFormulario('')
        setSubcategoriaFormulario('')
        setLatitudeFormulario('')
        setLongitudeFormulario('')
        setStatusLocalizacaoFormulario({ tipo: 'inativo', mensagem: '' })
        setFotoPrincipal(null)
        setFotosGaleria([])
      } else {
        fecharPerfil()
      }
    }
    document.addEventListener('keydown', aoTeclar)
    return () => document.removeEventListener('keydown', aoTeclar)
  }, [cadastroAberto, solicitacaoAberta, estabelecimentoSelecionado, paginaConfianca])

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
  // copia o link. O botao de WhatsApp ao lado cobre o resto.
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

  // Botão "Usar minha localização atual" do formulário do comerciante.
  async function usarLocalizacaoNoFormulario() {
    setStatusLocalizacaoFormulario({
      tipo: 'buscando',
      mensagem: 'Buscando sua localização…',
    })
    try {
      const localizacao = await obterLocalizacaoAtual()
      setLatitudeFormulario(String(localizacao.latitude))
      setLongitudeFormulario(String(localizacao.longitude))
      setStatusLocalizacaoFormulario({
        tipo: 'ativo',
        mensagem:
          'Localização preenchida. Confira se você está no endereço do comércio antes de salvar.',
      })
    } catch (erro) {
      setStatusLocalizacaoFormulario({ tipo: 'erro', mensagem: erro.message })
    }
  }


  function fecharCadastro() {
    setCadastroAberto(false)
    setEstabelecimentoEditando(null)
    setCategoriaFormulario('')
    setSubcategoriaFormulario('')
    setLatitudeFormulario('')
    setLongitudeFormulario('')
    setStatusLocalizacaoFormulario({ tipo: 'inativo', mensagem: '' })
    setFotoPrincipal(null)
    setFotosGaleria([])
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
    setCepSolicitacao('')
    setImagemSolicitacao(null)
  }

  function escolherImagemSolicitacao(event) {
    const arquivo = event.target.files?.[0] ?? null
    if (!arquivo) {
      setImagemSolicitacao(null)
      return
    }
    const limiteMb = 10
    if (!arquivo.type.startsWith('image/')) {
      event.target.value = ''
      setImagemSolicitacao(null)
      setAvisoSolicitacao(
        'A imagem principal precisa ser um arquivo de imagem (JPG, PNG, WebP ou GIF). Escolha outra imagem, por favor.',
      )
      return
    }
    if (arquivo.size > limiteMb * 1024 * 1024) {
      event.target.value = ''
      setImagemSolicitacao(null)
      setAvisoSolicitacao(
        `Essa imagem é muito grande (mais de ${limiteMb} MB). Escolha uma imagem menor, por favor.`,
      )
      return
    }
    setAvisoSolicitacao('')
    setImagemSolicitacao(arquivo)
  }

  function enviarSolicitacao(event) {
    event.preventDefault()
    const dados = new FormData(event.currentTarget)
    const campos = Object.fromEntries(
      [
        'nome',
        'categoria',
        'rua',
        'numero',
        'complemento',
        'bairro',
        'cep',
        'whatsapp',
        'instagram',
        'horario',
      ].map((nome) => [nome, String(dados.get(nome) ?? '').trim()]),
    )
    // Validação amigável: avisa o que falta sem fechar o formulário
    // nem apagar o que já foi preenchido.
    const obrigatorios = [
      ['nome', 'o nome do negócio'],
      ['categoria', 'a categoria'],
      ['rua', 'a rua do endereço'],
      ['numero', 'o número do endereço (ou S/N, se não tiver número)'],
      ['bairro', 'o bairro'],
      ['cep', 'o CEP'],
      ['whatsapp', 'o WhatsApp do negócio'],
    ]
    const faltando = obrigatorios.find(([nome]) => !campos[nome])
    if (faltando) {
      setAvisoSolicitacao(
        `Falta preencher ${faltando[1]}. Complete esse campo para enviar, por favor.`,
      )
      return
    }
    if (!cepValido(campos.cep)) {
      setAvisoSolicitacao(
        'O CEP precisa ter 8 dígitos, no formato 00000-000. Confira o CEP e tente de novo, por favor.',
      )
      return
    }
    setAvisoSolicitacao('')
    window.open(
      montarLinkSolicitacao(
        { ...campos, temImagem: Boolean(imagemSolicitacao) },
        WHATSAPP_PERTO_DAQUI,
      ),
      '_blank',
      'noopener,noreferrer',
    )
    fecharSolicitacao()
  }

  function abrirEdicao(item) {
    setEstabelecimentoEditando(item)
    setCategoriaFormulario(item.categoria ?? '')
    setSubcategoriaFormulario(item.subcategoria ?? '')
    setLatitudeFormulario(
      item.latitude === null || item.latitude === undefined
        ? ''
        : String(item.latitude),
    )
    setLongitudeFormulario(
      item.longitude === null || item.longitude === undefined
        ? ''
        : String(item.longitude),
    )
    setStatusLocalizacaoFormulario({ tipo: 'inativo', mensagem: '' })
    setFotoPrincipal(null)
    setFotosGaleria([])
    fecharPerfil()
    setCadastroAberto(true)
  }

  const estabelecimentosVitrine = useMemo(() => {
    // Mi Glow Nails abre a vitrine com a arte real dela (1600×1200).
    const destaqueMiGlow = listaEstabelecimentos
      .filter((item) => String(item.id) === miGlowNails.id)
      .map((item) => ({
        ...item,
        imagemSrc:
          (item.imagemId && imagensCarregadas[item.imagemId]) ||
          item.imagem ||
          imagemDestaqueMiGlow,
        demonstracao: false,
      }))

    // Depois, comércios com foto real cadastrada (até 2, para a
    // vitrine não passar de 8 com os destaques de demonstração).
    const comFotoReal = listaEstabelecimentos
      .filter((item) => String(item.id) !== miGlowNails.id)
      .map((item) => {
        const fotoPrincipal = item.imagemId
          ? imagensCarregadas[item.imagemId]
          : null

        const fotoGaleria = (item.galeriaIds ?? [])
          .map((id) => imagensCarregadas[id])
          .find(Boolean)

        const imagemSrc =
          fotoPrincipal ||
          fotoGaleria ||
          item.imagem ||
          (item.galeria ?? []).find(Boolean)

        const prioridade = fotoPrincipal ? 3 : fotoGaleria ? 2 : 1

        return { ...item, imagemSrc, prioridade, demonstracao: false }
      })
      .filter((item) => item.imagemSrc)
      .sort((a, b) => b.prioridade - a.prioridade)
      .slice(0, 2)

    // Depois os 5 destaques de demonstração (comércios reais
    // importados, imagem ilustrativa da categoria), para a vitrine
    // rotacionar mesmo sem nenhuma foto cadastrada ainda.
    const idsComFotoReal = new Set(comFotoReal.map((item) => String(item.id)))
    const demonstracao = idsDestaquesDemonstracao
      .map((id) =>
        listaEstabelecimentos.find((item) => String(item.id) === id),
      )
      .filter((item) => item && !idsComFotoReal.has(String(item.id)))
      .map((item) => ({
        ...item,
        imagemSrc: imagemIlustrativa(item, 1600),
        demonstracao: true,
      }))

    return [...destaqueMiGlow, ...comFotoReal, ...demonstracao]
  }, [listaEstabelecimentos, imagensCarregadas])

  const estabelecimentoVitrine =
    estabelecimentosVitrine.length > 0
      ? estabelecimentosVitrine[indiceVitrine % estabelecimentosVitrine.length]
      : null

  useEffect(() => {
    if (estabelecimentosVitrine.length < 2) return

    const intervalo = setInterval(() => {
      setIndiceVitrine((atual) => (atual + 1) % estabelecimentosVitrine.length)
    }, 5000)

    return () => clearInterval(intervalo)
  }, [estabelecimentosVitrine.length])
  function alternarFavorito(id) {
    setFavoritos((atuais) =>
      atuais.includes(id)
        ? atuais.filter((item) => item !== id)
        : [...atuais, id],
    )
  }

  async function cadastrarEstabelecimento(event) {
    event.preventDefault()

    // Latitude/longitude são opcionais, mas precisam vir juntas e
    // dentro das faixas válidas. Sem coordenadas o comércio continua
    // aparecendo na busca, só não entra no "Perto de mim" com raio.
    const latitudeTexto = latitudeFormulario.trim()
    const longitudeTexto = longitudeFormulario.trim()
    let latitude = null
    let longitude = null
    if (latitudeTexto !== '' || longitudeTexto !== '') {
      latitude = converterCoordenada(latitudeTexto)
      longitude = converterCoordenada(longitudeTexto)
      if (latitudeTexto === '' || longitudeTexto === '') {
        setStatusLocalizacaoFormulario({
          tipo: 'erro',
          mensagem:
            'Preencha latitude e longitude juntas, ou deixe as duas vazias.',
        })
        return
      }
      if (!coordenadasValidas(latitude, longitude)) {
        setStatusLocalizacaoFormulario({
          tipo: 'erro',
          mensagem:
            'Coordenadas inválidas. A latitude deve estar entre -90 e 90 e a longitude entre -180 e 180. Exemplo de Russas: latitude -4.9397, longitude -37.9750.',
        })
        return
      }
    }

    try {
      const formulario = event.currentTarget
      const dados = new FormData(formulario)

      const telefoneDigitado = dados.get('telefone').replace(/\D/g, '')
      const telefone = telefoneDigitado
        ? (telefoneDigitado.startsWith('55') ? telefoneDigitado : `55${telefoneDigitado}`)
        : ''

      const id = estabelecimentoEditando?.id ?? `local-${Date.now()}`
      const fotoPrincipalArquivo = dados.get('imagemArquivo')
      const arquivosGaleria = Array.from(dados.getAll('galeriaArquivos'))
        .filter((arquivo) => arquivo instanceof File && arquivo.size > 0)

      let imagemId = estabelecimentoEditando?.imagemId ?? null
      let galeriaIds = estabelecimentoEditando?.galeriaIds ?? []

      if (fotoPrincipalArquivo instanceof File && fotoPrincipalArquivo.size > 0) {
        imagemId = `${id}-principal-${Date.now()}`
        await salvarImagem(imagemId, fotoPrincipalArquivo)
      }

      for (const arquivo of arquivosGaleria) {
        const imagemGaleriaId = `${id}-galeria-${Date.now()}-${Math.random().toString(36).slice(2)}`
        await salvarImagem(imagemGaleriaId, arquivo)
        galeriaIds = [...galeriaIds, imagemGaleriaId]
      }

      const informacoes = {
        nome: dados.get('nome').trim(),
        categoria: dados.get('categoria'),
        subcategoria: dados.get('subcategoria'),
        descricao: dados.get('descricao').trim(),
        bairro: dados.get('bairro').trim(),
        local: dados.get('local').trim(),
        endereco: dados.get('endereco').trim(),
        horario: dados.get('horario').trim(),
        telefone,
        latitude,
        longitude,
        instagram: dados.get('instagram').trim(),
        site: dados.get('site').trim(),
        facebook: dados.get('facebook').trim(),
        tiktok: dados.get('tiktok').trim(),
        imagemId,
        galeriaIds,
        galeria: estabelecimentoEditando?.galeria ?? [],
        imagem: estabelecimentoEditando?.imagem ?? '',
      }

      if (estabelecimentoEditando) {
        // Edição (inclusive de comércio importado) vira um registro
        // local por cima da base; a base importada continua no código.
        const editado = { ...estabelecimentoEditando, ...informacoes }
        setRegistrosLocais((atuais) => [
          editado,
          ...atuais.filter((item) => String(item.id) !== String(id)),
        ])
      } else {
        const novoEstabelecimento = {
          id,
          ...informacoes,
          nota: 'Novo',
          destaque: 'Novo estabelecimento',
        }

        setRegistrosLocais((atuais) => [novoEstabelecimento, ...atuais])
      }

      fecharCadastro()
    } catch (erro) {
      console.error('Erro ao salvar imagens:', erro)
      alert('Não foi possível salvar as imagens. Tente novamente.')
    }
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
          <a href="#explorar" onClick={() => setMenuAberto(false)}>Explorar</a>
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

      <section className="anuncios-destaque" aria-label="Anúncios demonstrativos">
        <div className="anuncios-container">
          <div className="anuncio-imagem">
            <img
              src={anuncios[indiceAnuncio].imagem}
              alt={anuncios[indiceAnuncio].titulo}
              width="1136"
              height="100"
              decoding="async"
            />
          </div>
        </div>

        <div className="anuncio-controles">
          <button
            type="button"
            className="anuncio-seta"
            aria-label="Anúncio anterior"
            onClick={() => setIndiceAnuncio((atual) => (atual - 1 + anuncios.length) % anuncios.length)}
          >
            ‹
          </button>

          {anuncios.map((anuncio, indice) => (
            <button
              key={anuncio.id}
              type="button"
              className={`anuncio-indicador ${indice === indiceAnuncio ? 'ativo' : ''}`}
              aria-label={`Mostrar anúncio ${indice + 1}`}
              aria-current={indice === indiceAnuncio ? 'true' : undefined}
              onClick={() => setIndiceAnuncio(indice)}
            />
          ))}

          <button
            type="button"
            className="anuncio-seta"
            aria-label="Próximo anúncio"
            onClick={() => setIndiceAnuncio((atual) => (atual + 1) % anuncios.length)}
          >
            ›
          </button>
        </div>
      </section>
      </div>

      <main id="inicio">
        <section className="hero">
          <div className="hero-conteudo">
            <div className="etiqueta-hero">
              <Sparkles size={15} />
              <span>Descubra o melhor da sua região</span>
            </div>

            <h1>
              Sua cidade tem
              <br />
              muito mais <span>perto.</span>
            </h1>

            <p className="hero-descricao">
              Encontre lugares incríveis, descubra novos negócios
              e valorize quem faz parte da sua cidade.
            </p>

            <form
              className="busca-principal"
              onSubmit={(event) => {
                // Enter no campo faz o mesmo que clicar em "Buscar":
                // aplica a busca (já filtrada ao digitar) e rola até
                // os resultados, sem recarregar a página.
                event.preventDefault()
                document.getElementById('explorar')?.scrollIntoView({
                  behavior: 'smooth',
                })
              }}
            >
              <Search size={21} />
              <input
                type="search"
                placeholder="O que você está procurando?"
                value={busca}
                onChange={(event) => setBusca(event.target.value)}
              />
              <button type="submit">
                Buscar <ArrowRight size={17} />
              </button>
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

          <div className="hero-visual">
            <button
              type="button"
              className="hero-vitrine-imagem"
              onClick={() => estabelecimentoVitrine && abrirPerfil(estabelecimentoVitrine, 'vitrine')}
              aria-label={estabelecimentoVitrine ? `Ver perfil de ${estabelecimentoVitrine.nome}` : "Conheça os estabelecimentos da sua cidade"}
            >
              <img
                src={estabelecimentoVitrine?.imagemSrc || "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=1600"}
                alt={estabelecimentoVitrine ? estabelecimentoVitrine.nome : "Ambiente de estabelecimento local"}
                width="1600"
                height="1200"
                decoding="async"
              />
            </button>

            {/* Na arte da Mi Glow o nome já vem na imagem; o cartão
                flutuante só cobriria o "Agende seu horário" dela. */}
            {String(estabelecimentoVitrine?.id) !== miGlowNails.id && (
              <div className="cartao-flutuante">
                <span className="flutuante-icone"><MapPinned size={20} /></span>
                <div>
                  <strong>{estabelecimentoVitrine?.nome || "Explore sua cidade"}</strong>
                  <span>{estabelecimentoVitrine?.categoria || "Boas descobertas começam perto."}</span>
                </div>
                <ArrowUpRight size={20} />
              </div>
            )}

            <div className="hero-selo">
              <Sparkles size={15} />{' '}
              {estabelecimentoVitrine?.demonstracao
                ? 'Destaque de demonstração'
                : estabelecimentoVitrine?.destaque
                  ? estabelecimentoVitrine.destaque
                  : estabelecimentoVitrine
                    ? 'Negócio local'
                    : 'Feito para conectar'}
            </div>

            {estabelecimentoVitrine?.demonstracao && (
              <span className="selo-imagem-ilustrativa selo-ilustrativa-vitrine">
                Imagem ilustrativa
              </span>
            )}

            {estabelecimentosVitrine.length > 1 && (
              <>
                <button
                  type="button"
                  className="vitrine-seta vitrine-anterior"
                  onClick={() => setIndiceVitrine((atual) => (atual - 1 + estabelecimentosVitrine.length) % estabelecimentosVitrine.length)}
                  aria-label="Estabelecimento anterior"
                >
                  ‹
                </button>
                <button
                  type="button"
                  className="vitrine-seta vitrine-proximo"
                  onClick={() => setIndiceVitrine((atual) => (atual + 1) % estabelecimentosVitrine.length)}
                  aria-label="Próximo estabelecimento"
                >
                  ›
                </button>
                <div className="vitrine-indicadores">
                  {estabelecimentosVitrine.map((item, indice) => (
                    <button
                      key={item.id}
                      type="button"
                      className={indice === indiceVitrine ? "vitrine-indicador ativo" : "vitrine-indicador"}
                      onClick={() => setIndiceVitrine(indice)}
                      aria-label={`Mostrar ${item.nome}`}
                    />
                  ))}
                </div>
              </>
            )}
          </div>
        </section>

        <section className="explorar" id="explorar">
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
                    Só some quem tem horário cadastrado e está fechado
                    agora. Quem ainda não informou o horário continua
                    aparecendo, marcado como “horário não informado”.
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
              <article className="card-estabelecimento" key={item.id}>
                <div className="card-foto">
                  <FotoEstabelecimento
                    item={item}
                    imagensCarregadas={imagensCarregadas}
                    className="card-foto-imagem"
                  />
                  {item.destaque && (
                    <span className="selo-card">{item.destaque}</span>
                  )}
                  <button
                    className={`favorito ${favoritos.includes(item.id) ? 'favorito-ativo' : ''}`}
                    onClick={() => alternarFavorito(item.id)}
                    aria-label={favoritos.includes(item.id) ? `Remover ${item.nome} dos favoritos` : `Adicionar ${item.nome} aos favoritos`}
                    aria-pressed={favoritos.includes(item.id)}
                  >
                    <Heart size={19} fill={favoritos.includes(item.id) ? 'currentColor' : 'none'} />
                  </button>
                </div>

                <div className="card-info">
                  <div className="card-categoria">
                    {item.categoria}
                    {item.subcategoria && ` • ${item.subcategoria}`}
                  </div>
                  <div className="card-titulo-linha">
                    <h4>{item.nome}</h4>
                    {item.nota && (
                      <span className="nota">
                        {parseFloat(item.nota) > 0 && (
                          <Star size={14} fill="currentColor" />
                        )}{' '}
                        {item.nota}
                      </span>
                    )}
                  </div>
                  <p>{descricaoExibida(item)}</p>
                  {somenteAbertosAgora &&
                    (item.statusAberto === true ? (
                      <span className="card-aberto-agora">
                        <Clock size={14} /> Aberto agora
                      </span>
                    ) : (
                      <span className="card-sem-localizacao">
                        Horário não informado
                      </span>
                    ))}
                  {localizacaoUsuario &&
                    (item.distancia !== null ? (
                      <span className="card-distancia">
                        <Navigation size={14} /> {formatarDistancia(item.distancia)}
                      </span>
                    ) : (
                      <span className="card-sem-localizacao">
                        Sem localização cadastrada
                      </span>
                    ))}
                  <div className="card-rodape">
                    <a
                      className="card-endereco-link"
                      href={linkComoChegar(item, localizacaoUsuario)}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Como chegar em ${item.nome} pelo Google Maps`}
                      onClick={(event) => {
                        event.stopPropagation()
                        registrarEvento('clique_como_chegar', {
                          negocio_id: String(item.id),
                          negocio_nome: item.nome,
                          origem: 'card',
                        })
                      }}
                    >
                      <MapPin size={15} />
                      {item.bairro ? `${item.bairro}, Russas` : item.local}
                    </a>
                    <button aria-label={`Ver ${item.nome}`} onClick={() => abrirPerfil(item, 'card')}><ArrowUpRight size={19} /></button>
                  </div>
                </div>
              </article>
            ))}
            {resultados.length === 0 && (
              <div className="sem-resultados">
                <p>
                  {somenteFavoritos && favoritos.length === 0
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
                Preencha rapidinho: ao enviar, abre o WhatsApp com seus dados
                e o endereço completo prontos. Depois é só anexar a imagem
                principal/logo do negócio na conversa. Seu perfil é
                publicado para todos verem.
              </p>
              <form className="formulario-estabelecimento" onSubmit={enviarSolicitacao} noValidate>
                <label>Nome do negócio
                  <input name="nome" required maxLength="80" placeholder="Ex.: Borracharia do Zé" />
                </label>
                <label>Categoria
                  <select name="categoria" required defaultValue="">
                    <option value="">Selecione uma categoria</option>
                    {categorias.filter((categoria) => categoria.nome !== 'Todos').map((categoria) => (
                      <option key={categoria.nome} value={categoria.nome}>{categoria.nome}</option>
                    ))}
                  </select>
                </label>
                <label>Rua
                  <input name="rua" required maxLength="100" placeholder="Ex.: Rua Coronel José Saboia" autoComplete="street-address" />
                </label>
                <div className="formulario-linha formulario-linha-numero">
                  <label>Número
                    <input name="numero" required maxLength="20" placeholder="Ex.: 123 ou S/N" />
                  </label>
                  <label>Complemento (opcional)
                    <input name="complemento" maxLength="80" placeholder="Ex.: Sala 2, em frente à praça" />
                  </label>
                </div>
                <div className="formulario-linha">
                  <label>Bairro
                    <input name="bairro" required maxLength="60" placeholder="Ex.: Centro" />
                  </label>
                  <label>CEP
                    <input
                      name="cep"
                      required
                      inputMode="numeric"
                      autoComplete="postal-code"
                      maxLength="9"
                      placeholder="00000-000"
                      value={cepSolicitacao}
                      onChange={(event) =>
                        setCepSolicitacao(formatarCep(event.target.value))
                      }
                    />
                  </label>
                </div>
                <p className="ajuda-campo">Cidade: Russas — CE</p>
                <label>WhatsApp do negócio
                  <input name="whatsapp" required inputMode="tel" maxLength="20" placeholder="Ex.: (88) 99999-9999" />
                </label>
                <label>Instagram (opcional)
                  <input name="instagram" maxLength="60" placeholder="Ex.: @meunegocio" />
                </label>
                <label>Horário de funcionamento (opcional)
                  <input name="horario" maxLength="80" placeholder="Ex.: Seg a sáb, 8h às 18h" />
                </label>
                <label>Imagem principal / logo do negócio
                  <input
                    name="imagemPrincipal"
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    onChange={escolherImagemSolicitacao}
                  />
                  <span className="ajuda-campo">
                    Escolha a imagem para ver a prévia aqui. Ao enviar, o
                    WhatsApp abre com seus dados: anexe essa mesma imagem na
                    conversa, logo depois da mensagem.
                  </span>
                  {previaImagemSolicitacao && (
                    <span className="previa-imagem-solicitacao">
                      <img
                        src={previaImagemSolicitacao}
                        alt="Prévia da imagem principal/logo do negócio"
                      />
                      <span>{imagemSolicitacao?.name}</span>
                    </span>
                  )}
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

      {cadastroAberto && (
        <div className="modal-fundo" onClick={fecharCadastro}>
          <section
            className="modal-detalhes formulario-cadastro"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              className="modal-fechar"
              type="button"
              onClick={fecharCadastro}
              aria-label="Fechar cadastro"
            >
              ×
            </button>

            <div className="modal-conteudo">
              <span className="card-categoria">DIVULGUE SEU NEGÓCIO</span>
              <h2>{estabelecimentoEditando ? "Editar estabelecimento" : "Cadastre seu estabelecimento"}</h2>
              <p>{estabelecimentoEditando ? "Atualize as informações do seu negócio." : "Preencha as informações para apresentar seu negócio na plataforma."}</p>

              <form
                key={estabelecimentoEditando?.id ?? 'novo'}
                className="formulario-estabelecimento"
                onSubmit={cadastrarEstabelecimento}
              >
                <label>Nome do estabelecimento
                  <input name="nome" required maxLength="80" defaultValue={estabelecimentoEditando?.nome ?? ""} placeholder="Ex.: Restaurante Central" />
                </label>

                <label>Categoria
                  <select
                    name="categoria"
                    required
                    value={categoriaFormulario}
                    onChange={(event) => {
                      setCategoriaFormulario(event.target.value)
                      setSubcategoriaFormulario('')
                    }}
                  >
                    <option value="">Selecione uma categoria</option>
                    {categorias.filter((categoria) => categoria.nome !== 'Todos').map((categoria) => (
                      <option key={categoria.nome} value={categoria.nome}>
                        {categoria.nome}
                      </option>
                    ))}
                  </select>
                </label>

                <label>Tipo de negócio
                  <select
                    name="subcategoria"
                    value={subcategoriaFormulario}
                    onChange={(event) => setSubcategoriaFormulario(event.target.value)}
                    disabled={!categoriaFormulario}
                  >
                    <option value="">Sem tipo definido</option>
                    {(subcategoriasPorCategoria[categoriaFormulario] ?? []).map((subcategoria) => (
                      <option key={subcategoria} value={subcategoria}>
                        {subcategoria}
                      </option>
                    ))}
                  </select>
                </label>

                <label>Descrição
                  <textarea name="descricao" maxLength="300" defaultValue={estabelecimentoEditando?.descricao ?? ""} placeholder="Conte um pouco sobre seu negócio." />
                </label>

                <label>Bairro
                  <input name="bairro" defaultValue={estabelecimentoEditando?.bairro ?? ""} placeholder="Ex.: Centro" />
                </label>

                <label>Localização
                  <input name="local" required defaultValue={estabelecimentoEditando?.local ?? ""} placeholder="Ex.: Centro, Russas" />
                </label>

                <label>Endereço completo
                  <input name="endereco" defaultValue={estabelecimentoEditando?.endereco ?? ""} placeholder="Rua, número e bairro" />
                </label>

                <div className="secao-localizacao-mapa">
                  <span className="titulo-localizacao-mapa">
                    Localização no mapa (opcional, mas recomendado)
                  </span>
                  <p className="ajuda-localizacao-mapa">
                    Com latitude e longitude, seu comércio aparece na busca
                    “Perto de mim” e no botão “Como chegar”. O jeito mais
                    fácil: estando no endereço do comércio, toque no botão
                    abaixo.
                  </p>
                  <button
                    type="button"
                    className="botao-usar-localizacao"
                    disabled={statusLocalizacaoFormulario.tipo === 'buscando'}
                    onClick={usarLocalizacaoNoFormulario}
                  >
                    <LocateFixed size={16} />
                    {statusLocalizacaoFormulario.tipo === 'buscando'
                      ? 'Buscando localização…'
                      : 'Usar minha localização atual'}
                  </button>
                  <div className="campos-coordenadas">
                    <label>Latitude
                      <input
                        name="latitude"
                        type="number"
                        inputMode="decimal"
                        step="any"
                        min="-90"
                        max="90"
                        value={latitudeFormulario}
                        onChange={(event) =>
                          setLatitudeFormulario(event.target.value)
                        }
                        placeholder="Ex.: -4.9397"
                      />
                    </label>
                    <label>Longitude
                      <input
                        name="longitude"
                        type="number"
                        inputMode="decimal"
                        step="any"
                        min="-180"
                        max="180"
                        value={longitudeFormulario}
                        onChange={(event) =>
                          setLongitudeFormulario(event.target.value)
                        }
                        placeholder="Ex.: -37.9750"
                      />
                    </label>
                  </div>
                  {statusLocalizacaoFormulario.mensagem && (
                    <p
                      className={`status-localizacao-formulario status-localizacao-${statusLocalizacaoFormulario.tipo}`}
                      aria-live="polite"
                      role={
                        statusLocalizacaoFormulario.tipo === 'erro'
                          ? 'alert'
                          : undefined
                      }
                    >
                      {statusLocalizacaoFormulario.mensagem}
                    </p>
                  )}
                </div>

                <label>Horário de funcionamento
                  <input name="horario" defaultValue={estabelecimentoEditando?.horario ?? ""} placeholder="Ex.: Segunda a sábado, 8h às 18h" />
                </label>

                <label>WhatsApp com DDD
                  <input name="telefone" type="tel" defaultValue={estabelecimentoEditando?.telefone ?? ""} placeholder="Ex.: DDD + número, com ou sem 55" />
                </label>

                <label>Foto principal do estabelecimento
                  <input
                    name="imagemArquivo"
                    type="file"
                    accept="image/*"
                    onChange={(event) => setFotoPrincipal(event.target.files[0] ?? null)}
                  />
                  {previaPrincipal && (
                    <img
                      src={previaPrincipal}
                      alt="Prévia da foto principal"
                      className="previa-imagem"
                    />
                  )}
                </label>

                <div className="secao-presenca-digital">
                  <span className="titulo-presenca-digital">Presença digital</span>

                  <label>Instagram
                    <input name="instagram" type="url" defaultValue={estabelecimentoEditando?.instagram ?? ""} placeholder="Link do Instagram" />
                  </label>

                  <label>Site
                    <input name="site" type="url" defaultValue={estabelecimentoEditando?.site ?? ""} placeholder="Site do estabelecimento" />
                  </label>

                  <label>Facebook
                    <input name="facebook" type="url" defaultValue={estabelecimentoEditando?.facebook ?? ""} placeholder="Link do Facebook" />
                  </label>

                  <label>TikTok
                    <input name="tiktok" type="url" defaultValue={estabelecimentoEditando?.tiktok ?? ""} placeholder="Link do TikTok" />
                  </label>

                  <label>Fotos adicionais do estabelecimento
                    <input
                      name="galeriaArquivos"
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={(event) => setFotosGaleria(Array.from(event.target.files))}
                    />
                    {previasGaleria.length > 0 && (
                      <div className="previa-galeria">
                        {previasGaleria.map((url, indice) => (
                          <img
                            key={url}
                            src={url}
                            alt={`Prévia da foto ${indice + 1}`}
                            className="previa-imagem"
                          />
                        ))}
                      </div>
                    )}
                  </label>
                </div>

                <button className="botao-cancelar-formulario" type="button" onClick={fecharCadastro}>
                  Cancelar
                </button>
                <button className="modal-whatsapp" type="submit">
                  {estabelecimentoEditando ? "Salvar alterações" : "Cadastrar estabelecimento"}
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

            <FotoEstabelecimento
              item={estabelecimentoSelecionado}
              imagensCarregadas={imagensCarregadas}
              className="modal-imagem"
            />

            <div className="modal-conteudo">
              <span className="card-categoria">
                {estabelecimentoSelecionado.categoria}
                {estabelecimentoSelecionado.subcategoria && ` • ${estabelecimentoSelecionado.subcategoria}`}
              </span>

              <h2>{estabelecimentoSelecionado.nome}</h2>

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

              {((estabelecimentoSelecionado.galeria ?? []).length > 0 ||
                (estabelecimentoSelecionado.galeriaIds ?? []).length > 0) && (
                <div className="modal-galeria">
                  <h3>Fotos do estabelecimento</h3>
                  <div className="modal-galeria-imagens">
                    {[
                      ...(estabelecimentoSelecionado.galeria ?? []).map((foto, indice) => ({
                        chave: `link-${indice}`,
                        url: foto,
                      })),
                      ...(estabelecimentoSelecionado.galeriaIds ?? []).map((id) => ({
                        chave: id,
                        url: imagensCarregadas[id],
                      })),
                    ].filter((foto) => foto.url).map((foto, indice) => (
                      <img
                        key={foto.chave}
                        src={foto.url}
                        alt={`Foto ${indice + 1} de ${estabelecimentoSelecionado.nome}`}
                      />
                    ))}
                  </div>
                </div>
              )}
<button
                className="botao-editar-icone"
                type="button"
                title="Editar informações"
                aria-label="Editar informações"
                onClick={() => abrirEdicao(estabelecimentoSelecionado)}
              >
                <Pencil size={16} />
              </button>

              <div className="modal-compartilhar">
                <button
                  type="button"
                  className="botao-compartilhar"
                  onClick={() => compartilharPerfil(estabelecimentoSelecionado)}
                >
                  <Share2 size={17} /> Compartilhar perfil
                </button>
                <a
                  className="botao-compartilhar botao-compartilhar-whatsapp"
                  href={`https://wa.me/?text=${encodeURIComponent(`Olha o ${estabelecimentoSelecionado.nome} no PertoDaqui, o guia de comércios de Russas: ${linkDoPerfil(estabelecimentoSelecionado)}`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() =>
                    registrarEvento('perfil_compartilhado', {
                      negocio_id: String(estabelecimentoSelecionado.id),
                      negocio_nome: estabelecimentoSelecionado.nome,
                      metodo: 'whatsapp',
                    })
                  }
                >
                  <MessageCircle size={17} /> Enviar no WhatsApp
                </a>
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
                  target="_blank"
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
                    'erro',
                    WHATSAPP_PERTO_DAQUI,
                    window.location.href,
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() =>
                    registrarEvento('clique_avisar_erro', {
                      negocio_id: String(estabelecimentoSelecionado.id),
                      negocio_nome: estabelecimentoSelecionado.nome,
                    })
                  }
                >
                  <Flag size={16} /> Avisar informação errada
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

              {estabelecimentoSelecionado.telefone ? (
                <a
                  className="modal-whatsapp"
                  href={`https://wa.me/${estabelecimentoSelecionado.telefone.replace(/\D/g, '')}?text=${encodeURIComponent(`Olá! Encontrei ${estabelecimentoSelecionado.nome} no PertoDaqui e gostaria de mais informações.`)}`}
                  target="_blank"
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
                    corrigir uma informação ou pedir a remoção de um
                    perfil, chame no WhatsApp. É por lá que a gente
                    resolve, sem cadastro e sem senha nesta fase.
                  </p>
                  <a
                    className="modal-whatsapp"
                    href={montarLinkWhatsApp(
                      WHATSAPP_PERTO_DAQUI,
                      'Olá! Quero falar com o PertoDaqui.',
                    )}
                    target="_blank"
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
                    <strong>Favoritos e edições locais.</strong> Favoritos
                    e ajustes feitos neste aparelho ficam salvos só no
                    seu navegador.
                  </p>
                  <p>
                    <strong>Correção e remoção.</strong> Se você é dono de
                    um negócio e quer corrigir ou remover o perfil, ou se
                    encontrou uma informação errada, chame no WhatsApp
                    pelo botão “Contato” aqui embaixo ou pelos botões no
                    próprio perfil. A gente corrige ou remove.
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
                    Imagens marcadas como “Imagem ilustrativa” são só para
                    ilustrar o ramo e não são a foto real do lugar.
                    Destaques marcados como “Destaque de demonstração”
                    são exemplos de como a vitrine funciona.
                  </p>
                  <p>
                    Se você é dono de um negócio, pode reivindicar e
                    completar seu perfil pelo botão “Sou o dono deste
                    negócio” no perfil, ou pedir correção e remoção pelo
                    WhatsApp. Informações falsas ou de negócio que não é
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
    'Açaíteria', 'Bar', 'Marmitaria', 'Frigorífico e carnes'
  ],
  'Comércio': [
    'Loja de roupas', 'Loja de calçados', 'Mercado',
    'Mercearia', 'Eletrônicos', 'Móveis', 'Cosméticos',
    'Papelaria', 'Material esportivo', 'Brinquedos', 'Presentes',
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
    'Nutrição', 'Laboratório'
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
    'Móveis planejados', 'Pintura', 'Vidraçaria', 'Metalúrgica',
    'Gás de cozinha', 'Energia solar', 'Produtos de limpeza'
  ],
  'Automotivo': [
    'Oficina mecânica', 'Lava-jato', 'Autopeças',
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

































