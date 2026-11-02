import { useEffect, useMemo, useState } from 'react'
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
} from 'lucide-react'
import './App.css'
import { salvarImagem, buscarImagem } from './imageStorage'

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

const estabelecimentos = [
  {
    id: 1,
    nome: 'Sabor da Praça',
    categoria: 'Restaurantes',
    descricao: 'Comida regional preparada com carinho e ingredientes frescos.',
    local: 'Centro, Russas',
    endereco: 'Endereço a cadastrar',
    horario: 'Horário de funcionamento a cadastrar',
    telefone: '',
    nota: '4.9',
    imagem: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=900',
    destaque: 'Popular na cidade',
  },
  {
    id: 2,
    nome: 'Café & Prosa',
    categoria: 'Cafeterias',
    descricao: 'Um lugar aconchegante para aproveitar bons cafés e conversas.',
    local: 'Centro, Russas',
    nota: '4.8',
    imagem: 'https://images.unsplash.com/photo-1445116572660-236099ec97a0?w=900',
    destaque: 'Vale conhecer',
  },
  {
    id: 3,
    nome: 'Essência Boutique',
    categoria: 'Lojas',
    descricao: 'Moda, estilo e novidades para diferentes momentos.',
    local: 'Russas, CE',
    nota: '4.7',
    imagem: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=900',
    destaque: 'Novidade',
  },
]

function App() {
  const [listaEstabelecimentos, setListaEstabelecimentos] = useState(() => {
    try {
      const dadosSalvos = localStorage.getItem('pertodaqui-estabelecimentos')
      return dadosSalvos ? JSON.parse(dadosSalvos) : estabelecimentos
    } catch {
      return estabelecimentos
    }
  })
  const [busca, setBusca] = useState('')
  const [categoriaSelecionada, setCategoriaSelecionada] = useState('Todos')
  const [subcategoriaSelecionada, setSubcategoriaSelecionada] = useState('')
  const [categoriaFormulario, setCategoriaFormulario] = useState('')
  const [subcategoriaFormulario, setSubcategoriaFormulario] = useState('')
  const [favoritos, setFavoritos] = useState([])
  const [estabelecimentoSelecionado, setEstabelecimentoSelecionado] = useState(null)
  const [cadastroAberto, setCadastroAberto] = useState(false)
  const [estabelecimentoEditando, setEstabelecimentoEditando] = useState(null)
  const [fotoPrincipal, setFotoPrincipal] = useState(null)
  const [fotosGaleria, setFotosGaleria] = useState([])
  const [imagensCarregadas, setImagensCarregadas] = useState({})
  const [indiceVitrine, setIndiceVitrine] = useState(0)
  const [indiceAnuncio, setIndiceAnuncio] = useState(0)

  const anuncios = [
    {
      id: 1,
      titulo: 'Seu negócio merece ser encontrado',
      descricao: 'Divulgue sua empresa e fique mais perto de quem procura seus serviços.',
      imagem: 'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=900',
    },
    {
      id: 2,
      titulo: 'Descubra novos sabores na cidade',
      descricao: 'Conheça lugares especiais e encontre novas experiências perto de você.',
      imagem: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=900',
    },
    {
      id: 3,
      titulo: 'Valorize os negócios locais',
      descricao: 'Encontre lojas, profissionais e serviços que fazem parte da sua região.',
      imagem: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=900',
    },
  ]

  useEffect(() => {
    const intervalo = setInterval(() => {
      setIndiceAnuncio((atual) => (atual + 1) % anuncios.length)
    }, 4000)

    return () => clearInterval(intervalo)
  }, [])

  useEffect(() => {
    localStorage.setItem(
      'pertodaqui-estabelecimentos',
      JSON.stringify(listaEstabelecimentos)
    )
  }, [listaEstabelecimentos])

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

  const resultados = useMemo(() => {
    return listaEstabelecimentos.filter((item) => {
      const correspondeBusca =
        `${item.nome} ${item.categoria} ${item.subcategoria ?? ''} ${item.descricao}`
          .toLowerCase()
          .includes(busca.toLowerCase())

      const correspondeCategoria =
        categoriaSelecionada === 'Todos' ||
        item.categoria === categoriaSelecionada

      const correspondeSubcategoria =
        !subcategoriaSelecionada ||
        item.subcategoria === subcategoriaSelecionada

      return correspondeBusca && correspondeCategoria && correspondeSubcategoria
    })
  }, [listaEstabelecimentos, busca, categoriaSelecionada, subcategoriaSelecionada])

  const estabelecimentosVitrine = useMemo(() => {
    return listaEstabelecimentos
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

        return { ...item, imagemSrc, prioridade }
      })
      .filter((item) => item.imagemSrc)
      .sort((a, b) => b.prioridade - a.prioridade)
  }, [listaEstabelecimentos, imagensCarregadas])

  const estabelecimentoVitrine =
    estabelecimentosVitrine[indiceVitrine] ?? null

  useEffect(() => {
    if (estabelecimentosVitrine.length < 2) return

    const intervalo = setInterval(() => {
      setIndiceVitrine((atual) => (atual + 1) % estabelecimentosVitrine.length)
    }, 4000)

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

    try {
      const formulario = event.currentTarget
      const dados = new FormData(formulario)

      const telefoneDigitado = dados.get('telefone').replace(/\D/g, '')
      const telefone = telefoneDigitado
        ? (telefoneDigitado.startsWith('55') ? telefoneDigitado : `55${telefoneDigitado}`)
        : ''

      const id = estabelecimentoEditando?.id ?? Date.now()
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
        local: dados.get('local').trim(),
        endereco: dados.get('endereco').trim(),
        horario: dados.get('horario').trim(),
        telefone,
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
        setListaEstabelecimentos((atuais) =>
          atuais.map((item) =>
            item.id === estabelecimentoEditando.id
              ? { ...item, ...informacoes }
              : item,
          ),
        )
      } else {
        const novoEstabelecimento = {
          id,
          ...informacoes,
          nota: 'Novo',
          destaque: 'Novo estabelecimento',
        }

        setListaEstabelecimentos((atuais) => [...atuais, novoEstabelecimento])
      }

      setFotoPrincipal(null)
      setFotosGaleria([])
      setCadastroAberto(false)
      setEstabelecimentoEditando(null)
    } catch (erro) {
      console.error('Erro ao salvar imagens:', erro)
      alert('Não foi possível salvar as imagens. Tente novamente.')
    }
  }
  return (
    <div className="site">
      <header className="topbar">
        <a className="marca" href="#inicio">
          <span className="marca-simbolo"><MapPin size={23} /></span>
          <span>Perto<span className="marca-destaque">Daqui</span></span>
        </a>

        <nav className="navegacao">
          <a className="nav-ativo" href="#inicio">Início</a>
          <a href="#explorar">Explorar</a>
          <a href="#sobre">Sobre nós</a>
        </nav>

        <div className="acoes-topo">
          <button className="botao-anunciar" onClick={() => setCadastroAberto(true)}>
            <Store size={17} />
            Divulgar meu negócio
          </button>
          <button className="botao-menu" aria-label="Abrir menu">
            <Menu size={22} />
          </button>
        </div>
      </header>

      <section className="anuncios-destaque" aria-label="Anúncios demonstrativos">
        <div className="anuncios-container">

          <div className="anuncio-imagem">
            <img
              src={anuncios[indiceAnuncio].imagem}
              alt={anuncios[indiceAnuncio].titulo}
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

            <div className="busca-principal">
              <Search size={21} />
              <input
                type="search"
                placeholder="O que você está procurando?"
                value={busca}
                onChange={(event) => setBusca(event.target.value)}
              />
              <button
                onClick={() =>
                  document.getElementById('explorar')?.scrollIntoView({
                    behavior: 'smooth',
                  })
                }
              >
                Buscar <ArrowRight size={17} />
              </button>
            </div>

            <div className="localizacao">
              <MapPin size={16} />
              <span>Você está explorando:</span>
              <button className="cidade-selecionada">
                Russas, Ceará <ChevronDown size={15} />
              </button>
            </div>
          </div>

          <div className="hero-visual">
            <button
              type="button"
              className="hero-vitrine-imagem"
              onClick={() => estabelecimentoVitrine && setEstabelecimentoSelecionado(estabelecimentoVitrine)}
              aria-label={estabelecimentoVitrine ? `Ver perfil de ${estabelecimentoVitrine.nome}` : "Conheça os estabelecimentos da sua cidade"}
            >
              <img
                src={estabelecimentoVitrine?.imagemSrc || "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=1100"}
                alt={estabelecimentoVitrine ? estabelecimentoVitrine.nome : "Ambiente de estabelecimento local"}
              />
            </button>

            <div className="cartao-flutuante">
              <span className="flutuante-icone"><MapPinned size={20} /></span>
              <div>
                <strong>{estabelecimentoVitrine?.nome || "Explore sua cidade"}</strong>
                <span>{estabelecimentoVitrine?.categoria || "Boas descobertas começam perto."}</span>
              </div>
              <ArrowUpRight size={20} />
            </div>

            <div className="hero-selo">
              <Sparkles size={15} /> {estabelecimentoVitrine ? "Negócio local" : "Feito para conectar"}
            </div>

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
            <button className="ver-todos">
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
            <button className="filtro">
              <SlidersHorizontal size={17} /> Filtros
            </button>
          </div>

          {categoriaSelecionada !== 'Todos' && (
            <div className="filtro-subcategoria">
              <label htmlFor="filtro-subcategoria">Refinar por tipo de negócio</label>
              <select
                id="filtro-subcategoria"
                value={subcategoriaSelecionada}
                onChange={(event) => setSubcategoriaSelecionada(event.target.value)}
              >
                <option value="">Todos os tipos</option>
                {(subcategoriasPorCategoria[categoriaSelecionada] ?? []).map((subcategoria) => (
                  <option key={subcategoria} value={subcategoria}>
                    {subcategoria}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="resultados-cabecalho">
            <div>
              <h3>Descobertas para você</h3>
              <span>{resultados.length} estabelecimentos encontrados</span>
            </div>
            <button className="ordenar">Recomendados <ChevronDown size={16} /></button>
          </div>

          <div className="grade-estabelecimentos">
            {resultados.map((item) => (
              <article className="card-estabelecimento" key={item.id}>
                <div className="card-foto">
                  <img src={item.imagemId ? (imagensCarregadas[item.imagemId] || item.imagem) : item.imagem} alt={item.nome} />
                  <span className="selo-card">{item.destaque}</span>
                  <button
                    className={`favorito ${favoritos.includes(item.id) ? 'favorito-ativo' : ''}`}
                    onClick={() => alternarFavorito(item.id)}
                    aria-label="Adicionar aos favoritos"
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
                    <span className="nota"><Star size={14} fill="currentColor" /> {item.nota}</span>
                  </div>
                  <p>{item.descricao}</p>
                  <div className="card-rodape">
                    <span><MapPin size={15} /> {item.local}</span>
                    <button aria-label={`Ver ${item.nome}`} onClick={() => setEstabelecimentoSelecionado(item)}><ArrowUpRight size={19} /></button>
                  </div>
                </div>
              </article>
            ))}
            {resultados.length === 0 && (
              <p className="sem-resultados">Nenhum estabelecimento encontrado. Tente outra busca.</p>
            )}
          </div>
        </section>

        <section className="chamada-cadastro" id="sobre">
          <div className="chamada-icone"><Store size={27} /></div>
          <div>
            <span>VOCÊ TEM UM NEGÓCIO LOCAL?</span>
            <h2>Seu negócio merece ser descoberto.</h2>
            <p>Faça parte da plataforma que aproxima pessoas e negócios da região.</p>
          </div>
          <button onClick={() => setCadastroAberto(true)}>Quero divulgar meu negócio <ArrowRight size={18} /></button>
        </section>
      </main>

      {cadastroAberto && (
        <div className="modal-fundo" onClick={() => setCadastroAberto(false)}>
          <section
            className="modal-detalhes formulario-cadastro"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              className="modal-fechar"
              type="button"
              onClick={() => setCadastroAberto(false)}
              aria-label="Fechar cadastro"
            >
              ×
            </button>

            <div className="modal-conteudo">
              <span className="card-categoria">DIVULGUE SEU NEGÓCIO</span>
              <h2>{estabelecimentoEditando ? "Editar estabelecimento" : "Cadastre seu estabelecimento"}</h2>
              <p>{estabelecimentoEditando ? "Atualize as informações do seu negócio." : "Preencha as informações para apresentar seu negócio na plataforma."}</p>

              <form className="formulario-estabelecimento" onSubmit={cadastrarEstabelecimento}>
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
                    required
                    value={subcategoriaFormulario}
                    onChange={(event) => setSubcategoriaFormulario(event.target.value)}
                    disabled={!categoriaFormulario}
                  >
                    <option value="">Selecione o tipo de negócio</option>
                    {(subcategoriasPorCategoria[categoriaFormulario] ?? []).map((subcategoria) => (
                      <option key={subcategoria} value={subcategoria}>
                        {subcategoria}
                      </option>
                    ))}
                  </select>
                </label>

                <label>Descrição
                  <textarea name="descricao" required maxLength="300" defaultValue={estabelecimentoEditando?.descricao ?? ""} placeholder="Conte um pouco sobre seu negócio." />
                </label>

                <label>Localização
                  <input name="local" required defaultValue={estabelecimentoEditando?.local ?? ""} placeholder="Ex.: Centro, Russas" />
                </label>

                <label>Endereço completo
                  <input name="endereco" required defaultValue={estabelecimentoEditando?.endereco ?? ""} placeholder="Rua, número e bairro" />
                </label>

                <label>Horário de funcionamento
                  <input name="horario" required defaultValue={estabelecimentoEditando?.horario ?? ""} placeholder="Ex.: Segunda a sábado, 8h às 18h" />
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
                  {fotoPrincipal && (
                    <img
                      src={URL.createObjectURL(fotoPrincipal)}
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
                    {fotosGaleria.length > 0 && (
                      <div className="previa-galeria">
                        {fotosGaleria.map((foto, indice) => (
                          <img
                            key={`${foto.name}-${indice}`}
                            src={URL.createObjectURL(foto)}
                            alt={`Prévia da foto ${indice + 1}`}
                            className="previa-imagem"
                          />
                        ))}
                      </div>
                    )}
                  </label>
                </div>

                <button className="modal-whatsapp" type="submit">
                  {estabelecimentoEditando ? "Salvar alterações" : "Cadastrar estabelecimento"}
                </button>
              </form>
            </div>
          </section>
        </div>
      )}

      {estabelecimentoSelecionado && (
        <div className="modal-fundo" onClick={() => setEstabelecimentoSelecionado(null)}>
          <section
            className="modal-detalhes"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              className="modal-fechar"
              onClick={() => setEstabelecimentoSelecionado(null)}
              aria-label="Fechar detalhes"
            >
              ×
            </button>

            <img
              className="modal-imagem"
              src={estabelecimentoSelecionado.imagemId ? (imagensCarregadas[estabelecimentoSelecionado.imagemId] || estabelecimentoSelecionado.imagem) : estabelecimentoSelecionado.imagem}
              alt={estabelecimentoSelecionado.nome}
            />

            <div className="modal-conteudo">
              <span className="card-categoria">
                {estabelecimentoSelecionado.categoria}
                {estabelecimentoSelecionado.subcategoria && ` • ${estabelecimentoSelecionado.subcategoria}`}
              </span>

              <h2>{estabelecimentoSelecionado.nome}</h2>

              <span className="nota">
                <Star size={15} fill="currentColor" />
                {estabelecimentoSelecionado.nota}
              </span>

              <p>{estabelecimentoSelecionado.descricao}</p>

              <div className="modal-informacoes">
                <div>
                  <MapPin size={19} />
                  <span>{estabelecimentoSelecionado.endereco || estabelecimentoSelecionado.local}</span>
                </div>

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
                    <a href={estabelecimentoSelecionado.instagram} target="_blank" rel="noopener noreferrer" title="Instagram">??</a>
                  )}
                  {estabelecimentoSelecionado.site && (
                    <a href={estabelecimentoSelecionado.site} target="_blank" rel="noopener noreferrer" title="Site">??</a>
                  )}
                  {estabelecimentoSelecionado.facebook && (
                    <a href={estabelecimentoSelecionado.facebook} target="_blank" rel="noopener noreferrer" title="Facebook">??</a>
                  )}
                  {estabelecimentoSelecionado.tiktok && (
                    <a href={estabelecimentoSelecionado.tiktok} target="_blank" rel="noopener noreferrer" title="TikTok">??</a>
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
                onClick={() => {
                  setEstabelecimentoEditando(estabelecimentoSelecionado)
                  setEstabelecimentoSelecionado(null)
                  setCadastroAberto(true)
                }}
              >
                <Pencil size={16} />
              </button>

              {estabelecimentoSelecionado.telefone ? (
                <a
                  className="modal-whatsapp"
                  href={`https://wa.me/${estabelecimentoSelecionado.telefone.replace(/\D/g, '')}`}
                  target="_blank"
                  rel="noopener noreferrer"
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

      <footer className="rodape">
        <a className="marca" href="#inicio">
          <span className="marca-simbolo"><MapPin size={21} /></span>
          <span>Perto<span className="marca-destaque">Daqui</span></span>
        </a>
        <p>Descubra o que tem por perto.</p>
        <span>© {new Date().getFullYear()} PertoDaQui</span>
      </footer>
    </div>
  )
}

export default App



























const subcategoriasPorCategoria = {
  'Alimentação': [
    'Restaurante', 'Pizzaria', 'Hamburgueria', 'Lanchonete',
    'Cafeteria', 'Padaria', 'Doceria', 'Sorveteria',
    'Açaíteria', 'Bar', 'Marmitaria'
  ],
  'Comércio': [
    'Loja de roupas', 'Loja de calçados', 'Mercado',
    'Mercearia', 'Eletrônicos', 'Móveis', 'Cosméticos',
    'Papelaria', 'Material esportivo'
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
    'Assistência residencial'
  ],
  'Educação': [
    'Escola', 'Curso profissionalizante', 'Idiomas',
    'Reforço escolar', 'Informática', 'Aulas particulares'
  ],
  'Casa e construção': [
    'Material de construção', 'Imobiliária',
    'Arquitetura', 'Engenharia', 'Decoração',
    'Móveis planejados', 'Pintura'
  ],
  'Automotivo': [
    'Oficina mecânica', 'Lava-jato', 'Autopeças',
    'Borracharia', 'Autoelétrica', 'Funilaria',
    'Acessórios automotivos'
  ],
  'Pets e animais': [
    'Pet shop', 'Veterinária', 'Banho e tosa',
    'Agropecuária', 'Produtos para animais'
  ],
  'Tecnologia': [
    'Desenvolvimento de sites', 'Marketing digital',
    'Design gráfico', 'Assistência técnica',
    'Informática', 'Sistemas e aplicativos'
  ],
  'Eventos e lazer': [
    'Fotografia', 'Buffet', 'Decoração de festas',
    'Turismo', 'Espaço para eventos',
    'Música e entretenimento'
  ],
  'Profissionais': [
    'Advocacia', 'Contabilidade', 'Consultoria',
    'Serviços administrativos', 'Recursos humanos',
    'Consultoria empresarial'
  ],
}

































