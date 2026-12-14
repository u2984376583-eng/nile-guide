'use strict';
const $=s=>document.getElementById(s), M=$('main'), a=$('audio'), tracks=NILE.stops, byId=Object.fromEntries(tracks.map(x=>[x.id,x]));
const uniq=arr=>[...new Set(arr)], groups=uniq(tracks.map(t=>t.place)), pick=g=>tracks.filter(t=>t.place===g);
const SPEEDS=['0.75','0.85','1','1.15','1.25','1.5','1.75','2'];
const fmt=n=>Math.floor((n||0)/60)+':'+String(Math.floor((n||0)%60)).padStart(2,'0');
const fmtTotal=sec=>{let m=Math.round((sec||0)/60),h=Math.floor(m/60),r=m%60;return h?h+' 小时 '+(r?r+' 分':''):m+' 分钟'};
let P={times:{},done:{},speed:'1',auto:false,theme:'',font:18},i=-1,city='',drag=false,query='',pending=0,canStore=true;
try{Object.assign(P,JSON.parse(localStorage.getItem('nile-v1')||'{}'))}catch{canStore=false}
if(!SPEEDS.includes(String(P.speed)))P.speed='1';
else P.speed=String(P.speed);
function save(){try{localStorage.setItem('nile-v1',JSON.stringify(P))}catch{canStore=false}}
function applyTheme(){
  const dark=P.theme==='dark';
  document.documentElement?.setAttribute?.('data-theme',dark?'dark':'light');
  const meta=$('theme-meta');if(meta&&meta.setAttribute)meta.setAttribute('content',dark?'#15120f':'#faf5ea');
  const btn=$('themeBtn');if(btn)btn.textContent=dark?'☀ 日间':'☾ 暗夜';
}
function applyFont(){
  const sz=Math.min(22,Math.max(15,Number(P.font)||18));P.font=sz;
  document.documentElement?.style?.setProperty?.('--prose-size',sz+'px');
}
function applyRate(){
  const r=Number(P.speed)||1;
  a.defaultPlaybackRate=r;a.playbackRate=r;
  if('preservesPitch'in a)a.preservesPitch=true;
  if('webkitPreservesPitch'in a)a.webkitPreservesPitch=true;
}
function fmtSpeed(v){const n=Number(v)||1;return (Number.isInteger(n)?n+'.0':String(n))+'×'}
function setSpeed(val){
  const s=SPEEDS.includes(String(val))?String(val):'1';
  P.speed=s;
  if($('speed'))$('speed').value=s;
  if($('spdVal'))$('spdVal').textContent=fmtSpeed(s);
  applyRate();save();showTime();paint();
}
function bumpSpeed(delta){
  let idx=SPEEDS.indexOf(String(P.speed));if(idx<0)idx=2;
  idx=Math.min(SPEEDS.length-1,Math.max(0,idx+delta));
  setSpeed(SPEEDS[idx]);
}
const done=x=>P.done[x.id]?'✓ 已听':P.times[x.id]>1?'听到 '+fmt(P.times[x.id]):fmt(x.duration);
function row(x){
  const active=tracks[i]===x,playing=active&&!a.paused;
  const tag=playing?'<span class="badge playing">播放中</span>':x.essential?'<span class="badge">精华</span>':'';
  return '<a class="row '+(active?'active':'')+'" href="#'+x.id+'"><span class="num">'+x.id+'</span><span class="grow"><b>'+x.title+tag+'</b><span class="sub">'+x.loc+'</span></span><small class="done">'+done(x)+'</small></a>';
}
function anchors(arr){return arr.map(k=>'<a target="_blank" rel="noopener noreferrer" href="'+NILE.refs[k][1]+'">'+NILE.refs[k][0]+' ↗</a>').join('')}
function notice(x){return x.id.startsWith('D')?'<details><summary>展区与馆藏号怎么用</summary><p>'+NILE.museum+'</p><div class="sources">'+anchors(['gem2','gem3'])+'</div></details>':x.place==='底比斯与帝王谷'?'<details><summary>帝王谷 · 加票、开放与限制</summary><p>'+NILE.notice+'</p><div class="sources">'+anchors(['val','tix'])+'</div></details>':''}
function figure(x){return '<figure><img src="'+x.img+'" alt="'+x.cap+'"><figcaption>'+x.cap+'</figcaption></figure>'}
function fold(s){
  return s.toLowerCase()
    .replace(/[\s·、.\-]/g,'')
    .replaceAll('拉姆西斯','拉美西斯')
    .replaceAll('卡尔纳克','卡纳克')
    .replaceAll('哈特谢普苏特女王','哈特谢普苏特')
    .replaceAll('女王庙','哈特谢普苏特神庙')
    .replaceAll('女法老庙','哈特谢普苏特神庙')
    .replaceAll('图坦卡门','图坦卡蒙')
    .replaceAll('ramses','ramesses')
    .replaceAll('吉萨金字塔','吉萨')
    .replaceAll('埃及艳后','克娄巴特拉')
    .replaceAll('克利奥帕特拉','克娄巴特拉')
    .replaceAll('人面狮身','狮身人面像')
    .replaceAll('大埃博','大埃及博物馆')
    .replaceAll('阿肯那顿','埃赫那吞')
    .replaceAll('纯金棺','纯金内棺');
}
const search=q=>tracks.filter(x=>fold([x.id,x.title,x.city,x.place,x.loc,x.body].join(' ')).includes(fold(q)));
function results(){
  const out=$('results');if(!out)return;
  if(query.trim()){
    let r=search(query);
    let empty='<div class="sub" style="margin-top:8px">没有找到匹配项，试试热门关键词：</div><div class="tags">'+['KV62','阿蒙','黄金面具','胡夫','GEM 45815','太阳船'].map(k=>'<button type="button" class="chip" data-hot="'+k+'">'+k+'</button>').join('')+'</div>';
    out.innerHTML='<h3>'+r.length+' 个匹配站点</h3>'+r.map(row).join('')+(r.length?'':empty);
    out.querySelectorAll('[data-hot]').forEach(b=>b.onclick=()=>{query=b.dataset.hot;if($('query'))$('query').value=query;results()});
    return;
  }
  const tabs=[['','全部'],['★','★ 必听精华'],['行前','行前'],['卢克索','卢克索'],['赫尔格达','赫尔格达'],['开罗','开罗']];
  let html='<nav>'+tabs.map(([c,lbl])=>'<button type="button" data-city="'+c+'" class="'+(c===city?'on':'')+'">'+lbl+'</button>').join('')+'</nav>';
  if(city==='★'){
    const ess=tracks.filter(t=>t.essential);
    html+='<aside>行程时间紧或行前飞机预习时，优先听这 '+ess.length+' 段核心精华（共约 '+fmtTotal(ess.reduce((n,t)=>n+t.duration,0))+'）。</aside>';
    for(const area of uniq(ess.map(t=>t.city))){
      const list=ess.filter(t=>t.city===area);
      html+='<h2>'+area+'</h2>'+list.map(row).join('');
    }
  }else{
    for(const area of uniq(tracks.map(t=>t.city))){
      if(!area.startsWith(city))continue;
      html+='<h2>'+area+'</h2><div class="list">';
      for(let j=0;j<groups.length;j++){
        const G=pick(groups[j]),x=G[0];if(x.city!==area)continue;
        const doneN=G.filter(t=>P.done[t.id]).length;
        html+='<a class="card" href="#p'+j+'"><img alt="" src="'+x.img+'"><div class="grow"><b>'+x.place+'</b><span class="sub">'+G.length+' 站 · '+Math.max(1,Math.round(G.reduce((n,t)=>n+t.duration,0)/60))+' 分钟'+(doneN?' · 已听 '+doneN+'/'+G.length:'')+'</span></div><span class="arrow">›</span></a>';
      }
      html+='</div>';
    }
  }
  out.innerHTML=html;
  out.querySelectorAll('button[data-city]').forEach(b=>b.onclick=()=>{city=b.dataset.city;results()});
}
const homeLink='<a class="back" href="#home">‹ 全部景点</a>';
function render(){
  let key=location.hash.slice(1),x=byId[key];window.scrollTo(0,0);
  if(key==='offline'){offlinePage();return}
  if(x){
    const j=tracks.indexOf(x),g=groups.indexOf(x.place),isDone=!!P.done[x.id];
    M.innerHTML='<a class="back" href="#p'+g+'">‹ '+x.place+'</a><div class="sub">'+x.id+'　'+x.loc+(x.essential?'　·　★ 必听精华':'')+'</div><h1>'+x.title+'</h1>'
      +'<div class="tools">'
        +'<button type="button" class="solid" id="listen"></button>'
        +'<button type="button" class="outline" id="restart">从头播放</button>'
        +'<div class="speed-box" role="group" aria-label="调整语速"><button type="button" id="spdDown" aria-label="减慢语速">−</button><button type="button" class="spd-val" id="spdVal" title="点此恢复 1.0×">'+fmtSpeed(P.speed)+'</button><button type="button" id="spdUp" aria-label="加快语速">+</button></div>'
        +'<button type="button" class="outline'+(isDone?' is-done':'')+'" id="markDone">'+(isDone?'✓ 已听':'标记已听')+'</button>'
        +'<label><input type="checkbox" id="chain" '+(P.auto?'checked':'')+'>自动连播</label>'
      +'</div>'
      +notice(x)+figure(x)
      +'<div class="prose-head"><span class="sub">讲解逐字稿</span><div class="font-ctrl"><button type="button" id="fontDown" aria-label="缩小字号">A−</button><button type="button" id="fontUp" aria-label="放大字号">A+</button></div></div>'
      +'<article class="prose">'+x.body.split('\n\n').map(v=>'<p>'+v+'</p>').join('')+'</article>'
      +'<h2>资料与实物图录</h2><div class="sub">打开外部来源需要网络 · 2026.12.14 核查</div><div class="sources">'+anchors(x.refs)+'</div>'
      +'<div class="tracknav">'+(j?'<a href="#'+tracks[j-1].id+'">‹ 上一站</a>':'<span></span>')+'<a href="#p'+g+'">分站目录</a>'+(j<tracks.length-1?'<a href="#'+tracks[j+1].id+'">下一站 ›</a>':'<span></span>')+'</div>';
    $('listen').onclick=()=>i===j?toggle():loadTrack(j,true);
    $('restart').onclick=()=>{P.times[x.id]=0;loadTrack(j,true,true)};
    $('chain').onchange=e=>{P.auto=e.target.checked;save()};
    if($('spdDown'))$('spdDown').onclick=()=>bumpSpeed(-1);
    if($('spdUp'))$('spdUp').onclick=()=>bumpSpeed(1);
    if($('spdVal'))$('spdVal').onclick=()=>setSpeed('1');
    if($('markDone'))$('markDone').onclick=()=>{if(P.done[x.id])delete P.done[x.id];else{P.done[x.id]=true;P.times[x.id]=0}save();render()};
    if($('fontDown'))$('fontDown').onclick=()=>{P.font=(Number(P.font)||18)-1;applyFont();save()};
    if($('fontUp'))$('fontUp').onclick=()=>{P.font=(Number(P.font)||18)+1;applyFont();save()};
    paint();return;
  }
  if(/^p\d+$/.test(key)&&groups[+key.slice(1)]){
    let g=groups[+key.slice(1)],r=pick(g),doneN=r.filter(t=>P.done[t.id]).length,totalS=r.reduce((n,t)=>n+t.duration,0);
    let nextStop=r.find(t=>!P.done[t.id])||r[0],nextIdx=tracks.indexOf(nextStop);
    M.innerHTML=homeLink+'<div class="sub">'+r[0].city+'　/　'+r.length+' 站　·　约 '+fmtTotal(totalS)+'　·　已听 '+doneN+'/'+r.length+'</div>'
      +'<h1>'+g+'</h1>'
      +'<div class="pbar"><i style="width:'+Math.round(doneN/r.length*100)+'%"></i></div>'
      +'<div class="tools"><button type="button" class="solid" id="playGroup">'+(doneN&&doneN<r.length?'继续收听（'+nextStop.id+'）':'顺序收听本景点')+'</button>'
      +'<div class="speed-box" role="group" aria-label="调整语速"><button type="button" id="spdDown" aria-label="减慢语速">−</button><button type="button" class="spd-val" id="spdVal" title="点此恢复 1.0×">'+fmtSpeed(P.speed)+'</button><button type="button" id="spdUp" aria-label="加快语速">+</button></div></div>'
      +figure(r[0])+notice(r[0])+r.map(row).join('')+'<div class="tracknav">'+homeLink+'</div>';
    if($('playGroup'))$('playGroup').onclick=()=>{P.auto=true;save();loadTrack(nextIdx,true);location.hash=nextStop.id};
    if($('spdDown'))$('spdDown').onclick=()=>bumpSpeed(-1);
    if($('spdUp'))$('spdUp').onclick=()=>bumpSpeed(1);
    if($('spdVal'))$('spdVal').onclick=()=>setSpeed('1');
    return;
  }
  let last=byId[P.last],totalDur=tracks.reduce((n,t)=>n+t.duration,0),doneCount=Object.keys(P.done).length;
  M.innerHTML='<div class="hero"><img src="img/nile.svg" alt="尼罗河帆船与金字塔示意"><span>埃及 · 私人中文导览</span></div>'
    +'<div class="meta-bar"><div class="sub">'+tracks.length+' 段　·　'+fmtTotal(totalDur)+'　·　已听 '+doneCount+'/'+tracks.length+'</div>'
    +'<div class="speed-box" role="group" aria-label="默认语速"><button type="button" id="spdDown" aria-label="减慢语速">−</button><button type="button" class="spd-val" id="spdVal" title="当前语速，点击恢复 1.0×">'+fmtSpeed(P.speed)+'</button><button type="button" id="spdUp" aria-label="加快语速">+</button></div></div>'
    +'<div class="pbar"><i style="width:'+Math.round(doneCount/tracks.length*100)+'%"></i></div>'
    +(last?'<a class="resume" href="#'+last.id+'"><span class="grow"><small>上次收听　'+last.id+'　'+done(last)+'</small><b>'+last.title+'</b></span>›</a>':'')
    +(!canStore?'<aside>当前环境无法保存进度。</aside>':'')
    +'<input aria-label="搜索讲解" type="search" id="query" placeholder="搜索墓号、法老、神祇、文物或关键词">'
    +'<section id="results"></section>'
    +'<aside>首次使用请进「离线中心」完成下载与校验。进帝王谷墓室或博物馆昏暗展厅时，可点右上「☾ 暗夜」切换低眩光护眼模式。</aside>';
  $('query').value=query;$('query').oninput=e=>{query=e.target.value;results()};
  if($('spdDown'))$('spdDown').onclick=()=>bumpSpeed(-1);
  if($('spdUp'))$('spdUp').onclick=()=>bumpSpeed(1);
  if($('spdVal'))$('spdVal').onclick=()=>setSpeed('1');
  results();
}
function record(){
  if(i<0||pending||!a.currentTime)return;
  let x=tracks[i],d=a.duration||x.duration;
  if(d>0&&d-a.currentTime<=2){P.done[x.id]=true;P.times[x.id]=0}
  else P.times[x.id]=a.ended?0:a.currentTime;
  save();
}
function paint(){
  $('play').innerHTML='<svg viewBox="0 0 24 24"><path d="'+(a.paused?'M6 3L21 12L6 21Z':'M5 3H10V21H5ZM14 3H19V21H14Z')+'"/></svg>';
  $('play').ariaLabel=a.paused?'播放':'暂停';
  let x=byId[location.hash.slice(1)];
  if(x&&$('listen')){
    const r=Number(P.speed)||1,eff=x.duration/r;
    $('listen').textContent=(x===tracks[i]&&!a.paused?'暂停':P.times[x.id]>1?'继续收听':'播放讲解')+'　'+fmt(eff);
  }
  if(navigator.mediaSession&&i>=0)navigator.mediaSession.playbackState=a.paused?'paused':'playing';
}
function showTime(){
  if(i<0)return;
  let v=pending||a.currentTime||0,d=a.duration||tracks[i].duration,r=Number(P.speed)||1;
  if(!drag){
    $('elapsed').textContent=fmt(v);
    $('seek').max=d;$('seek').value=v;
    const pct=d>0?Math.min(100,Math.max(0,v/d*100)).toFixed(1)+'%':'0%';
    $('seek').style?.setProperty?.('--pct',pct);
  }
  $('total').textContent=r===1?fmt(d):fmt(d)+' ('+fmt(Math.max(0,(d-v)/r))+')';
  if(navigator.mediaSession?.setPositionState&&d>0)try{navigator.mediaSession.setPositionState({duration:d,position:Math.min(v,d),playbackRate:a.playbackRate})}catch{}
}
function play(){
  let src=a.src;$('error').textContent='';
  applyRate();
  a.play().then(()=>{applyRate()}).catch(e=>{if(src===a.src&&e.name!=='AbortError')$('error').textContent='请再点播放，或前往离线中心检查音频。'});
}
function toggle(){if(i<0)return;a.paused?play():a.pause()}
function loadTrack(j,start=false,restart=false){
  let x=tracks[j];if(!x)return;
  if(!restart)record();a.pause();i=j;P.last=x.id;save();pending=restart?0:Math.min(P.times[x.id]||0,Math.max(0,x.duration-1));
  $('dock').hidden=false;$('error').textContent='';$('current').textContent=x.id+'　'+x.title;$('current').href='#'+x.id;
  $('prev').disabled=j===0;$('next').disabled=j===tracks.length-1;
  a.src=x.src;applyRate();a.load();
  if('mediaSession'in navigator&&window.MediaMetadata)try{navigator.mediaSession.metadata=new MediaMetadata({title:x.id+' '+x.title,artist:x.place,album:'尼罗河 · Nile Guide',artwork:[{src:new URL('img/i512.png',document.baseURI).href,sizes:'512x512',type:'image/png'}]})}catch{}
  showTime();paint();if(start)play();
}
function step(d){if(!tracks[i+d])return;let viewing=!!byId[location.hash.slice(1)];loadTrack(i+d,true);if(viewing)location.hash=tracks[i].id}
function seek(t){
  if(i<0)return;
  pending=0;
  const target=Math.min(a.duration||tracks[i].duration,Math.max(0,t));
  try{a.currentTime=target}catch{pending=target}
  P.times[tracks[i].id]=target;save();showTime();
}
a.onloadedmetadata=()=>{if(pending)seek(pending);applyRate();showTime()};
a.onplaying=()=>{applyRate();paint()};
a.ontimeupdate=()=>{showTime();if(i>=0&&!a.ended&&Math.floor(P.times[tracks[i].id]||0)!==Math.floor(a.currentTime))record()};
a.onplay=()=>{applyRate();paint()};
a.onpause=()=>{record();paint()};
a.onended=()=>{
  let x=tracks[i];P.done[x.id]=true;P.times[x.id]=0;save();
  if(P.auto&&tracks[i+1])step(1);
  else{paint();if($('results'))results();if(/^#p[0-9]+$/.test(location.hash)){let y=window.scrollY;render();window.scrollTo(0,y)}}
};
a.onerror=()=>{$('error').textContent='无法读取音频，请打开离线中心校验或使用 MP3 备份。'};
$('speed').value=P.speed;
$('speed').onchange=e=>{setSpeed(e.target.value)};
$('seek').oninput=e=>{
  drag=true;const v=+e.target.value,d=a.duration||(i>=0?tracks[i].duration:100);
  $('elapsed').textContent=fmt(v);
  $('seek').style?.setProperty?.('--pct',(d>0?v/d*100:0).toFixed(1)+'%');
};
$('seek').onchange=e=>{drag=false;seek(+e.target.value)};
$('seek').onpointercancel=()=>{drag=false};
$('prev').onclick=()=>step(-1);$('next').onclick=()=>step(1);$('minus').onclick=()=>seek(a.currentTime-15);$('plus').onclick=()=>seek(a.currentTime+15);$('play').onclick=toggle;
if($('themeBtn'))$('themeBtn').onclick=()=>{P.theme=P.theme==='dark'?'light':'dark';applyTheme();save()};
if(navigator.mediaSession)for(let [k,fn] of Object.entries({play,pause:()=>a.pause(),previoustrack:()=>step(-1),nexttrack:()=>step(1),seekbackward:()=>seek(a.currentTime-15),seekforward:()=>seek(a.currentTime+15),seekto:d=>seek(d.seekTime)}))try{navigator.mediaSession.setActionHandler(k,fn)}catch{}
window.addEventListener('pagehide',record);
document.addEventListener('visibilitychange',record);
window.addEventListener('keydown',e=>{
  const tag=e.target?.tagName;if(tag==='INPUT'||tag==='TEXTAREA'||tag==='SELECT')return;
  if(e.code==='Space'&&i>=0){e.preventDefault();toggle()}
  else if(e.code==='ArrowLeft'&&i>=0){e.preventDefault();seek(a.currentTime-15)}
  else if(e.code==='ArrowRight'&&i>=0){e.preventDefault();seek(a.currentTime+15)}
  else if(e.key==='[')bumpSpeed(-1);
  else if(e.key===']')bumpSpeed(1);
});
$('brand').onclick=()=>{city='';query='';if(location.hash==='#home')render()};
window.addEventListener('hashchange',render);
const local=location.protocol==='file:',readyPwa=!local&&window.isSecureContext&&'serviceWorker'in navigator&&'caches'in window;
let worker=null,busy=false,verified=0,info='',pct=0;
const base=p=>new URL(p,document.baseURI).href,resources=[...FILES,['inventory.js',0,'']],count=resources.length;
async function digest(b){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b))).map(x=>x.toString(16).padStart(2,'0')).join('')}
function report(msg,n=verified){
  info=msg;pct=n;
  $('state').textContent=local?'本地版':busy?'校验 '+n+'/'+count:verified===count&&navigator.serviceWorker?.controller?'✓ 已离线就绪':'↓ 离线中心';
  if($('result')){$('result').textContent=info;$('progress').value=n;$('download').disabled=busy||!readyPwa;$('verify').disabled=busy||!readyPwa}
}
function offlinePage(){
  M.innerHTML=homeLink+'<h1>离线中心</h1><p>'+tracks.length+' 段录音、讲稿、图示和播放器，约 '+Math.ceil(FILES.reduce((s,f)=>s+f[1],0)/1e6)+' MB。</p><progress id="progress" max="'+count+'"></progress><div id="result" role="status"></div><div class="tools"><button type="button" class="solid" id="download">下载并校验</button><button type="button" class="outline" id="verify">仅校验</button></div><aside>'+(local?'本地文件版直接读取同一目录下的录音。请保留整个 web 文件夹。iPhone 请使用 HTTPS 版或随附的 EPUB、MP3。':!readyPwa?'此环境不支持离线缓存，请换用 Safari 和有效 HTTPS 地址。':'在 iPhone 上先添加到主屏幕，再从主屏幕启动并下载。保持前台直到显示全部通过。下载被中断时重新点下载即可续传。出门前请关网、退出并重开，试播三个不同景点。系统可能清理网页缓存，另存 MP3 更稳妥。')+'</aside><div><button type="button" class="chip" id="selftest">飞行模式下进行本机自检</button><p id="proof" class="sub" role="status">逐段解码并检查图片，约需几十秒，不会播放声音。</p></div><h2>票务快照</h2><aside>'+NILE.notice+'</aside><div class="sources">'+anchors(['val','tix','gem2'])+'</div><h2>隐私和出处</h2><p>无需账号。不使用统计、定位、广告或远程配音。进度、语速、字号与日夜模式仅保存在本设备的当前浏览环境。点击来源将访问相应外部网站。配音采用微软神经网络中文人声（zh-CN-XiaoxiaoNeural）预先离线合成，图示为本项目原创。</p>';
  $('selftest').onclick=deviceCheck;$('selftest').disabled=!readyPwa;$('download').onclick=()=>check(true);$('verify').onclick=()=>check(false);report(info||'尚未校验',pct);
}
async function check(repair){
  if(!readyPwa||busy)return;
  busy=true;verified=0;
  try{
    report('正在准备离线存储…');if(!worker)throw Error('离线服务未启动，请刷新重试');
    await worker;await Promise.race([navigator.serviceWorker.ready,new Promise((_,bad)=>setTimeout(()=>bad(Error('离线服务未就绪，请刷新')),12000))]);
    const cache=await caches.open(BUILD),bad=[];let scanned=0;
    for(const [path,len,hash] of resources){
      const key=base(path);
      const valid=async r=>{if(!r||r.status!==200)return false;let buf=await r.arrayBuffer();
        if(hash)return buf.byteLength===len&&await digest(buf)===hash;
        return new TextDecoder().decode(buf)===inventorySource()};
      try{
        let ok=await valid(await cache.match(key));
        if(!ok&&repair){
          const res=await fetch(key,{cache:'no-store',headers:{'X-Nile-Reload':'1'}});
          if(await valid(res.clone())){await cache.put(key,res);ok=await valid(await cache.match(key))}
        }
        if(ok)verified++;else bad.push(path);
      }catch(err){bad.push(path+' '+err.message)}
      report((repair?'下载与校验 ':'验证 ')+(++scanned)+' / '+count+'　'+path,scanned);
    }
    busy=false;
    if(!bad.length){
      report('已通过 '+count+' / '+count+'，'+tracks.length+' 段录音完整。'+(navigator.serviceWorker.controller?'请开启飞行模式重开测试。':'请重新打开后再校验。'));
      for(const name of await caches.keys())if(name.startsWith('nile-audio-v1-')&&name!==BUILD)await caches.delete(name);
    }else report('通过 '+verified+' / '+count+'。请联网后下载修复。待修复 '+bad.slice(0,4).join('、'),verified);
  }catch(e){busy=false;report('校验未完成。'+e.message)}
}
applyTheme();applyFont();
if(readyPwa){worker=navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'});worker.then(()=>{if(!busy)check(false)}).catch(()=>{worker=null;report('离线服务注册失败，请联网刷新并检查 HTTPS。')});navigator.serviceWorker.addEventListener('controllerchange',()=>report(info,pct))}
if(byId[P.last])loadTrack(tracks.indexOf(byId[P.last]));
render();
async function deviceCheck(){
  const result=$('proof'),btn=$('selftest');btn.disabled=true;
  let ctx;
  try{
    if(busy||verified!==count||!navigator.serviceWorker.controller)throw Error('请先完成离线校验。');
    if(navigator.onLine)throw Error('先打开飞行模式并关闭 Wi-Fi，重开应用后再点此处。');
    ctx=new (window.AudioContext||window.webkitAudioContext)();
    const ok=await fetch('./index.html',{cache:'no-store'});
    if(!(await ok.text()).includes('id="main"'))throw Error('首页不可用');
    const pics=uniq(tracks.map(t=>t.img));
    for(const file of pics){const pic=new Image();pic.src=file;await pic.decode();if(!pic.naturalWidth)throw Error(file)}
    for(let j=0;j<tracks.length;j++){
      const t=tracks[j];result.textContent='已加载图示，正在解码 '+t.id+'（'+(j+1)+' / '+tracks.length+'）';
      const range=await fetch(t.src,{headers:{Range:'bytes=0-1'}});if(range.status!==206||(await range.arrayBuffer()).byteLength!==2)throw Error(t.id+' 分段读取失败');
      const res=await fetch(t.src);if(!res.ok)throw Error(t.id+' 读取失败');
      const decoded=await ctx.decodeAudioData(await res.arrayBuffer());if(Math.abs(decoded.duration-t.duration)>1)throw Error(t.id+' 时长不符');
    }
    result.textContent='本机离线自检通过。首页、'+pics.length+' 张图示、'+tracks.length+' 段音频解码与分段读取正常。请再手动试听并锁屏测试。';
  }catch(e){result.textContent='自检未完成。'+e.message}
  finally{if(ctx)ctx.close().catch(()=>{});btn.disabled=false}
}
