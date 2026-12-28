import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  abertoAgora,
  correspondeBusca,
  distanciaEdicao,
  normalizarTexto,
  passaFiltroAbertoAgora,
} from '../src/busca.js'

const manicure = {
  nome: 'Mi Glow Nails',
  categoria: 'Beleza e estética',
  subcategoria: 'Manicure',
  bairro: 'Centro',
}
const borracharia = {
  nome: 'Blitz Pneus',
  categoria: 'Automotivo',
  subcategoria: 'Borracharia',
}
const oficina = {
  nome: 'Oficina O Nildinho',
  categoria: 'Automotivo',
  subcategoria: 'Oficina mecânica',
}
const acai = {
  nome: 'Xô Calor Açaiteria',
  categoria: 'Alimentação',
  subcategoria: 'Açaíteria',
}
const farmacia = {
  nome: 'Extrafarma',
  categoria: 'Saúde e bem-estar',
  subcategoria: 'Farmácia',
}
const academia = {
  nome: 'Prime Center Academia',
  categoria: 'Saúde e bem-estar',
  subcategoria: 'Academia',
}
const lanchonete = {
  nome: 'Lanche da Praça',
  categoria: 'Alimentação',
  subcategoria: 'Lanchonete',
}
const roupas = {
  nome: 'Karajas Modas',
  categoria: 'Comércio',
  subcategoria: 'Loja de roupas',
}
const pet = {
  nome: 'Casa da Ração',
  categoria: 'Pets e animais',
  subcategoria: 'Pet shop',
}

describe('normalização e distância de edição', () => {
  it('remove acento, caixa e pontuação', () => {
    assert.equal(normalizarTexto('Açaí  da Praça!'), 'acai da praca')
  })

  it('mede erro de digitação pequeno', () => {
    assert.equal(distanciaEdicao('manicuri', 'manicure'), 1)
    assert.ok(distanciaEdicao('pet', 'pao', 0) > 0)
  })
})

describe('busca inteligente', () => {
  it('acha manicure mesmo digitando errado', () => {
    assert.equal(correspondeBusca(manicure, 'manicuri'), true)
    assert.equal(correspondeBusca(manicure, 'unha'), true)
  })

  it('borracharia acha o ramo automotivo', () => {
    assert.equal(correspondeBusca(borracharia, 'borracharia'), true)
    assert.equal(correspondeBusca(oficina, 'borracharia'), true)
  })

  it('açaí funciona com e sem acento', () => {
    assert.equal(correspondeBusca(acai, 'acai'), true)
    assert.equal(correspondeBusca(acai, 'açaí'), true)
  })

  it('farmácia sem acento não traz academia junto', () => {
    assert.equal(correspondeBusca(farmacia, 'farmacia'), true)
    assert.equal(correspondeBusca(academia, 'farmacia'), false)
  })

  it('lanche acha alimentação/lanchonete', () => {
    assert.equal(correspondeBusca(lanchonete, 'lanche'), true)
    assert.equal(correspondeBusca(acai, 'lanche'), true)
  })

  it('roupa, academia e pet acham seus ramos', () => {
    assert.equal(correspondeBusca(roupas, 'roupa'), true)
    assert.equal(correspondeBusca(academia, 'academia'), true)
    assert.equal(correspondeBusca(pet, 'pet'), true)
  })

  it('termo sem relação não corresponde e termo vazio corresponde', () => {
    assert.equal(correspondeBusca(manicure, 'xyzabc'), false)
    assert.equal(correspondeBusca(manicure, ''), true)
  })

  it('ignora espaços: nome sem espaço acha do mesmo jeito', () => {
    const pizzaria = {
      nome: 'Pizzaria Freitas',
      categoria: 'Alimentação',
      subcategoria: 'Pizzaria',
      bairro: 'Centro',
    }
    assert.equal(correspondeBusca(pizzaria, 'pizzariafreitas'), true)
    assert.equal(correspondeBusca(pizzaria, 'pizzaria freitas'), true)
    assert.equal(correspondeBusca(pizzaria, 'pizzaria  freitas'), true)
    assert.equal(correspondeBusca(manicure, 'miglow'), true)
    assert.equal(correspondeBusca(pizzaria, 'pizzariaxyz'), false)
  })

  it('busca com várias palavras exige todas as ideias', () => {
    assert.equal(correspondeBusca(manicure, 'manicure centro'), true)
    assert.equal(correspondeBusca(manicure, 'manicure pizzaria'), false)
  })
})

describe('aberto agora', () => {
  // 14/12/2026 é segunda-feira; 13/12/2026 é domingo.
  const segunda10h = new Date(2026, 11, 14, 10, 0)
  const segunda20h = new Date(2026, 11, 14, 20, 0)
  const domingo10h = new Date(2026, 11, 13, 10, 0)

  it('interpreta horário do OpenStreetMap', () => {
    assert.equal(abertoAgora('Mo-Sa 08:00-18:00', segunda10h), true)
    assert.equal(abertoAgora('Mo-Sa 08:00-18:00', segunda20h), false)
    assert.equal(abertoAgora('Mo-Sa 08:00-18:00', domingo10h), false)
    assert.equal(abertoAgora('24/7', domingo10h), true)
    assert.equal(
      abertoAgora('Aberto 24 horas, todos os dias', domingo10h),
      true,
    )
    assert.equal(abertoAgora('Mo, We-Su 17:30-22:30', segunda20h), true)
  })

  it('interpreta horário em português e intervalo de almoço', () => {
    assert.equal(abertoAgora('Seg a sáb, 8h às 18h', segunda10h), true)
    assert.equal(
      abertoAgora('Segunda a sábado, 8h às 18h', domingo10h),
      false,
    )
    assert.equal(
      abertoAgora('07:30-11:30,13:00-17:00', segunda10h),
      true,
    )
    assert.equal(
      abertoAgora('07:30-11:30,13:00-17:00', segunda20h),
      false,
    )
  })

  it('sem horário interpretável retorna null, nunca fechado', () => {
    assert.equal(abertoAgora('', segunda10h), null)
    assert.equal(abertoAgora('horário comercial', segunda10h), null)
  })

  it('filtro ativo só deixa quem tem horário e está aberto', () => {
    const aberto = { horario: 'Mo-Sa 08:00-18:00' }
    const fechado = { horario: 'Mo-Sa 08:00-09:00' }
    const semHorario = { horario: '' }
    const horarioIninterpretavel = { horario: 'horário comercial' }
    assert.equal(passaFiltroAbertoAgora(aberto, true, segunda10h), true)
    assert.equal(passaFiltroAbertoAgora(fechado, true, segunda10h), false)
    // Sem horário cadastrado não aparece com o filtro ativo.
    assert.equal(passaFiltroAbertoAgora(semHorario, true, segunda10h), false)
    assert.equal(
      passaFiltroAbertoAgora(horarioIninterpretavel, true, segunda10h),
      false,
    )
    // Desativado, volta a lista normal para todos.
    assert.equal(passaFiltroAbertoAgora(fechado, false, segunda10h), true)
    assert.equal(passaFiltroAbertoAgora(semHorario, false, segunda10h), true)
  })
})
