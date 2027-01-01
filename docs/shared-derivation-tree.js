// DOM adapter for the BLOQ derivation layout. Labels and selection belong to the host.
import { layoutDerivation } from './tree-layout.js'

export function renderDerivationTree(host, graph, { label = node => node.id, onSelect = () => {}, regionLabel = 'Derivation tree' } = {}) {
  const doc = host.ownerDocument
  const layout = layoutDerivation(graph)
  const scroll = doc.createElement('div')
  scroll.className = 'shared-derivation-scroll'
  scroll.tabIndex = 0
  scroll.setAttribute('role', 'region')
  scroll.setAttribute('aria-label', regionLabel)
  scroll.style.overflowX = 'auto'
  const board = doc.createElement('div')
  board.style.cssText = 'position:relative'
  board.style.width = layout.width + 'px'
  board.style.height = layout.height + 'px'
  const svg = doc.createElementNS('http://www.w3.org/2000/svg', 'svg')
  svg.setAttribute('viewBox', '0 0 ' + layout.width + ' ' + layout.height)
  svg.setAttribute('aria-hidden', 'true')
  svg.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none'
  const positions = new Map(layout.nodes.map(n => [n.id, n]))
  const nodes = new Map(graph.nodes.map(n => [n.id, n]))
  for (const edge of layout.edges) {
    const a = positions.get(edge.parent), b = positions.get(edge.operand)
    if (!a || !b) continue
    const path = doc.createElementNS(svg.namespaceURI, 'path')
    path.setAttribute('d', 'M' + a.x + ',' + (a.y + a.height) + ' L' + b.x + ',' + b.y)
    path.setAttribute('stroke', 'currentColor')
    path.setAttribute('fill', 'none')
    svg.append(path)
  }
  board.append(svg)
  for (const p of [...layout.nodes].sort((a, b) => a.depth - b.depth || a.x - b.x)) {
    const node = nodes.get(p.id)
    const button = doc.createElement('button')
    button.type = 'button'
    button.className = 'shared-derivation-node'
    button.style.cssText = 'position:absolute;overflow:auto;white-space:normal'
    Object.assign(button.style, { left: p.x - p.width / 2 + 'px', top: p.y + 'px', width: p.width + 'px', height: p.height + 'px' })
    const content = label(node, p)
    button.append(content?.nodeType ? content : doc.createTextNode(String(content ?? node.id)))
    button.setAttribute('aria-pressed', 'false')
    button.addEventListener('click', () => {
      for (const other of board.querySelectorAll('button')) other.setAttribute('aria-pressed', String(other === button))
      onSelect(node, p)
    })
    board.append(button)
  }
  scroll.append(board)
  host.append(scroll)
  return () => scroll.remove()
}
