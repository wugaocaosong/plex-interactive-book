// Fixed teaching inputs match the three authored moments in examples.ts and examples2.ts.
// Asterisk marks the active value. Outgoing connections are drawn separately.
type Triplet = [string,string,string]
export const strips:Record<string,Triplet>={
  about_the_book:['看图','看图 *？','预测 验证'],
  suggestions:['问题','输入 *输出','*输入′ 输出′'],
  algorithms_are_everywhere:['9','3 + 4','3 + 4 + *3'],
  what_is_dsa:['8','8 5','8 5 *2'],
  performance_evaluation:['1','1 2 *90','1 *2 90'],
  iteration_and_recursion:['sum(3)','3 + sum(2)','3 + 2 + 1'],
  time_complexity:['4 *2','2 *1','8 4 2 *1'],
  space_complexity:['8','8 Σ','80 *Σ'],
  classification_of_data_structure:['A → B → C','B ← A → C','A → B → A'],
  basic_data_types:['7','"7"','"7" + *"2"'],
  number_encoding:['0 1 1 1','1 0 0 0','*1 0 0 0'],
  character_encoding:['A','U+0041','41'],
  array:['4 7 9','4 _ *7 *9','4 *5 7 9'],
  list:['A B','A B *C','A B C _'],
  ram_and_cache:['0 1 2 3','*0 1 2 3','0 *1 2 3'],
  stack:['A','A *B','A *B'],
  queue:['A','A *B','*A B'],
  deque:['A','*B A','B A *C'],
  hash_map:['A→5','A→5 *B→6','*A→9 B→6'],
  hash_collision:['_ 1 6 11 _','_ 1 *× 11 _','_ *1 *？ 11 _'],
  hash_algorithm:['2','2 *7','2→2 7→2'],
  binary_tree:['●','● ●','● ● ● ●'],
  binary_tree_traversal:['2','2 *1','2 1 *3'],
  array_representation_of_tree:['0','0 *1','0 1 *2'],
  binary_search_tree:['5','8','8 *3'],
  avl_tree:['1','1 *2','1 2 *3'],
  heap:['2','2 *9','2 9 *4'],
  build_heap:['_ _ _ _ _ _','0 1 2 3 4 5','0 1 2 3 4 5'],
  top_k:['_ _','6 9','6 9 *7'],
  graph:['A B','A B C','A B C'],
  graph_operations:['A B C','A B C','A B C'],
  graph_traversal:['A B C','A B C D','*A B C D'],
  binary_search:['2 5 7 9 12','2 5 *7 9 12','2 5 *7 9 12'],
  binary_search_insertion:['2 4 4 9','2 *4 *4 9','2 *4 *4 9'],
  binary_search_edge:['1 3 3 3 7','1 3 *3 3 7','1 3 *3 3 7'],
  replace_linear_by_hashing:['100','100 1次','100 *1万次'],
  searching_algorithm_revisited:['7 1 9 3','7 1 9 3','7 1 9 3 *？'],
  sorting_algorithm:['A B','A = B','*B A'],
  selection_sort:['3A 3B 1','3A 3B *1','*1 3B 3A'],
  bubble_sort:['3 1 2','1 *3 2','1 2 *3'],
  insertion_sort:['2 5','2 5 *3','2 _ *5'],
  quick_sort:['*1 2 3 4','*1 2 3 4','_ *1 2 3 4'],
  merge_sort:['2 6','2 6 3 5','*2 6 3 5'],
  heap_sort:['*9 6 4','4 6 *9','*4 *6 9'],
  bucket_sort:['0 1 2 3 4 5 6 7 8 9','0 0 *90 0 0 0 0 0 0 0','1 0 *90 1 0 1 0 1 0 0'],
  counting_sort:['2 0 2','1 0 *2','0 2 2'],
  radix_sort:['21 12 11','*21 12 *11','21 11 12'],
  divide_and_conquer:['8','4 4','2 2 2 2'],
  binary_search_recur:['0 1 2 3 4 5 6','0 1 2 *3 4 5 6','0 1 2 *3 4 5 6'],
  build_binary_tree_problem:['2 1 3','1 2 3','1 2 3'],
  hanota_problem:['2·1 _ _','2 *1 _','_ 1 *2'],
  backtracking_algorithm:['A','A *B','A *×'],
  permutations_problem:['A B C','*A B C','A *B C'],
  subset_sum_problem:['+ + +','7','7 < *8'],
  n_queens_problem:['2','2 *3','2 3'],
  intro_to_dynamic_programming:['1 2','1 _ _','1 *2 _'],
  dp_problem_features:['A B','A → X ← B','X → *？'],
  dp_solution_pipeline:['f(i)','f(i−1) → f(i)','_ _ _ _'],
  knapsack_problem:['1 2 3 4 5 6','1 2 *3 4 5 6','1 2 *3 4 5 6'],
  unbounded_knapsack_problem:['6','3','3 …'],
  edit_distance_problem:['c a t','c *a t','c *u t'],
  greedy_algorithm:['1 3 4','6','*4 1 1'],
  fractional_knapsack_problem:['A 8÷4','A 8÷4 B 9÷3','8÷4 9÷3'],
  max_capacity_problem:['2','2 5','2 _ _ _ 5'],
  max_product_cutting_problem:['6','2 × 4','3 × 3'],
  installation:['运行','输出 *？','环境 版本'],
  contribution:['输入','期望 3','实际 *4'],
  terminology:['stack','后入 先出','push pop'],
  josephus:['*1 2 3 4','1 *2 3 4','1 2 *× 4'],
  'josephus-code':['1 2 3 4','3 4 *1 *2','*× 4 1 2'],
  hello:['读题','读题 预测','预测 检验'],
  reference:['图注','出处','版本 输入'],
}

type Node = {key:string,label:string,x:number,y:number,active:boolean}
type Wire = {from:number,to:number,arrow?:boolean}
export type Diagram = {nodes:Node[],links:Wire[]}
export function diagram(key:string,frame:number):Diagram{
  const words=(strips[key]?.[frame]||'').split(' ')
  const links:Wire[]=[]
  const span=Math.min(words.some(w=>w.length>=4)?270:330,(words.some(w=>w.length>=4)?96:64)*(words.length-1))
  const seen:Record<string,number>={}
  const nodes=words.map((raw,i)=>{
    const label=raw.replace(/^\*/,'')
    const count=seen[label]=(seen[label]??0)+1
    return {key:label+':'+count,label,active:raw.startsWith('*'),
      x:200-span/2+span*i/Math.max(1,words.length-1),y:50}
  })
  function point(i:number,x:number,y:number){if(nodes[i]){nodes[i].x=x;nodes[i].y=y}}
  function link(from:number,to:number,arrow=false){if(nodes[from]&&nodes[to])links.push({from,to,arrow})}
  switch(key){
    case 'binary_tree':
      // Draw each successive layer below the previous levels.
      if(frame){
        for(const n of nodes)n.y=frame===1?77:85
        if(frame===2){const left=nodes.push({key:'left',label:'●',x:136,y:50,active:false})-1
          nodes.push({key:'right',label:'●',x:264,y:50,active:false})
          for(let i=0;i<4;i++)link(left+Math.floor(i/2),i)
        }
        const root=nodes.push({key:'root',label:'●',x:200,y:15,active:false})-1
        link(root,root-2);link(root,root-1)
      }
      break
    case 'binary_tree_traversal':
    case 'array_representation_of_tree':
    case 'binary_search_tree':
    case 'heap':
      point(0,200,24);point(1,130,76);point(2,270,76)
      link(0,1);link(0,2);break
    case 'avl_tree':
      nodes.forEach((_,i)=>{point(i,110+90*i,22+28*i);link(i-1,i)})
      break
    case 'graph_operations':
    case 'graph':
      point(0,110,70);point(1,200,25);point(2,290,70)
      if(key==='graph'){
        link(0,1,true);link(1,2,true);if(frame===2)link(2,0,true)
      }else{
        if(frame<2)link(0,1)
        if(frame>0)link(1,2)
      }
      break
    case 'graph_traversal':
      point(0,100,53);point(1,190,24);point(2,190,76);point(3,290,24)
      link(0,1);link(0,2);link(1,3)
      break
    case 'n_queens_problem':
      point(0,166,25);point(1,217,76)
      if(frame===2)link(0,1)
      break
    case 'queue':
      if(frame===2){point(0,80,50);point(1,210,50);link(1,0,true)}
      break
    case 'stack':
      point(0,200,75);point(1,frame===2?285:200,24)
      break
  }
  return {nodes,links}
}
