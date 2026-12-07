import * as THREE from 'three';
import { adjacency, graphStations } from './concept-activities';

type RouteChange = { from: number; to: number };

export function createGraphWorld(scene: THREE.Scene) {
  const resources: { dispose(): void }[] = [];
  const exhibits = new THREE.Group();
  scene.add(exhibits);

  function box(parent: THREE.Group, width: number, height: number, depth: number, color: number) {
    const geometry = new THREE.BoxGeometry(width, height, depth);
    const material = new THREE.MeshStandardMaterial({ color, roughness: 0.8 });
    resources.push(geometry, material);
    const mesh = new THREE.Mesh(geometry, material);
    parent.add(mesh);
    return mesh;
  }

  function surface(parent: THREE.Group, width: number, height: number) {
    const canvas = document.createElement('canvas');
    canvas.width = 640;
    canvas.height = 640;
    const ctx = canvas.getContext('2d')!;
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    const geometry = new THREE.PlaneGeometry(width, height);
    const material = new THREE.MeshBasicMaterial({ map: texture });
    resources.push(texture, geometry, material);
    const mesh = new THREE.Mesh(geometry, material);
    parent.add(mesh);
    return { ctx, texture, mesh };
  }

  function makeBoard() {
    const group = new THREE.Group();
    exhibits.add(group);
    box(group, 2.94, 2.87, 0.16, 0x3b929a);
    const face = surface(group, 2.76, 2.69);
    face.mesh.position.z = 0.087;
    return { group, ...face };
  }

  const matrixBoard = makeBoard();
  const listBoard = makeBoard();
  function placeBoards(compact: boolean) {
    matrixBoard.group.position.set(compact ? -1.57 : -2.06, 2.56, -3.35);
    listBoard.group.position.set(compact ? 1.57 : 2.06, 2.56, -3.35);
    matrixBoard.group.rotation.y = 0.11;
    listBoard.group.rotation.y = -0.11;
  }

  function updateBoards(edges: [number, number][], changed?: RouteChange) {
    const names = graphStations.map(station => station.name);
    const matrix = adjacency(names.length, edges);
    for (const [board, title] of [[matrixBoard, '邻接矩阵'], [listBoard, '邻接表']] as const) {
      const { ctx } = board;
      ctx.fillStyle = '#102d3b';
      ctx.fillRect(0, 0, 640, 640);
      ctx.fillStyle = '#c7faf0';
      ctx.font = 'bold 54px sans-serif';
      ctx.fillText(title, 43, 85);
      ctx.fillStyle = '#62b9b1';
      ctx.fillRect(44, 108, 550, 3);
      board.texture.needsUpdate = true;
    }
    const { ctx } = matrixBoard;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 41px sans-serif';
    for (let row = -1; row < names.length; row++) {
      for (let col = -1; col < names.length; col++) {
        const value = row === -1 ? names[col] : col === -1 ? names[row] : matrix[row][col];
        const highlight = changed && ((row === changed.from && col === changed.to) || (row === changed.to && col === changed.from));
        const x = 44 + (col + 1) * 92, y = 135 + (row + 1) * 76;
        ctx.fillStyle = highlight ? '#8d6126' : value === 1 ? '#245861' : '#173745';
        ctx.fillRect(x, y, 89, 73);
        ctx.fillStyle = highlight ? '#fff1c5' : '#e2f5fa';
        ctx.fillText(String(value ?? ''), x + 44, y + 37);
      }
    }
    ctx.textAlign = 'start';
    ctx.textBaseline = 'alphabetic';
    listBoard.ctx.font = 'bold 47px sans-serif';
    matrix.forEach((row, index) => {
      listBoard.ctx.fillStyle = changed?.from === index || changed?.to === index ? '#ffe1a0' : '#e2f5fa';
      const neighbors = row.flatMap((value, column) => value ? [names[column]] : []);
      listBoard.ctx.fillText(`${names[index]}  →  ${neighbors.join('、') || '空'}`, 48, 205 + index * 84);
    });
  }

  return { exhibits, placeBoards, updateBoards, dispose: () => resources.forEach(resource => resource.dispose()) };
}
