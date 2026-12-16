import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import { criarServidor } from "../src/servidor.ts";
import { pecaDemo } from "../src/escultura.ts";

let base = "";
let servidor: ReturnType<typeof criarServidor>;

before(async () => {
  servidor = criarServidor();
  await new Promise<void>((r) => servidor.listen(0, "127.0.0.1", r));
  base = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}`;
});
after(() => servidor.close());

test("health", async () => {
  const corpo = await (await fetch(`${base}/api/health`)).json();
  assert.deepEqual(corpo, { ok: true, agente: "ara887", porta: 8870 });
});

test("demo e POST escultura", async () => {
  const demo = await (await fetch(`${base}/api/demo`)).json();
  assert.match(demo.perfil_svg, /<svg/);
  assert.ok(demo.resumo.faces > 0);
  const resp = await fetch(`${base}/api/escultura`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify(pecaDemo()),
  });
  assert.equal(resp.status, 200);
  const ruim = await fetch(`${base}/api/escultura`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...pecaDemo(), material: "papel" }),
  });
  assert.equal(ruim.status, 422);
});

test("página do pedestal", async () => {
  const html = await (await fetch(`${base}/`)).text();
  assert.match(html, /pedestal/);
  assert.match(html, /TORNO DIGITAL/);
});
