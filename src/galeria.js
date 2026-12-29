// Perfil do estabelecimento: 1 imagem principal + até 4 extras.
// A galeria cadastrada pode repetir a principal (base atual) ou
// trazer só as extras; duplicadas saem e o limite é sempre 4 extras.
export function imagensDoPerfil({
  principal = '',
  galeria = [],
  galeriaIds = [],
  imagensCarregadas = {},
} = {}) {
  const candidatas = [
    ...(Array.isArray(galeria) ? galeria : []),
    ...(Array.isArray(galeriaIds)
      ? galeriaIds.map((id) => imagensCarregadas[id])
      : []),
  ].filter(Boolean)
  const imagemPrincipal = principal || candidatas[0] || ''
  if (!imagemPrincipal) return []
  const extras = [...new Set(candidatas)].filter(
    (imagem) => imagem !== imagemPrincipal,
  )
  return [imagemPrincipal, ...extras.slice(0, 4)]
}
