// Página-objeto: pedestal de museu com a escultura girando no torno
// digital — sala escura, spot de teto, plaquinha de bronze ao lado.
export const paginaHTML = `<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>ARA 887 — Escultura Digital</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#101216;color:#ece5d8;font-family:Georgia,serif}
header{padding:16px 24px 2px;display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;align-items:baseline}
h1{margin:0;font-size:26px}h1 small{color:#c9b18c;font-size:14px;letter-spacing:2px}
.sub{color:#8a97a5;font-style:italic}
#sala{display:flex;gap:20px;flex-wrap:wrap;padding:12px 24px}
#palco{flex:1 1 460px;position:relative;background:radial-gradient(ellipse at 50% 0%,#2c2f36 0,#14161a 58%);border:1px solid #2c3038;min-height:480px;overflow:hidden}
#spot{position:absolute;top:0;left:50%;transform:translateX(-50%);width:340px;height:330px;
 background:linear-gradient(rgba(255,236,190,.28),rgba(255,236,190,0));clip-path:polygon(42% 0,58% 0,100% 100%,0 100%)}
#torno{position:absolute;left:50%;bottom:118px;transform:translateX(-50%);text-align:center}
#peca{transition:transform .12s linear;transform-origin:50% 100%}
#pedestal{position:absolute;left:50%;bottom:22px;transform:translateX(-50%);width:250px;text-align:center}
#pedestal .tampo{height:16px;background:#454b55;border:1px solid #5b6672}
#pedestal .corpo{height:74px;background:linear-gradient(#2b2f37,#1d2026);border:1px solid #333842}
#plaquinha{display:inline-block;margin-top:10px;background:#8a6d3b;color:#1d1503;font-family:monospace;
 padding:5px 14px;border-radius:2px;font-size:13px}
#controles{flex:0 1 330px;background:#191c21;border:1px solid #2c3038;padding:16px 18px}
label{display:block;font-family:monospace;font-size:13px;color:#c9b18c;margin:12px 0 4px}
input[type=range]{width:100%;accent-color:#c9b18c}
select{background:#101216;color:#ece5d8;border:1px solid #454b55;padding:5px;font-family:monospace}
#leitura{font-family:monospace;font-size:13.5px;line-height:1.75;margin-top:14px;color:#d8e2ec}
#check{font-family:monospace;font-size:12.5px;line-height:1.7;margin-top:10px}
.ok{color:#9fd08a}.falha{color:#ff9a8a}
footer{padding:4px 24px 22px;color:#77808a;font-size:13px}
</style></head><body>
<header><h1>ARA 887 <small>ESCULTURA DIGITAL</small></h1>
<span class="sub">a peça gira no pedestal e o arquivo não sai da sala — 127.0.0.1:8870</span></header>
<div id="sala">
 <div id="palco"><div id="spot"></div>
  <div id="torno"><div id="peca"></div></div>
  <div id="pedestal"><div class="tampo"></div><div class="corpo"></div>
  <span id="plaquinha">carregando…</span></div>
 </div>
 <aside id="controles">
  <strong style="font-family:monospace;color:#c9b18c">TORNO DIGITAL</strong>
  <label>Altura <span id="v-altura"></span> mm</label>
  <input type="range" id="altura" min="60" max="300" step="5">
  <label>Raio máximo <span id="v-raio"></span> mm</label>
  <input type="range" id="raio" min="25" max="110" step="1">
  <label>Ondulação <span id="v-onda"></span></label>
  <input type="range" id="onda" min="0" max="0.6" step="0.02">
  <label>Material</label>
  <select id="material"><option>PLA</option><option>PETG</option><option>resina</option><option>gesso</option><option>bronze</option></select>
  <div id="leitura"></div><div id="check"></div>
 </aside>
</div>
<footer>Malha simplificada de estudo (lathe) — confira suportes e fatiamento no seu slicer antes de imprimir. Nada sai desta máquina.</footer>
<script>
let peca=null, angulo=0;
const $=id=>document.getElementById(id);
async function recalcular(){
  peca.altura_mm=+$('altura').value; peca.raio_max_mm=+$('raio').value;
  peca.ondulacao=+$('onda').value; peca.material=$('material').value;
  $('v-altura').textContent=peca.altura_mm; $('v-raio').textContent=peca.raio_max_mm;
  $('v-onda').textContent=peca.ondulacao.toFixed(2);
  const r=await fetch('/api/escultura',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(peca)});
  const d=await r.json(); if(!r.ok){$('leitura').textContent=d.erro;return;}
  $('peca').innerHTML=d.perfil_svg.replace('width="820" height="460"','width="360" height="320"');
  const s=d.resumo;
  $('plaquinha').textContent=s.nome+' · '+s.altura_mm+' mm · '+peca.material;
  $('leitura').innerHTML='Ø máx '+s.diametro_max_mm+' mm<br>malha '+s.vertices+' vértices · '+s.faces+' faces<br>'+
    'volume '+s.volume_cm3+' cm³ · área '+s.area_cm2+' cm²<br>massa oca '+s.massa_oca_g+' g (maciça '+s.massa_macica_g+' g)<br>'+
    'filamento ≈ '+s.filamento_m+' m · overhang '+s.overhang_max_graus+'°';
  $('check').innerHTML=s.checklist.map(c=>'<div class="'+(c.ok?'ok':'falha')+'">'+(c.ok?'✓':'✗')+' '+c.item+' — '+c.detalhe+'</div>').join('');
}
setInterval(()=>{angulo+=2;const el=$('peca');
  el.style.transform='scaleX('+(0.82+0.18*Math.cos(angulo*Math.PI/180)).toFixed(3)+')';},60);
async function carregar(){
  const d=await (await fetch('/api/demo')).json(); peca=d.peca;
  $('altura').value=peca.altura_mm;$('raio').value=peca.raio_max_mm;
  $('onda').value=peca.ondulacao;$('material').value=peca.material;
  ['altura','raio','onda','material'].forEach(id=>$(id).addEventListener('input',recalcular));
  recalcular();
}
carregar();
</script></body></html>`;
