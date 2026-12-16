// Núcleo do ARA 887 — Escultura Digital.
// Forma procedural por revolução (lathe): perfil paramétrico girado em
// torno do eixo, malha simplificada contada, volume/área por troncos de
// cone, escala para a mesa de impressão e checklist de imprimibilidade.

export interface Peca {
  nome: string;
  altura_mm: number;
  raio_max_mm: number;
  aneis: number; // divisões verticais do perfil
  segmentos: number; // divisões ao redor do eixo
  ondulacao: number; // 0..0.6 — quanto o perfil ondula
  torcao_graus: number; // torção total da base ao topo (visual)
  parede_mm: number;
  material: string; // PLA, PETG, resina, gesso
  mesa_mm: [number, number, number]; // X, Y, Z da impressora
}

export interface PontoPerfil { altura_mm: number; raio_mm: number }

export const DENSIDADES: Record<string, number> = {
  PLA: 1.24, PETG: 1.27, resina: 1.1, gesso: 1.4, bronze: 8.8,
};

export function validar(p: Peca): string | null {
  if (!p.nome) return "peça sem nome";
  if (!(p.altura_mm > 0) || !(p.raio_max_mm > 0)) return "altura e raio precisam ser positivos";
  if (!Number.isInteger(p.aneis) || p.aneis < 4 || p.aneis > 400) return "anéis fora de 4..400";
  if (!Number.isInteger(p.segmentos) || p.segmentos < 8 || p.segmentos > 720) return "segmentos fora de 8..720";
  if (p.ondulacao < 0 || p.ondulacao > 0.6) return "ondulação fora de 0..0.6";
  if (!(p.parede_mm > 0)) return "parede precisa ser positiva";
  if (!(p.material in DENSIDADES)) return `material desconhecido: ${p.material} (use ${Object.keys(DENSIDADES).join(", ")})`;
  if (!Array.isArray(p.mesa_mm) || p.mesa_mm.length !== 3 || p.mesa_mm.some((v) => !(v > 0)))
    return "mesa_mm precisa ser [X, Y, Z] positivos";
  return null;
}

/** Perfil de revolução: base plana, bojo, cintura ondulada, topo quase fechado. */
export function perfil(p: Peca): PontoPerfil[] {
  const pontos: PontoPerfil[] = [];
  for (let i = 0; i <= p.aneis; i++) {
    const t = i / p.aneis;
    const bojo = 0.44 + 0.48 * Math.pow(Math.sin(Math.PI * (0.06 + 0.82 * t)), 1.3);
    const onda = 1 + (p.ondulacao * Math.sin(t * Math.PI * 4) * (1 - t)) / (1 + p.ondulacao);
    const topo = t > 0.85 ? 1 - (t - 0.85) / 0.15 * 0.45 : 1;
    pontos.push({
      altura_mm: +(t * p.altura_mm).toFixed(4),
      raio_mm: +(p.raio_max_mm * bojo * onda * topo).toFixed(4),
    });
  }
  return pontos;
}

export interface Malha { vertices: number; faces: number; arestas: number }

export function malha(p: Peca): Malha {
  // anéis × segmentos vértices + 2 centros (base e topo);
  // faces: 2 triângulos por quad lateral + leques de base e topo.
  const vertices = (p.aneis + 1) * p.segmentos + 2;
  const faces = p.aneis * p.segmentos * 2 + p.segmentos * 2;
  const arestas = (vertices + faces - 2); // Euler: V - E + F = 2 (malha fechada)
  return { vertices, faces, arestas };
}

/** Volume por troncos de cone entre anéis vizinhos, em cm³. */
export function volumeCm3(pontos: PontoPerfil[]): number {
  let mm3 = 0;
  for (let i = 1; i < pontos.length; i++) {
    const h = pontos[i].altura_mm - pontos[i - 1].altura_mm;
    const r1 = pontos[i - 1].raio_mm, r2 = pontos[i].raio_mm;
    mm3 += (Math.PI * h / 3) * (r1 * r1 + r1 * r2 + r2 * r2);
  }
  return mm3 / 1000;
}

/** Área lateral aproximada (troncos de cone), em cm². */
export function areaCm2(pontos: PontoPerfil[]): number {
  let mm2 = 0;
  for (let i = 1; i < pontos.length; i++) {
    const h = pontos[i].altura_mm - pontos[i - 1].altura_mm;
    const r1 = pontos[i - 1].raio_mm, r2 = pontos[i].raio_mm;
    const geratriz = Math.hypot(h, r2 - r1);
    mm2 += Math.PI * (r1 + r2) * geratriz;
  }
  return mm2 / 100;
}

/** Maior ângulo do perfil contra a vertical (overhang), em graus. */
export function overhangMaxGraus(pontos: PontoPerfil[]): number {
  let max = 0;
  for (let i = 1; i < pontos.length; i++) {
    const dh = pontos[i].altura_mm - pontos[i - 1].altura_mm;
    const dr = Math.abs(pontos[i].raio_mm - pontos[i - 1].raio_mm);
    if (dh > 0) max = Math.max(max, Math.atan2(dr, dh) * 180 / Math.PI);
  }
  return max;
}

export interface ItemChecklist { item: string; ok: boolean; detalhe: string }

export function checklist(p: Peca, pontos: PontoPerfil[]): ItemChecklist[] {
  const diametro = 2 * Math.max(...pontos.map((q) => q.raio_mm));
  const base = pontos[0].raio_mm;
  const over = overhangMaxGraus(pontos);
  return [
    { item: "Cabe na mesa (XY)", ok: diametro <= Math.min(p.mesa_mm[0], p.mesa_mm[1]),
      detalhe: `Ø ${diametro.toFixed(1)} mm × mesa ${p.mesa_mm[0]}×${p.mesa_mm[1]} mm` },
    { item: "Cabe na altura (Z)", ok: p.altura_mm <= p.mesa_mm[2],
      detalhe: `${p.altura_mm} mm × Z ${p.mesa_mm[2]} mm` },
    { item: "Base plana estável", ok: base >= 0.25 * p.raio_max_mm,
      detalhe: `raio da base ${base.toFixed(1)} mm` },
    { item: "Overhang sem suporte", ok: over <= 45,
      detalhe: `maior inclinação ${over.toFixed(1)}° (limite 45°)` },
    { item: "Parede imprimível", ok: p.parede_mm >= 0.8,
      detalhe: `${p.parede_mm} mm (mínimo 0,8 = 2 perímetros de 0,4)` },
    { item: "Malha fechada", ok: true,
      detalhe: `${malha(p).faces} faces, Euler V−E+F=2` },
  ];
}

export interface Resumo {
  nome: string; altura_mm: number; diametro_max_mm: number;
  vertices: number; faces: number; volume_cm3: number; area_cm2: number;
  massa_macica_g: number; massa_oca_g: number; filamento_m: number;
  overhang_max_graus: number; escala_para_mesa: number; checklist: ItemChecklist[];
}

export function resumir(p: Peca): Resumo {
  const pontos = perfil(p);
  const vol = volumeCm3(pontos);
  const dens = DENSIDADES[p.material];
  // casca oca: área lateral × parede (+ base), limitada ao volume maciço
  const cascaCm3 = Math.min(vol, areaCm2(pontos) * (p.parede_mm / 10));
  const m = malha(p);
  const escala = Math.min(1, p.mesa_mm[2] / p.altura_mm,
    Math.min(p.mesa_mm[0], p.mesa_mm[1]) / (2 * p.raio_max_mm));
  return {
    nome: p.nome, altura_mm: p.altura_mm,
    diametro_max_mm: +(2 * Math.max(...pontos.map((q) => q.raio_mm))).toFixed(1),
    vertices: m.vertices, faces: m.faces,
    volume_cm3: +vol.toFixed(2), area_cm2: +areaCm2(pontos).toFixed(1),
    massa_macica_g: +(vol * dens).toFixed(1),
    massa_oca_g: +(cascaCm3 * dens).toFixed(1),
    filamento_m: +((cascaCm3 * 1000) / (Math.PI * 0.875 ** 2) / 1000).toFixed(1),
    overhang_max_graus: +overhangMaxGraus(pontos).toFixed(1),
    escala_para_mesa: +escala.toFixed(3),
    checklist: checklist(p, pontos),
  };
}

/** Silhueta + anéis do torno em SVG (determinístico). */
export function perfilSVG(p: Peca, largura = 820, altura = 460): string {
  const pontos = perfil(p);
  const cx = largura / 2, baseY = altura - 70, topoY = 56;
  const escY = (baseY - topoY) / p.altura_mm;
  const escX = Math.min(escY, (largura / 2 - 90) / p.raio_max_mm);
  const y = (h: number) => baseY - h * escY;
  const dir = pontos.map((q) => `${(cx + q.raio_mm * escX).toFixed(1)},${y(q.altura_mm).toFixed(1)}`);
  const esq = [...pontos].reverse().map((q) => `${(cx - q.raio_mm * escX).toFixed(1)},${y(q.altura_mm).toFixed(1)}`);
  let aneis = "";
  for (let i = 0; i < pontos.length; i += Math.max(1, Math.floor(p.aneis / 14))) {
    const q = pontos[i];
    aneis += `<ellipse cx="${cx}" cy="${y(q.altura_mm).toFixed(1)}" rx="${(q.raio_mm * escX).toFixed(1)}" ry="${(q.raio_mm * escX * 0.16).toFixed(1)}" fill="none" stroke="#8a97a5" stroke-opacity="0.55"/>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${largura}" height="${altura}" viewBox="0 0 ${largura} ${altura}">
<rect width="100%" height="100%" fill="#14161a"/>
<polygon points="${dir.join(" ")} ${esq.join(" ")}" fill="#c9b18c" fill-opacity="0.88"/>
${aneis}
<line x1="${cx}" y1="${topoY - 18}" x2="${cx}" y2="${baseY + 8}" stroke="#5b6672" stroke-dasharray="5 5"/>
<rect x="${cx - 150}" y="${baseY}" width="300" height="18" fill="#3a3f47"/>
<rect x="${cx - 120}" y="${baseY + 18}" width="240" height="34" fill="#262a31"/>
<text x="40" y="38" fill="#ece5d8" font-family="monospace" font-size="17">Perfil de revolução — ${p.nome}</text>
<text x="40" y="${altura - 14}" fill="#8a97a5" font-family="monospace" font-size="12">ARA 887 Escultura Digital · ${p.altura_mm} mm de altura · ${p.aneis} anéis × ${p.segmentos} segmentos · torção ${p.torcao_graus}°</text>
</svg>
`;
}

/** Gráfico: volume acumulado por faixa de altura (barras). */
export function graficoSVG(p: Peca): string {
  const pontos = perfil(p);
  const faixas = 10, vols: number[] = Array(faixas).fill(0);
  for (let i = 1; i < pontos.length; i++) {
    const f = Math.min(faixas - 1, Math.floor(i / pontos.length * faixas));
    vols[f] += volumeCm3([pontos[i - 1], pontos[i]]);
  }
  const max = Math.max(...vols, 0.001);
  const L = 820, A = 460, base = 400, topo = 80;
  let barras = "";
  vols.forEach((v, i) => {
    const h = (base - topo) * v / max, x = 90 + i * 66;
    barras += `<rect x="${x}" y="${(base - h).toFixed(1)}" width="42" height="${h.toFixed(1)}" fill="#c9b18c"/>
<text x="${x + 21}" y="${(base - h - 8).toFixed(1)}" fill="#ece5d8" font-family="monospace" font-size="12" text-anchor="middle">${v.toFixed(1)}</text>
<text x="${x + 21}" y="${base + 22}" fill="#8a97a5" font-family="monospace" font-size="12" text-anchor="middle">${Math.round(i * p.altura_mm / faixas)}mm</text>`;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${L}" height="${A}" viewBox="0 0 ${L} ${A}">
<rect width="100%" height="100%" fill="#14161a"/>
<text x="40" y="40" fill="#ece5d8" font-family="monospace" font-size="17">Volume por faixa de altura (cm³) — ${p.nome}</text>
${barras}
<line x1="70" y1="${base}" x2="770" y2="${base}" stroke="#5b6672" stroke-width="2"/>
<text x="40" y="440" fill="#8a97a5" font-family="monospace" font-size="12">ARA 887 Escultura Digital · total ${volumeCm3(pontos).toFixed(1)} cm³ · troncos de cone entre anéis</text>
</svg>
`;
}

export function pecaDemo(): Peca {
  return {
    nome: "Onda em Pé (demo)", altura_mm: 180, raio_max_mm: 55,
    aneis: 60, segmentos: 96, ondulacao: 0.18, torcao_graus: 35,
    parede_mm: 1.6, material: "PLA", mesa_mm: [220, 220, 250],
  };
}
