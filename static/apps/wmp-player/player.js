(function(){
"use strict";
var $=function(id){return document.getElementById(id)};
var tracks=(window.PLAYER_TRACKS||[]).slice();
var TABS=[["Now Playing",1],["Media Guide",0],["CD Audio",0],["Media Library",1],["Radio Tuner",0],["Portable Device",0],["Skin Chooser",0]];
var tab=0,cur=-1,audio=document.createElement("video");audio.preload="none";audio.playsInline=true;audio.id="video";$("vis").appendChild(audio);audio.onclick=function(){toggle()};audio.ondblclick=function(){if(audio.requestFullscreen)audio.requestFullscreen().catch(function(){})}; // no autoplay: nothing loads until Play
var systemVol=1;
function fmt(s){if(!isFinite(s))return"00:00";s=Math.floor(s);return("0"+Math.floor(s/60)).slice(-2)+":"+("0"+s%60).slice(-2)}
function esc(s){var d=document.createElement("div");d.textContent=s==null?"":s;return d.innerHTML}
function setStatus(t){$("status").textContent=t}
function renderTabs(){var n=$("tabs");n.innerHTML="";TABS.forEach(function(t,i){var b=document.createElement("button");b.className="tab"+(t[1]?"":" slot");b.dataset.k=t[0].toLowerCase().replace(/ /g,"-");b.setAttribute("role","tab");b.setAttribute("aria-selected",i===tab);b.innerHTML=esc(t[0]).replace(" "," <br>");b.setAttribute("aria-label",t[0]);
 if(t[1])b.onclick=function(){tab=i;render()};else{b.setAttribute("aria-disabled","true");b.title="Empty slot: not part of this player";b.onclick=function(){setStatus("[Slot] "+t[0]+" is not part of this player.")}}n.appendChild(b)})}
function renderPlaylist(){var ul=$("plist");
 if(!tracks.length){ul.innerHTML='<li class="empty">[Slot: no songs yet]</li>'}
 else{ul.innerHTML=tracks.map(function(t,i){return'<li tabindex="0" data-i="'+i+'" class="'+(i===cur?"cur":"")+'"><span>'+esc(t.title)+'</span><span>'+esc(t.dur||"")+'</span></li>'}).join("");
  [].forEach.call(ul.querySelectorAll("li[data-i]"),function(r){r.ondblclick=function(){load(+r.dataset.i,true)};r.onkeydown=function(e){if(e.key==="Enter")load(+r.dataset.i,true)}})}
 $("plcount").textContent=tracks.length+(tracks.length===1?" song":" songs")}
function render(){renderTabs();renderPlaylist();var w=$("well");document.body.classList.toggle("vid",tab===0&&cur>=0&&!!(tracks[cur]&&tracks[cur].video));
 if(tab===0){var t=tracks[cur];w.innerHTML=t?'<div class="sub">'+(audio.paused?"Ready":"Playing")+'</div><h2>'+esc(t.title)+'</h2><div class="sub">'+esc(t.artist||"")+(t.album?" &middot; "+esc(t.album):"")+'</div>'+(t.art?'<img class="cover" alt="" src="'+esc(t.art)+'">':"")+'<div class="slotbox">[Slot: visualization]</div>'
  :'<div class="sub">Ready</div><h2>Now Playing</h2><div class="slotbox">[Slot: no songs yet. Waiting on Marcellus\'s music.]</div>'}
 else{if(!tracks.length){w.innerHTML='<h2>Media Library</h2><div class="slotbox">[Slot: no songs yet. Waiting on Marcellus\'s music.]</div>'}
  else{w.innerHTML='<h2>Media Library</h2><table><thead><tr><th>#</th><th>Title</th><th>Artist</th><th>Album</th></tr></thead><tbody>'+tracks.map(function(t,i){return'<tr tabindex="0" data-i="'+i+'" class="'+(i===cur?"sel":"")+'"><td>'+(i+1)+'</td><td>'+esc(t.title)+'</td><td>'+esc(t.artist)+'</td><td>'+esc(t.album)+'</td></tr>'}).join("")+'</tbody></table>';
   [].forEach.call(w.querySelectorAll("tr[data-i]"),function(r){r.ondblclick=function(){load(+r.dataset.i,true)};r.onclick=function(){[].forEach.call(w.querySelectorAll("tr.sel"),function(x){x.className=""});r.className="sel"};r.onkeydown=function(e){if(e.key==="Enter")load(+r.dataset.i,true)}})}}}
function load(i,play){if(i<0||i>=tracks.length)return;cur=i;audio.src=tracks[i].src;render();if(play)audio.play().catch(function(){setStatus("Could not play this file.")})}
function toggle(){if(cur<0){if(tracks.length)load(0,true);else setStatus("[Slot] No songs yet.");return}if(audio.paused)audio.play();else audio.pause()}
function stop(){audio.pause();if(cur>=0)audio.currentTime=0;setStatus("Stopped");$("clock").textContent="00:00"}
function prev(){if(tracks.length)load((cur-1+tracks.length)%tracks.length,!audio.paused)}
function next(){if(tracks.length)load((cur+1)%tracks.length,!audio.paused)}
$("play").onclick=toggle;$("stop").onclick=stop;$("prev").onclick=prev;$("next").onclick=next;
$("rew").onclick=function(){audio.currentTime=Math.max(0,audio.currentTime-10)};
$("ffwd").onclick=function(){audio.currentTime=Math.min(audio.duration||0,audio.currentTime+10)};
$("seek").oninput=function(){if(audio.duration)audio.currentTime=audio.duration*this.value/1000};
function vol(){audio.volume=($("mute").checked?0:$("vol").value/100)*systemVol;try{localStorage.setItem("player:vol",$("vol").value)}catch(e){}}
$("vol").oninput=vol;$("mute").onchange=vol;
try{var v=localStorage.getItem("player:vol");if(v!==null)$("vol").value=v}catch(e){}
audio.onplay=function(){setBg();$("play").setAttribute("aria-label","Pause");render()};
audio.onpause=function(){setBg();$("play").setAttribute("aria-label","Play");if(!audio.ended)setStatus(cur>=0?"Paused":"Ready")};
audio.ontimeupdate=function(){if(audio.duration)$("seek").value=Math.round(audio.currentTime/audio.duration*1000);$("clock").textContent=fmt(audio.currentTime);if(!audio.paused&&cur>=0)setStatus("Playing: "+tracks[cur].title)};
audio.onloadedmetadata=function(){$("total").textContent="Total Time: "+fmt(audio.duration).replace(/^0/,"");makeSeekable()};
/* Cloudflare Pages sends whole files and cannot start mid-song, so the browser refuses to jump (seekable is empty).
   When that happens, fetch the song once and play it from memory, where jumping always works. */
var swapping="";
function freeSeek(){var r=audio.seekable,d=audio.duration;return!!(r.length&&isFinite(d)&&r.end(r.length-1)>=d-1)}
function makeSeekable(){var src=audio.src,id=cur;if(!src||/^blob:/i.test(src)||freeSeek()||swapping===src)return;swapping=src;
 fetch(src).then(function(r){return r.blob()}).then(function(b){if(cur!==id||audio.src!==src)return;var pos=audio.currentTime,was=!audio.paused,u=URL.createObjectURL(b);
  audio.addEventListener("loadedmetadata",function once(){audio.removeEventListener("loadedmetadata",once);try{audio.currentTime=pos}catch(e){}if(was)audio.play().catch(function(){})});audio.src=u}).catch(function(){})}
audio.onended=function(){if(cur+1<tracks.length)load(cur+1,true);else setStatus("Stopped")};
audio.onerror=function(){if(cur>=0)setStatus("Could not load: "+tracks[cur].title)};
/* A clip from another program (the LAN Party Archive): added to the top of the playlist and played. Only https addresses. */
function playClip(c){if(!c||typeof c.src!=="string"||!/^https:\/\//i.test(c.src))return;
 tracks=tracks.filter(function(t){return!t.clip});tracks.unshift({title:String(c.title||"Clip"),artist:String(c.by||""),album:"",src:c.src,art:"",video:true,clip:true});
 tab=0;load(0,true);if($("plcount"))renderPlaylist()}
window.addEventListener("message",function(e){if(e.origin!==location.origin)return;if(e.data&&e.data.type==="music:system-volume"){systemVol=Math.max(0,Math.min(1,+e.data.value||0));vol()}else if(e.data&&e.data.type==="wmp:clip")playClip(e.data.clip)});
try{var cp=new URLSearchParams(location.search).get("clip");if(cp)playClip(JSON.parse(cp))}catch(e){}
// Menu bar: only items that do something
var MENUS=[["File",[["Close",function(){try{parent.postMessage({type:"music:close"},location.origin)}catch(e){}}]]],
 ["View",[["Now Playing",function(){tab=0;render()}],["Media Library",function(){tab=3;render()}]]],
 ["Play",[["Play / Pause",toggle],["Stop",stop],["Previous",prev],["Next",next]]]];
var mb=$("menubar");MENUS.forEach(function(m){var d=document.createElement("div");d.className="mn";var b=document.createElement("button");b.textContent=m[0];b.setAttribute("aria-haspopup","true");
 var dd=document.createElement("div");dd.className="dd";m[1].forEach(function(it){var x=document.createElement("button");x.textContent=it[0];x.onclick=function(){d.classList.remove("o");it[1]()};dd.appendChild(x)});
 b.onclick=function(e){e.stopPropagation();var o=d.classList.contains("o");[].forEach.call(mb.querySelectorAll(".mn.o"),function(n){n.classList.remove("o")});if(!o)d.classList.add("o")};d.appendChild(b);d.appendChild(dd);mb.appendChild(d)});
document.addEventListener("click",function(){[].forEach.call(mb.querySelectorAll(".mn.o"),function(n){n.classList.remove("o")})});
document.addEventListener("keydown",function(e){if(e.key==="Escape")[].forEach.call(mb.querySelectorAll(".mn.o"),function(n){n.classList.remove("o")})});
function setBg(h){var i=$("ctlbg");if(i)i.src="skin/controls-"+(h?"hover":audio.paused?"paused":"playing")+".png"}
$("play").onmouseenter=function(){if(audio.paused)setBg(1)};$("play").onmouseleave=function(){setBg()};
vol();render();
})();
