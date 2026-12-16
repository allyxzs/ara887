import { readFileSync, writeFileSync } from "node:fs";
import { graficoSVG, pecaDemo, perfilSVG, resumir, validar, type Peca } from "./escultura.ts";
import { servir } from "./servidor.ts";

const VERSAO = "1.0.0";

function lerPeca(caminho: string): Peca {
  const p = JSON.parse(readFileSync(caminho, "utf-8")) as Peca;
  const erro = validar(p);
  if (erro) throw new Error(erro);
  return p;
}

function demo(): void {
  const p = pecaDemo();
  const r = resumir(p);
  console.log("ARA 887 — Escultura Digital · demo determinística (2026-12-16)");
  console.log(`Peça: ${p.nome} · ${p.altura_mm} mm de altura · Ø máx ${r.diametro_max_mm} mm · ${p.material}`);
  console.log(`Lathe: ${p.aneis} anéis × ${p.segmentos} segmentos · ondulação ${p.ondulacao} · torção ${p.torcao_graus}°`);
  console.log(`Malha simplificada: ${r.vertices} vértices · ${r.faces} faces`);
  console.log(`Volume ${r.volume_cm3} cm³ · área lateral ${r.area_cm2} cm²`);
  console.log(`Massa: maciça ${r.massa_macica_g} g · oca (parede ${p.parede_mm} mm) ${r.massa_oca_g} g · filamento ≈ ${r.filamento_m} m`);
  console.log(`Overhang máximo ${r.overhang_max_graus}° · escala p/ mesa ${r.escala_para_mesa}`);
  for (const c of r.checklist) console.log(`  ${c.ok ? "✓" : "✗"} ${c.item} — ${c.detalhe}`);
}

const uso = `ARA 887 — Escultura Digital (local/privado, 127.0.0.1:8870)
Uso:
  ara887 demo                            demonstração determinística
  ara887 escultura <peca.json>           resumo JSON (malha, volume, massa, checklist)
  ara887 perfil <peca.json> [saida.svg]  silhueta do lathe em SVG
  ara887 grafico [saida.svg]             volume por faixa de altura da demo
  ara887 serve                           pedestal web em http://127.0.0.1:8870
  ara887 --version`;

const args = process.argv.slice(2);
try {
  switch (args[0]) {
    case "--version": case "-v": case "version":
      console.log("ara887", VERSAO); break;
    case "demo": demo(); break;
    case "grafico": {
      const svg = graficoSVG(pecaDemo());
      if (args[1]) { writeFileSync(args[1], svg); console.log("gráfico gravado em", args[1]); }
      else process.stdout.write(svg);
      break;
    }
    case "escultura":
      if (!args[1]) throw new Error("informe o arquivo JSON da peça");
      console.log(JSON.stringify(resumir(lerPeca(args[1])), null, 2)); break;
    case "perfil": {
      if (!args[1]) throw new Error("informe o arquivo JSON da peça");
      const svg = perfilSVG(lerPeca(args[1]));
      if (args[2]) { writeFileSync(args[2], svg); console.log("perfil gravado em", args[2]); }
      else process.stdout.write(svg);
      break;
    }
    case "serve": servir(); break;
    default:
      console.log(uso);
      if (args[0]) process.exitCode = 2;
  }
} catch (e) {
  console.error("erro:", e instanceof Error ? e.message : e);
  process.exitCode = 1;
}
