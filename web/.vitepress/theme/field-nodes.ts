type Nodes=(number|string|null)[]
function point(i:number){
  const level=Math.floor(Math.log2(i+1)),count=2**level
  return [(i+1.5-count)*100/count,16+level*34]
}
export function treeDiagram(tree:Nodes,active:number[],interactive=false,previous:Nodes=tree){
  const edges=tree.map((v,i)=>{
    if(v==null||!i)return ''
    const [x,y]=point(i),[a,b]=point(Math.floor((i-1)/2))
    return `<line x1="${a}%" y1="${b}%" x2="${x}%" y2="${y}%"/>`
  }).join('')
  const nodes=tree.map((v,i)=>{
    if(v==null)return ''
    const [x,y]=point(i),j=previous.indexOf(v),[a,b]=point(j<0?i:j)
    const tag=interactive?'button':'span'
    return `<${tag} ${interactive?'type="button" data-field-key="at'+i+'" aria-pressed="'+active.includes(i)+'"':''} class="branch-node ${active.includes(i)?'lit':''} ${j!==i?'moving':''}" style="left:${x}%;top:${y}%;--from-x:${a}%;--from-y:${b}%">${v}</${tag}>`
  }).join('')
  return `<div class="branch-map"><svg aria-hidden="true">${edges}</svg>${nodes}</div>`
}
