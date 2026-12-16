import { test } from "node:test";
import assert from "node:assert/strict";
import {
  areaCm2, checklist, graficoSVG, malha, overhangMaxGraus, pecaDemo,
  perfil, perfilSVG, resumir, validar, volumeCm3,
} from "../src/escultura.ts";

test("demo válida e resumo coerente", () => {
  const p = pecaDemo();
  assert.equal(validar(p), null);
  const r = resumir(p);
  assert.equal(r.altura_mm, 180);
  assert.ok(r.diametro_max_mm > 90 && r.diametro_max_mm <= 110);
  assert.ok(r.volume_cm3 > 0 && r.massa_oca_g < r.massa_macica_g);
  assert.ok(r.filamento_m > 0);
  assert.equal(r.escala_para_mesa, 1);
});

test("perfil: base plana, topo menor que o bojo, anéis certos", () => {
  const p = pecaDemo();
  const pts = perfil(p);
  assert.equal(pts.length, p.aneis + 1);
  assert.equal(pts[0].altura_mm, 0);
  assert.equal(pts.at(-1)!.altura_mm, p.altura_mm);
  assert.ok(pts[0].raio_mm > 10);
  assert.ok(pts.at(-1)!.raio_mm < Math.max(...pts.map((q) => q.raio_mm)));
});

test("malha fechada satisfaz Euler", () => {
  const m = malha(pecaDemo());
  assert.equal(m.vertices - m.arestas + m.faces, 2);
  assert.equal(m.faces, 60 * 96 * 2 + 96 * 2);
});

test("volume de um cilindro conhecido", () => {
  const pts = [{ altura_mm: 0, raio_mm: 10 }, { altura_mm: 100, raio_mm: 10 }];
  assert.ok(Math.abs(volumeCm3(pts) - Math.PI * 10) < 0.01); // π·1²·10 cm³
  assert.ok(Math.abs(areaCm2(pts) - 2 * Math.PI * 10) < 0.01);
  assert.equal(overhangMaxGraus(pts), 0);
});

test("checklist da demo toda verde; peça gigante reprova na mesa", () => {
  assert.ok(checklist(pecaDemo(), perfil(pecaDemo())).every((c) => c.ok));
  const grande = { ...pecaDemo(), altura_mm: 400, raio_max_mm: 160 };
  const itens = checklist(grande, perfil(grande));
  assert.equal(itens.find((c) => c.item.includes("XY"))!.ok, false);
  assert.equal(itens.find((c) => c.item.includes("Z"))!.ok, false);
  assert.ok(resumir(grande).escala_para_mesa < 1);
});

test("validação rejeita material e parâmetros ruins", () => {
  assert.ok(validar({ ...pecaDemo(), material: "titânio" }));
  assert.ok(validar({ ...pecaDemo(), ondulacao: 2 }));
  assert.ok(validar({ ...pecaDemo(), segmentos: 3 }));
});

test("SVGs determinísticos com os números da peça", () => {
  const p = pecaDemo();
  assert.equal(perfilSVG(p), perfilSVG(p));
  assert.equal(graficoSVG(p), graficoSVG(p));
  assert.match(perfilSVG(p), /Onda em Pé/);
  assert.match(graficoSVG(p), /Volume por faixa/);
});
