import { useEffect, useMemo, useState } from 'react'
import {
  Search,
  MapPin,
  ChevronDown,
  ArrowRight,
  ArrowUpRight,
  Store,
  Utensils,
  Coffee,
  ShoppingBag,
  Heart,
  SlidersHorizontal,
  Menu,
  Star,
  MapPinned,
  Sparkles,
  Pencil,
} from 'lucide-react'
import './App.css'

const categorias = [
  { nome: 'Todos', icone: Store },
  { nome: 'Restaurantes', icone: Utensils },
  { nome: 'Cafeterias', icone: Coffee },
  { nome: 'Lojas', icone: ShoppingBag },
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
  const [favoritos, setFavoritos] = useState([])
  const [estabelecimentoSelecionado, setEstabelecimentoSelecionado] = useState(null)
  const [cadastroAberto, setCadastroAberto] = useState(false)
  const [estabelecimentoEditando, setEstabelecimentoEditando] = useState(null)

  useEffect(() => {
    localStorage.setItem(
      'pertodaqui-estabelecimentos',
      JSON.stringify(listaEstabelecimentos)
    )
  }, [listaEstabelecimentos])

  const resultados = useMemo(() => {
    return listaEstabelecimentos.filter((item) => {
      const correspondeBusca =
        `${item.nome} ${item.categoria} ${item.descricao}`
          .toLowerCase()
          .includes(busca.toLowerCase())

      const correspondeCategoria =
        categoriaSelecionada === 'Todos' ||
        item.categoria === categoriaSelecionada

      return correspondeBusca && correspondeCategoria
    })
  }, [listaEstabelecimentos, busca, categoriaSelecionada])

  function alternarFavorito(id) {
    setFavoritos((atuais) =>
      atuais.includes(id)
        ? atuais.filter((item) => item !== id)
        : [...atuais, id],
    )
  }

  function cadastrarEstabelecimento(event) {
    event.preventDefault()

    const dados = new FormData(event.currentTarget)
    const telefoneDigitado = dados.get('telefone').replace(/\D/g, '')
    const telefone = telefoneDigitado
      ? (telefoneDigitado.startsWith('55') ? telefoneDigitado : `55${telefoneDigitado}`)
      : ''

    const informacoes = {
      nome: dados.get('nome').trim(),
      categoria: dados.get('categoria'),
      descricao: dados.get('descricao').trim(),
      local: dados.get('local').trim(),
      endereco: dados.get('endereco').trim(),
      horario: dados.get('horario').trim(),
      telefone,
      imagem: dados.get('imagem').trim() || 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=900',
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
        id: Date.now(),
        ...informacoes,
        nota: 'Novo',
        destaque: 'Novo estabelecimento',
      }

      setListaEstabelecimentos((atuais) => [...atuais, novoEstabelecimento])
    }

    setCadastroAberto(false)
    setEstabelecimentoEditando(null)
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
            <img
              src="https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=1100"
              alt="Ambiente aconchegante de restaurante"
            />
            <div className="cartao-flutuante">
              <span className="flutuante-icone"><MapPinned size={20} /></span>
              <div>
                <strong>Explore sua cidade</strong>
                <span>Boas descobertas começam perto.</span>
              </div>
              <ArrowUpRight size={20} />
            </div>
            <div className="hero-selo">
              <Sparkles size={15} /> Feito para conectar
            </div>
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
                onClick={() => setCategoriaSelecionada(nome)}
              >
                <Icon size={18} />
                {nome}
              </button>
            ))}
            <button className="filtro">
              <SlidersHorizontal size={17} /> Filtros
            </button>
          </div>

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
                  <img src={item.imagem} alt={item.nome} />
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
                  <div className="card-categoria">{item.categoria}</div>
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
                  <select name="categoria" required defaultValue={estabelecimentoEditando?.categoria ?? ""}>
                    <option value="" disabled>Selecione uma categoria</option>
                    <option value="Restaurantes">Restaurantes</option>
                    <option value="Cafeterias">Cafeterias</option>
                    <option value="Lojas">Lojas</option>
                    <option value="Lanches">Lanches</option>
                    <option value="Pizzarias">Pizzarias</option>
                    <option value="Açaí">Açaí</option>
                    <option value="Padarias">Padarias</option>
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

                <label>Imagem do estabelecimento (link opcional)
                  <input name="imagem" type="url" defaultValue={estabelecimentoEditando?.imagem ?? ""} placeholder="https://..." />
                </label>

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
              src={estabelecimentoSelecionado.imagem}
              alt={estabelecimentoSelecionado.nome}
            />

            <div className="modal-conteudo">
              <span className="card-categoria">
                {estabelecimentoSelecionado.categoria}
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






















