(() => {
'use strict';
const {h,render} = window.preact;
const {trainingUrl,portfolioUrl,whatsappNumber}=window.JAFOOR;
const whatsappUrl = /^[1-9][0-9]{6,14}$/.test(whatsappNumber || '')
  ? 'https://wa.me/' + whatsappNumber
  : '';
const first='ابدأ رحلتك لتعلم صناعة الفيديو',last='بالشكل الصحيح',line=first+' '+last;
const split=()=>h('span',{class:'linebreak'},' ');
const glyph={
  study:'M2 8.5 12 3l10 5.5L12 14 2 8.5Zm4 2.4V17q6 5 12 0v-6.1M22 9v7',
  work:'M3 8h18v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8ZM3 8l-.7-3.6L20 1.3l.7 3.6L3 8Zm4-4.3 3 3.1m3-4.2 3 3.1M10 12l5 2.5-5 2.5Z',
  arrow:'M19 19 5 5M5 16V5h11',
  expand:'M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5',
  shrink:'M4 9h5V4m6 0v5h5M4 15h5v5m6 0v-5h5',
  play:'M6 3 21 12 6 21Z',pause:'M5 4h5v16H5Zm9 0h5v16h-5Z',close:'M6 6l12 12M6 18 18 6'
};
function icon(type,size=24,cls='icon'){
 const solid=['play','pause'].includes(type);
 return h('svg',{viewBox:'0 0 24 24',width:size,height:size,class:cls,fill:solid?'currentColor':'none',stroke:solid?'none':'currentColor','stroke-width':1.7,'stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true'},h('path',{d:glyph[type]}));
}
const $=s=>document.querySelector(s);
const fsEnabled=!!document.fullscreenEnabled;
function Action({training=false}){
 const href=training?trainingUrl:portfolioUrl;
 const props=href?(training?{href}:{href,target:'_blank',rel:'noopener noreferrer'}):{type:'button',onClick:showNotice,'aria-haspopup':'dialog'};
 return h(href?'a':'button',{...props,class:'action '+(training?'training':'portfolio')},
   icon(training?'study':'work',29),
   h('span',{class:'label'},training?'ابدأ رحلتك التعليمية':'لنعمل معاً',
     h('small',null,training?(trainingUrl?'استفسر عن التدريب عبر واتساب':'التسجيل قريباً'):'شاهد معرض الأعمال')),
   icon('arrow',20,'exit'));
}
function Transport(){
 return h('footer',{class:'player',dir:'ltr','aria-label':'التحكم بخلفية الأعمال'},
   h('button',{class:'play',type:'button',onClick:toggle,'aria-label':'إيقاف الحركة'}),
   h('span',{class:'time elapsed','aria-hidden':'true'},'00:00:00'),
   h('div',{class:'track'},h('div',{class:'ticks'}),h('div',{class:'line'}),
     h('div',{class:'segments'},...[12,5,10,16,8,7,12,4,15,11].map((flex,key)=>h('i',{key,style:{flex}}))),
     h('div',{class:'head'}),h('input',{type:'range',min:0,max:48,step:.05,value:0,'aria-label':'تقديم أو تأخير خلفية الأعمال'})),
   h('span',{class:'time duration','aria-hidden':'true'},'00:48:00'));
}
function Art(){
 return h('div',{class:'shell'},
 h('header',null,h('div',{class:'identity'},h('div',{class:'logo',role:'img','aria-label':'JAFOOR'},
   h('i',{class:'symbol'}),h('i',{class:'wordmark'})),h('span',{class:'name'},'جعفر السمان')),
   h('div',{class:'header-controls'},
     whatsappUrl ? h('a',{
       class:'whatsapp-link',href:whatsappUrl,target:'_blank',rel:'noopener noreferrer',
     },'تواصل واتساب') : null,
     fsEnabled?h('button',{class:'expand',onClick:fullscreen,'aria-label':'ملء الشاشة',title:'ملء الشاشة'}):null)),
 h('main',null,h('div',{class:'overline',lang:'en'},'JAFAR ALSAMAN'),
   h('h1',{dir:'ltr',lang:'en','aria-label':'Coming soon'},h('span',null,'COMING'),h('span',{class:'soon'},'SOON')),
   h('p',{class:'sentence','aria-label':line},h('span',{class:'reserve','aria-hidden':'true'},first,split(),last+'ـ'),h('span',{class:'typed','aria-hidden':'true'})),
   h('div',{class:'actions'},h(Action,{training:true}),h(Action,{}))),
 h(Transport),
 h('dialog',{'aria-labelledby':'notice-title','aria-describedby':'notice-text'},
   h('button',{class:'dismiss','aria-label':'إغلاق',onClick:()=>$('dialog').close()},icon('close',21)),icon('study',43),
   h('h2',{id:'notice-title'},'التسجيل قريباً'),h('p',{id:'notice-text'},'أحضّر لك تدريباً عملياً على صناعة الفيديو. ستجد رابط التسجيل هنا عند فتح باب التقديم.')));
}
render(h(Art),$('#app'));
if(fsEnabled) render(icon('expand',21),$('.expand'));
const film=$('#film'),ctx=film.getContext('2d',{alpha:false}),video=document.createElement('video'),poster=new Image();
const motion=matchMedia('(prefers-reduced-motion: reduce)');
const play=$('.play'),scrub=$('input'),timeline=$('.track'),clock=$('.elapsed'),typed=$('.typed'),notice=$('dialog');
const loop=48,clip=12;
let lastSync=-2000,enabled=!motion.matches,dragging=false,pos=0,start=0,playing=false,raf=0,lastPaint=-100,videoBlocked=false;
const mod=(a,n)=>(a%n+n)%n;
const pad=x=>String(Math.floor(x)).padStart(2,'0');
const time=t=>pad(t/60)+':'+pad(t%60)+':'+pad((t*20+0.001)%20);
const orders=[[4,3,5,0,1,2],[0,2,1,5,4,3],[5,1,0,3,2,4],[3,4,2,1,0,5]];
function resize(){
 const w=innerWidth,h=innerHeight,s=Math.min(1,1280/Math.max(w,h));
 film.width=Math.ceil(w*s);film.height=Math.ceil(h*s);paint(pos);
}
function paint(t){
 const w=film.width,H=film.height;
 if(video.seeking && video.readyState<2 && video.currentTime>0 && playing && poster.naturalWidth===0)return;
 const src=video.readyState>=2?video:poster.naturalWidth?poster:null;
 if(!src)return;
 ctx.fillStyle='#090b0c';ctx.fillRect(0,0,w,H);ctx.save();
 ctx.translate(w/2,H/2);ctx.rotate(-.165);
 const unit=Math.max(w/5.15,H/4.45),height=unit*1.51,gap=Math.max(7,unit*.052);
 const rows=Math.ceil((H+w*.19)/(2*height)+1),cols=Math.ceil((w+H*.19)/(2*unit)+1.3);
 for(let j=-rows;j<=rows;j++){
   const y=(j-.44)*height,order=orders[mod(j,4)],shift=(j%2===0?-1:1)*6*t/loop+(j%2===0?.13:.62);
   for(let i=-cols;i<=cols;i++){
     const x=(i-.56+shift-Math.floor(shift))*unit;
     if(x>w*.55+H*.1||x+unit< -w*.55-H*.1||y>H*.55+w*.1||y+height< -H*.55-w*.1)continue;
     const id=order[mod(i-Math.floor(shift),6)];
     const cw=unit-gap,ch=height-gap;
     ctx.save();ctx.beginPath();
     if(ctx.roundRect)ctx.roundRect(x,y,cw,ch,unit*.044);else ctx.rect(x,y,cw,ch);
     ctx.clip();
     ctx.drawImage(src,id%3*256+1,Math.floor(id/3)*404+2,254,400,x,y,cw,ch);
     ctx.restore();
   }
 }
 ctx.restore();
}
function caption(t){
 const phase=t%12;
 // A long reading pause separates each typing pass.
 let length=phase<3.1?Math.floor(phase/3.1*line.length):phase>11.05?Math.ceil((12-phase)/.95*line.length):line.length;
 if(motion.matches||!playing)length=line.length;
 const copy=line.slice(0,Math.max(0,length));
 if(typed.dataset.text!==copy){
   typed.dataset.text=copy;
   if(copy.length>first.length)render(h(window.preact.Fragment,null,first,split(),copy.slice(first.length+1)),typed);
   else render(copy,typed);
 }
}
function refresh(){
 paint(pos);caption(pos);
 timeline.style.setProperty('--p',pos/loop*100+'%');
 clock.textContent=time(pos);
 if(!dragging)scrub.value=pos;
 scrub.setAttribute('aria-valuetext',Math.floor(pos)+' ثانية من 48');
}
function align(){
 if(video.readyState>=1){lastSync=performance.now();video.currentTime=mod(pos,clip)}
}
function frame(now){
 if(!playing)return;
 pos=mod((now-start)/1000,loop);
 if(now-lastPaint>=1000/30-1){
   if(now-lastSync>1800 && video.readyState>=3 && !video.paused&&!video.seeking && Math.abs(mod(video.currentTime-pos+6,clip)-6)>.24)align();
   refresh();lastPaint=now;
 }
 raf=requestAnimationFrame(frame);
}
function state(){
 const next=enabled&&!document.hidden&&!notice.open&&!dragging;
 if(playing!==next){
   playing=next;cancelAnimationFrame(raf);
   if(playing){
     start=performance.now()-1000*pos;
     if(video.readyState>0)align();
     if(!videoBlocked)video.play().catch(e=>{if(e.name==='NotAllowedError')videoBlocked=true});
     raf=requestAnimationFrame(frame);
   }else video.pause();
 }
 const text=enabled?'إيقاف الحركة':'تشغيل الحركة';
 play.title=text;play.setAttribute('aria-label',text);
 render(icon(enabled?'pause':'play',18),play);
 document.body.classList.toggle('stopped',!playing);refresh();
}
function toggle(){enabled=!enabled;videoBlocked=false;state()}
function showNotice(){notice.showModal();state()}
notice.addEventListener('close',state);
notice.addEventListener('click',e=>{
 if(e.target!==notice)return;
 const r=notice.getBoundingClientRect();
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)notice.close()
});
async function fullscreen(){
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
 catch{const btn=$('.expand');if(btn)btn.hidden=true}
}
document.addEventListener('fullscreenchange',()=>{
 const btn=$('.expand');if(!btn)return;
 const full=!!document.fullscreenElement;
 btn.title=full?'تصغير الشاشة':'ملء الشاشة';btn.setAttribute('aria-label',btn.title);
 render(icon(full?'shrink':'expand',21),btn);
});
scrub.addEventListener('pointerdown',()=>{dragging=true;state()});
const release=()=>{if(dragging){dragging=false;align();state()}};
window.addEventListener('pointerup',release);
window.addEventListener('pointercancel',release);
scrub.addEventListener('input',()=>{
 pos=+scrub.value;start=performance.now()-1000*pos;align();refresh();
});
scrub.addEventListener('change',release);
window.addEventListener('resize',resize);
document.addEventListener('visibilitychange',state);
motion.addEventListener('change',e=>{enabled=!e.matches;state()});
document.addEventListener('keydown',e=>{
 if(e.code==='Space'&&!notice.open&&!e.repeat&&!e.target.closest('button,a,input')){e.preventDefault();toggle()}
});
video.muted=true;video.playsInline=true;video.loop=true;video.preload='auto';
video.addEventListener('loadeddata',()=>{if(pos>.15)align();paint(pos)});
video.addEventListener('seeked',()=>{if(!playing)paint(pos)});
poster.onload=()=>paint(pos);
poster.src='still.jpg';
video.src='reel.mp4';
resize();state();
})();
