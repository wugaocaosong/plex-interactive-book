import type {BlackboardMark,DrawingBoard} from './blackboard-model';

/** A small editable chalk drawing. Every path uses ordinary board coordinates and history. */
export function orbitSketch(board:DrawingBoard):BlackboardMark[]{
 const marks:BlackboardMark[]=[];
 const scale=Math.min(board.width/1000,board.height/620);
 const cx=board.width/2,cy=board.height/2;
 const white='#ffffff',blue='#008aff';
 function stroke(points:number[][],color:string,width=2){
  marks.push({id:crypto.randomUUID(),kind:'stroke',color,strokeWidth:width*scale,
   points:points.map(([x,y])=>[cx+x*scale,cy+y*scale])});
 }
 function ellipse(x:number,y:number,rx:number,ry:number,angle:number,color:string,width=2){
  const points:number[][]=[];
  for(let i=0;i<=240;i++){
   const t=i*Math.PI/120,jitter=1+.002*Math.sin(i*5.3);
   const u=rx*Math.cos(t)*jitter,v=ry*Math.sin(t)*jitter;
   points.push([x+u*Math.cos(angle)-v*Math.sin(angle),y+u*Math.sin(angle)+v*Math.cos(angle)]);
  }
  stroke(points,color,width);
 }
 function planet(x:number,y:number,r:number,color:string){
  ellipse(x,y,r,r,0,color,2.6);
  const hatch:number[][]=[];
  for(let i=-.90;i<=.90;i+=.15){
   const h=Math.sqrt(1-i*i)*.9;
   for(const sign of (hatch.length%4===0?[-1,1]:[1,-1])){
    hatch.push([x+r*(i+sign*h)*.707,y+r*(i-sign*h)*.707]);
   }
  }
  stroke(hatch,color,1.25);
 }
 ellipse(0,0,475,202,-.34,blue,3);
 ellipse(0,0,391,158,-.34,white);
 ellipse(-30,-8,265,109,-.34,blue);
 ellipse(-75,0,163,57,-.34,white);
 planet(-45,-5,51,white);planet(-213,133,25,white);planet(120,6,15,blue);
 planet(-188,-158,25,blue);planet(185,164,29,blue);planet(326,-111,39,white);
 ellipse(326,-111,54,13,-.48,white);
 for(let i=0;i<8;i++){const t=i*Math.PI/4;stroke([[Math.cos(t)*61-45,Math.sin(t)*61-5],[Math.cos(t)*78-45,Math.sin(t)*78-5]],white);}
 return marks;
}
