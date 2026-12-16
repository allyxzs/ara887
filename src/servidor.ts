import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { graficoSVG, pecaDemo, perfilSVG, resumir, validar, type Peca } from "./escultura.ts";
import { paginaHTML } from "./pagina.ts";

export const PORTA = 8870;

function json(res: ServerResponse, status: number, corpo: unknown): void {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(corpo));
}

export function criarServidor() {
  return createServer((req: IncomingMessage, res: ServerResponse) => {
    const url = req.url ?? "/";
    if (req.method === "GET" && url === "/api/health")
      return json(res, 200, { ok: true, agente: "ara887", porta: PORTA });
    if (req.method === "GET" && url === "/api/demo") {
      const p = pecaDemo();
      return json(res, 200, { peca: p, resumo: resumir(p), perfil_svg: perfilSVG(p), grafico_svg: graficoSVG(p) });
    }
    if (req.method === "POST" && url === "/api/escultura") {
      let corpo = "";
      req.on("data", (c) => { corpo += c; if (corpo.length > 1_000_000) req.destroy(); });
      req.on("end", () => {
        let p: Peca;
        try { p = JSON.parse(corpo); } catch { return json(res, 400, { erro: "JSON inválido" }); }
        const erro = validar(p);
        if (erro) return json(res, 422, { erro });
        json(res, 200, { resumo: resumir(p), perfil_svg: perfilSVG(p) });
      });
      return;
    }
    if (req.method === "GET" && url === "/") {
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      return res.end(paginaHTML);
    }
    json(res, 404, { erro: "não encontrado" });
  });
}

export function servir(): void {
  criarServidor().listen(PORTA, "127.0.0.1", () =>
    console.log(`ARA 887 Escultura Digital em http://127.0.0.1:${PORTA} (Ctrl+C para sair)`));
}
