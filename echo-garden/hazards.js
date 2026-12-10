/* 时序机关只叠加在地面上，原有地形、门、草石与光点素材保持独立。 */
(()=>{
  'use strict';
  const E=window.EchoGardenEngine;
  class Hazards{
    constructor(scene){this.scene=scene;}
    arrow(c,x,y,direction,color,size=14){
      c.save();c.translate(x,y);c.rotate({right:0,down:Math.PI/2,left:Math.PI,up:-Math.PI/2}[direction]);c.strokeStyle=color;c.lineWidth=2.5;c.lineCap='round';c.lineJoin='round';
      const head=Math.min(7,size*.7);c.beginPath();c.moveTo(-size,0);c.lineTo(size,0);c.moveTo(size-head,-head);c.lineTo(size,0);c.lineTo(size-head,head);c.stroke();c.restore();
    }
    draw(time,quiet){
      const s=this.scene,c=s.ctx;
      for(const item of E.hazards(s.level,s.state)){
        for(const pos of item.positions){
          const {x,y}=s.point(pos),pulse=quiet?0:Math.sin(time/230+pos)*3;
          c.save();
          if(item.kind==='fire'){
            c.strokeStyle=item.active?'#c8894f':'#8e7856';c.lineWidth=2;c.setLineDash(item.active?[]:[4,5]);
            c.beginPath();c.roundRect(x-30,y-28,60,57,5);c.stroke();c.setLineDash([]);
            // 铜色喷口和摇曳火舌，关闭时仍保留喷口，便于辨认范围。
            s.rect(x-24,y+20,48,8,2,'#4c4234','#a2865b',1);
            for(let i=0;i<3;i++){
              const fx=x-16+i*16;c.fillStyle='#171f1d';c.fillRect(fx-3,y+19,6,4);
              if(!item.active)continue;
              const height=26+i%2*9+pulse;
              c.fillStyle='#ce7137';c.beginPath();c.moveTo(fx-6,y+20);c.quadraticCurveTo(fx-13,y+8,fx+2,y-height);c.quadraticCurveTo(fx+1,y-3,fx+8,y+11);c.quadraticCurveTo(fx+10,y+22,fx-6,y+20);c.fill();
              c.fillStyle='#efd486';c.beginPath();c.moveTo(fx-3,y+19);c.quadraticCurveTo(fx-5,y+9,fx+2,y-height*.4);c.quadraticCurveTo(fx+7,y+19,fx-3,y+19);c.fill();
            }
          }else if(item.kind==='bridge'){
            c.strokeStyle=item.active?'#8eb5ad':'#698276';c.lineWidth=2;c.setLineDash([5,4]);c.strokeRect(x-28,y-27,56,53);c.setLineDash([]);
            if(item.active){c.fillStyle='#15353bc9';c.fillRect(x-29,y-28,58,55);c.strokeStyle='#759e9b';c.lineWidth=2;for(let j=0;j<3;j++){c.beginPath();for(let k=0;k<7;k++){const px=x-25+k*8,py=y-14+j*12+Math.sin(k+time/(quiet?1e9:450))*3;k?c.lineTo(px,py):c.moveTo(px,py);}c.stroke();}}
            else{c.strokeStyle='#b2c2a4';c.beginPath();c.moveTo(x-23,y+18);c.lineTo(x+23,y+18);c.stroke();}
          }else if(item.kind==='wind'){
            this.arrow(c,x,y+15,item.direction,'#a9c5b5',15);
            c.strokeStyle='#657f72';c.lineWidth=1;c.beginPath();c.arc(x,y+15,24,0,Math.PI*2);c.stroke();
          }else if(item.kind==='gust'){
            c.strokeStyle=item.active?'#bdd6b6':'#688b7b';c.lineWidth=2;c.beginPath();c.roundRect(x-28,y-27,56,55,8);c.stroke();
            this.arrow(c,x,y+13,item.direction,item.active?'#e1ecd1':'#789e8b',17);
            if(item.active){
              const target=E.gustLanding(s.level,item,pos);
              if(target!==null){const end=s.point(target);c.strokeStyle='#b3cfae';c.lineWidth=1.5;c.setLineDash([3,7]);c.lineDashOffset=quiet?0:-time/70;c.beginPath();c.moveTo(x,y);c.lineTo(end.x,end.y);c.stroke();c.setLineDash([]);c.beginPath();c.ellipse(end.x,end.y+18,22,9,0,0,Math.PI*2);c.stroke();
                for(let j=0;j<3;j++){const t=quiet?.3+j*.18:((time/1400+j*.3)%1),px=x+(end.x-x)*t,py=y+(end.y-y)*t;c.beginPath();c.moveTo(px-5,py-3);c.quadraticCurveTo(px+7,py-8,px+11,py-3);c.stroke();}
              }
            }
          }
          c.restore();
        }
      }
    }
    markers(){
      const s=this.scene,c=s.ctx;c.save();
      for(const item of E.hazards(s.level,s.state).filter(o=>o.kind==='gust'))for(const pos of item.positions){
        const {x,y}=s.point(pos);s.rect(x+15,y-35,21,18,3,item.active?'#b3cfae':'#3d5b4e','#a0b89b',1);this.arrow(c,x+25,y-26,item.direction,item.active?'#284338':'#b3cfae',5);
      }
      c.restore();
    }
  }
  window.EchoGardenHazards=Hazards;
})();
