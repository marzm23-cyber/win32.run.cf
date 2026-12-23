(function(){
"use strict";
/* Media Player 7 as the screening room: it plays Marcellus's films and lets a visitor save a frame.
   Songs live in Music. The film list comes from /json/library.json ("films"), see content/LIBRARY.md. */
var $=function(id){return document.getElementById(id)};
var films=[],base="",baseFilms=[],songs=[],clipItems=[];
var TABS=[["Now Playing"],["Media Library"],["Radio Tuner"]];
var tab=0,cur=-1,systemVol=1;
var video=document.createElement("video");video.preload="metadata";video.playsInline=true;video.id="video";
$("vis").appendChild(video);
video.onclick=function(){toggle()};
video.ondblclick=function(){if(video.requestFullscreen)video.requestFullscreen().catch(function(){})};

function fmt(s){if(!isFinite(s))return"00:00";s=Math.floor(s);return("0"+Math.floor(s/60)).slice(-2)+":"+("0"+s%60).slice(-2)}
function esc(s){var d=document.createElement("div");d.textContent=s==null?"":s;return d.innerHTML}
function setStatus(t){$("status").textContent=t}
function url(p){if(!p)return"";if(/^https?:\/\//i.test(p))return p;var q=p.replace(/^\/+/,"");return base?base.replace(/\/*$/,"/")+q:"/"+q}
function same(u){try{return new URL(u,location.href).origin===location.origin}catch(e){return true}}
function lenOf(f){return f.length||""}

/* ---- the library ---- */
/* films come from /json/library.json (or the stand-in); songs come from Music's library (tracks.js), and play here too */
function songsFrom(){var L=window.PLAYER_LIBRARY||{},al={};(L.albums||[]).forEach(function(a){al[a.id]=a});
 return(L.tracks||[]).filter(function(t){return t&&t.src}).map(function(t){var a=al[t.album]||{};
  return{kind:"audio",title:t.title||"Untitled",year:"",artist:a.artist||"",album:a.name||"",description:a.name?"From "+a.name:"",src:url(t.src),poster:"",art:url(a.art||""),length:""}})}
function filmsFrom(list){return list.filter(function(f){return f&&f.src}).map(function(f){return{kind:"video",title:f.title||"Untitled",year:f.year||"",artist:"",description:f.description||"",src:url(f.src),poster:url(f.poster),art:"",length:f.length||""}})}
function loadLibrary(){
 fetch("/json/library.json").then(function(r){return r.ok?r.json():null}).catch(function(){return null}).then(function(lib){
  /* sample rows (a whole sample file, or a row marked sample) are never shown to visitors */
  if(lib&&typeof lib==="object"&&lib.sample!==true){base=lib.media_base||"";baseFilms=filmsFrom((Array.isArray(lib.films)?lib.films:[]).filter(function(f){return f&&f.sample!==true&&(!Array.isArray(f.sites)||f.sites.indexOf("xp")>-1)}))}
  if(films.length)return done();
  /* nothing real yet: use the public-domain stand-in if the site has one */
  return fetch("/json/films-standin.json").then(function(r){return r.ok?r.json():null}).catch(function(){return null}).then(function(d){
   if(d&&Array.isArray(d.films))baseFilms=filmsFrom(d.films);
   done()})})
 function done(){songs=songsFrom();rebuild();if(films.length&&cur<0)pick(0,false);render()}}
/* the list is: a clip from another program (if any), then films, then songs */
function rebuild(){films=clipItems.concat(baseFilms,songs)}
/* A clip from the LAN Party Archive: it plays at once in this player. Only https addresses. */
function playClip(c){if(!c||typeof c.src!=="string"||!/^https:\/\//i.test(c.src))return;
 clipItems=[{kind:"video",title:String(c.title||"Clip"),year:"",artist:String(c.by||""),description:"",src:c.src,poster:"",art:"",length:"",clip:true}];
 cur=-1;rebuild();tab=0;pick(0,true)}

/* ---- screens ---- */
function renderTabs(){var n=$("tabs");n.innerHTML="";TABS.forEach(function(t,i){var b=document.createElement("button");b.className="tab";b.dataset.k=t[0].toLowerCase().replace(/ /g,"-");b.setAttribute("role","tab");b.setAttribute("aria-selected",i===tab);b.setAttribute("aria-label",t[0]);
  /* Radio Tuner keeps its place in the column; it has nothing to play yet */
  if(i===2){b.setAttribute("aria-disabled","true");b.onclick=function(){}}else b.onclick=function(){tab=i;render()};n.appendChild(b)})}
function row(f,i){return'<li tabindex="0" data-i="'+i+'" class="'+(i===cur?"cur":"")+'">'+(f.poster||f.art?'<img alt="" loading="lazy" src="'+esc(f.poster||f.art)+'">':'<span class="nopic"></span>')+'<span class="t"><b>'+esc(f.title)+'</b><i>'+esc([f.year||f.artist,lenOf(f)].filter(Boolean).join(" · "))+'</i></span></li>'}
function renderList(){var ul=$("plist");ul.innerHTML=films.map(row).join("");
 [].forEach.call(ul.querySelectorAll("li[data-i]"),function(r){r.onclick=r.ondblclick=function(){pick(+r.dataset.i,true)};r.onkeydown=function(e){if(e.key==="Enter"||e.key===" "){e.preventDefault();pick(+r.dataset.i,true)}}});
 $("plcount").textContent=films.length+(films.length===1?" item":" items")}
function render(){renderTabs();renderList();var w=$("well"),f=films[cur];
 document.body.classList.toggle("none",!films.length);
 document.body.classList.toggle("vid",tab===0&&!!f);
 document.body.classList.toggle("aud",!!f&&f.kind==="audio");
 if(!films.length){w.innerHTML='<h2>Screening room</h2><div class="empty">Nothing is screening right now.</div>';$("caption").textContent="";return}
 if(tab===0){w.innerHTML="";$("caption").textContent=f?f.title+(f.year?" ("+f.year+")":f.artist?" ("+f.artist+")":""):""}
 else{w.innerHTML='<h2>Media Library</h2><table><thead><tr><th>Title</th><th>Year / artist</th><th>Length</th></tr></thead><tbody>'+films.map(function(f,i){return'<tr tabindex="0" data-i="'+i+'" class="'+(i===cur?"sel":"")+'"><td>'+esc(f.title)+'</td><td>'+esc(f.year||f.artist)+'</td><td>'+esc(lenOf(f))+'</td></tr>'}).join("")+'</tbody></table>'+(f&&f.description?'<div class="desc">'+esc(f.description)+'</div>':"");
  [].forEach.call(w.querySelectorAll("tr[data-i]"),function(r){r.ondblclick=function(){tab=0;pick(+r.dataset.i,true)};r.onclick=function(){pick(+r.dataset.i,false)};r.onkeydown=function(e){if(e.key==="Enter"){tab=0;pick(+r.dataset.i,true)}}})}}

/* ---- playing ---- */
function pick(i,play){if(i<0||i>=films.length)return;var f=films[i],changed=cur!==i;cur=i;
 if(changed){if(!same(f.src))video.crossOrigin="anonymous";else video.removeAttribute("crossorigin");video.poster=f.poster||"";video.src=f.src;$("cover").src=f.art||"";$("seek").value=0;$("clock").textContent="00:00";setStatus("Ready")}
 if(tab!==0&&play)tab=0;render();if(play)video.play().catch(function(){setStatus("Could not play this item.")})}
function toggle(){if(cur<0){if(films.length)pick(0,true);return}if(video.paused)video.play().catch(function(){});else video.pause()}
function stop(){video.pause();if(cur>=0)video.currentTime=0;setStatus("Stopped");$("clock").textContent="00:00"}
function prev(){if(films.length)pick((cur-1+films.length)%films.length,!video.paused)}
function next(){if(films.length)pick((cur+1)%films.length,!video.paused)}
$("play").onclick=toggle;$("stop").onclick=stop;$("prev").onclick=prev;$("next").onclick=next;
$("rew").onclick=function(){video.currentTime=Math.max(0,video.currentTime-10)};
$("ffwd").onclick=function(){video.currentTime=Math.min(video.duration||0,video.currentTime+10)};
$("seek").oninput=function(){if(video.duration)video.currentTime=video.duration*this.value/1000};
function vol(){video.volume=($("mute").checked?0:$("vol").value/100)*systemVol;try{localStorage.setItem("player:vol",$("vol").value)}catch(e){}}
$("vol").oninput=vol;$("mute").onchange=vol;
try{var v=localStorage.getItem("player:vol");if(v!==null)$("vol").value=v}catch(e){}

/* playing a film stops a song in Music, and the other way round */
var chan=null;try{chan=new BroadcastChannel("xp-media");chan.onmessage=function(e){if(e.data&&e.data.from!=="film"&&!video.paused)video.pause()}}catch(e){}
video.onplay=function(){setBg();$("play").setAttribute("aria-label","Pause");if(chan)try{chan.postMessage({from:"film"})}catch(e){}makeSeekable()};
video.onpause=function(){setBg();$("play").setAttribute("aria-label","Play");if(!video.ended)setStatus(cur>=0?"Paused":"Ready")};
video.ontimeupdate=function(){if(video.duration)$("seek").value=Math.round(video.currentTime/video.duration*1000);$("clock").textContent=fmt(video.currentTime);if(!video.paused&&cur>=0)setStatus("Playing: "+films[cur].title)};
video.onloadedmetadata=function(){var f=films[cur];if(f&&!f.length&&isFinite(video.duration)){f.length=fmt(video.duration).replace(/^0/,"");renderList()}};
video.onended=function(){if(cur+1<films.length)pick(cur+1,true);else setStatus("Stopped")};
video.onerror=function(){if(cur>=0)setStatus("Could not load: "+films[cur].title)};
/* Cloudflare Pages sends whole files and cannot start mid-film, so the browser refuses to jump (seekable is empty).
   When that happens, once the film is playing, fetch it and play it from memory, where jumping always works. */
var swapping="";
function freeSeek(){var r=video.seekable,d=video.duration;return!!(r.length&&isFinite(d)&&r.end(r.length-1)>=d-1)}
function makeSeekable(){var src=video.src,id=cur;if(!src||/^blob:/i.test(src)||freeSeek()||swapping===src)return;swapping=src;
 fetch(src,video.crossOrigin?{mode:"cors"}:{}).then(function(r){return r.blob()}).then(function(b){if(cur!==id||video.src!==src)return;var pos=video.currentTime,was=!video.paused,u=URL.createObjectURL(b);
  video.addEventListener("loadedmetadata",function once(){video.removeEventListener("loadedmetadata",once);try{video.currentTime=pos}catch(e){}if(was)video.play().catch(function(){})});video.src=u}).catch(function(){})}

/* ---- save this frame ---- */
function saveFrame(){var f=films[cur];if(!f)return;
 if(video.readyState<2||!video.videoWidth){setStatus("Press Play, then pause on the frame you want.");return}
 var c=document.createElement("canvas");c.width=video.videoWidth;c.height=video.videoHeight;
 try{c.getContext("2d").drawImage(video,0,0,c.width,c.height);
  c.toBlob(function(b){if(!b){setStatus("This film cannot give out a frame from here.");return}
   var a=document.createElement("a"),name=(f.title||"film").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")+"-"+fmt(video.currentTime).replace(":","m")+"s.png";
   a.href=URL.createObjectURL(b);a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(a.href)},4000);setStatus("Saved a frame from "+f.title+" at "+fmt(video.currentTime))},"image/png")}
 catch(e){setStatus("This film cannot give out a frame from here.")}}
$("save").onclick=saveFrame;

window.addEventListener("message",function(e){if(e.origin!==location.origin)return;if(e.data&&e.data.type==="music:system-volume"){systemVol=Math.max(0,Math.min(1,+e.data.value||0));vol()}else if(e.data&&e.data.type==="wmp:clip")playClip(e.data.clip)});
try{var cp=new URLSearchParams(location.search).get("clip");if(cp)playClip(JSON.parse(cp))}catch(e){}
function fullscreen(){if(video.requestFullscreen)video.requestFullscreen().catch(function(){})}
/* Menu bar: only items that do something */
var MENUS=[["File",[["Save this frame",saveFrame],["Close",function(){try{parent.postMessage({type:"music:close"},location.origin)}catch(e){}}]]],
 ["View",[["Now Playing",function(){tab=0;render()}],["Media Library",function(){tab=1;render()}],["Full screen",fullscreen]]],
 ["Play",[["Play / Pause",toggle],["Stop",stop],["Previous film",prev],["Next film",next]]]];
var mb=$("menubar");MENUS.forEach(function(m){var d=document.createElement("div");d.className="mn";var b=document.createElement("button");b.textContent=m[0];b.setAttribute("aria-haspopup","true");
 var dd=document.createElement("div");dd.className="dd";m[1].forEach(function(it){var x=document.createElement("button");x.textContent=it[0];x.onclick=function(){d.classList.remove("o");it[1]()};dd.appendChild(x)});
 b.onclick=function(e){e.stopPropagation();var o=d.classList.contains("o");[].forEach.call(mb.querySelectorAll(".mn.o"),function(n){n.classList.remove("o")});if(!o)d.classList.add("o")};d.appendChild(b);d.appendChild(dd);mb.appendChild(d)});
document.addEventListener("click",function(){[].forEach.call(mb.querySelectorAll(".mn.o"),function(n){n.classList.remove("o")})});
document.addEventListener("keydown",function(e){if(e.key==="Escape")[].forEach.call(mb.querySelectorAll(".mn.o"),function(n){n.classList.remove("o")})});
function setBg(h){var i=$("ctlbg");if(i)i.src="skin/controls-"+(h?"hover":video.paused?"paused":"playing")+".png"}
$("play").onmouseenter=function(){if(video.paused)setBg(1)};$("play").onmouseleave=function(){setBg()};
vol();render();loadLibrary();
})();
