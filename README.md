<p align="center">
  <img src="assets/logo.svg" width="300" alt="Escultura ondulada sobre pedestal de museu, sob o spot">
</p>

<h1 align="center">ARA 887 — Escultura Digital</h1>

<p align="center"><em>A peça gira no pedestal e o arquivo não sai da sala.</em></p>

<p align="center">
  <img src="assets/demo.gif" width="820" alt="Escultura Onda em Pé girando no pedestal sob o spot do museu">
</p>

<p align="center">
  <img src="assets/print.png" width="820" alt="Pedestal de museu com a escultura da demo e a plaquinha de bronze">
</p>

O **Escultura Digital** modela peças 3D por **revolução (lathe)** —
perfil paramétrico girado em torno do eixo — e prepara a peça para
imprimir: **malha simplificada** contada, **volume e massa** (maciça e
oca), **filamento estimado**, **escala para a mesa** e **checklist de
imprimibilidade**, **100% na sua máquina**, TypeScript no Node 22+
(type stripping), zero dependências, sem nuvem nem telemetria.

É o agente **887** da família ARA, na leva **8xx Criação & Mídia**.

## A peça de demonstração

`./bin/ara887 demo` gira a *Onda em Pé* (data de referência
2026-12-16). Valores conferidos, sempre os mesmos:

| Medida | Valor |
|---|---|
| Altura × Ø máximo | 180 mm × 106,2 mm |
| Lathe | 60 anéis × 96 segmentos · ondulação 0,18 · torção 35° |
| Malha | 5.858 vértices · 11.712 faces (Euler V−E+F=2) |
| Volume / área lateral | 1.021,16 cm³ / 503,6 cm² |
| Massa em PLA | maciça 1.266,2 g · oca (parede 1,6 mm) 99,9 g |
| Filamento 1,75 mm | ≈ 33,5 m |
| Overhang máximo | 43,3° (imprime sem suporte, limite 45°) |
| Checklist | 6/6 ✓ na mesa 220×220×250 mm |

Volume e área somam troncos de cone entre anéis vizinhos; a massa oca
é área lateral × parede, com a densidade do material (PLA, PETG,
resina, gesso ou bronze para fundição).

<p align="center">
  <img src="assets/grafico.svg" width="820" alt="Barras de volume por faixa de altura, geradas pelo próprio código TypeScript">
</p>

## Como rodar

Pré-requisito: Node 22.18+ (só a biblioteca padrão, nada para baixar).

```sh
./bin/ara887 demo                              # peça de demonstração
./bin/ara887 serve                             # pedestal web em http://127.0.0.1:8870
./bin/ara887 escultura exemplo/peca-demo.json  # resumo JSON completo
./bin/ara887 perfil exemplo/peca-demo.json perfil.svg   # silhueta do lathe
./bin/ara887 grafico assets/grafico.svg        # volume por faixa de altura
make check                                     # testes + gráfico byte a byte
```

No pedestal web, os controles do torno digital (altura, raio,
ondulação, material) remodelam a peça ao vivo e o checklist acende
verde ou vermelho item a item.

## Formato da peça

JSON com `altura_mm`, `raio_max_mm`, `aneis`, `segmentos`,
`ondulacao` (0–0,6), `torcao_graus`, `parede_mm`, `material` e
`mesa_mm` [X, Y, Z]. Veja `exemplo/peca-demo.json`.

## API local

Servidor só em `127.0.0.1:8870`:

- `GET /api/health` → `{"ok":true,"agente":"ara887","porta":8870}`
- `GET /api/demo` → peça, resumo, `perfil_svg` e `grafico_svg`
- `POST /api/escultura` com o JSON da peça → resumo + perfil SVG
  (422 com o motivo se inválida)

## Testes

```sh
node --test tests/*.test.ts
```

Cobrem perfil, malha/Euler, volume de cilindro conhecido, checklist
(inclusive peça maior que a mesa), validações, SVGs determinísticos e
o servidor (health/demo/POST/página).

## Privacidade e ressalva

Nada sai da máquina: sem rede externa, sem CDN, sem telemetria. A
malha é simplificada, de estudo — confira suportes, orientação e
fatiamento no seu slicer antes de imprimir.

## Licença

MIT © 2026 allyxzs
