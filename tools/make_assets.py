#!/usr/bin/env python3
"""Gera assets/print.png e assets/demo.gif (820x460): pedestal de museu
com a escultura da demo sob o spot; no GIF ela gira no torno digital
(largura aparente oscilando). Perfil calculado como o do núcleo TS."""
import json
import math
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

RAIZ = Path(__file__).resolve().parent.parent
L, A = 820, 460
FD = "/usr/share/fonts/truetype/dejavu/"
SERIF_B = lambda t: ImageFont.truetype(FD + "DejaVuSerif-Bold.ttf", t)  # noqa: E731
MONO = lambda t: ImageFont.truetype(FD + "DejaVuSansMono.ttf", t)  # noqa: E731
P = json.loads((RAIZ / "exemplo/peca-demo.json").read_text())


def perfil():
    pts = []
    for i in range(P["aneis"] + 1):
        t = i / P["aneis"]
        bojo = 0.44 + 0.48 * math.sin(math.pi * (0.06 + 0.82 * t)) ** 1.3
        onda = 1 + P["ondulacao"] * math.sin(t * math.pi * 4) * (1 - t) / (1 + P["ondulacao"])
        topo = 1 - (t - 0.85) / 0.15 * 0.45 if t > 0.85 else 1
        pts.append((t * P["altura_mm"], P["raio_max_mm"] * bojo * onda * topo))
    return pts


def cena(escala_x):
    img = Image.new("RGB", (L, A), (16, 18, 22))
    d = ImageDraw.Draw(img, "RGBA")
    d.polygon([(370, 0), (450, 0), (580, 340), (240, 340)], fill=(255, 236, 190, 42))
    d.rectangle([392, 0, 428, 16], fill=(60, 66, 76))
    cx, base_y = 410, 338
    esc_y = 258 / P["altura_mm"]
    esc_x = esc_y * escala_x
    pts = perfil()
    dir_ = [(cx + r * esc_x, base_y - h * esc_y) for h, r in pts]
    esq = [(cx - r * esc_x, base_y - h * esc_y) for h, r in reversed(pts)]
    d.polygon(dir_ + esq, fill=(201, 177, 140))
    for h, r in pts[::5]:
        y = base_y - h * esc_y
        d.ellipse([cx - r * esc_x, y - r * esc_x * 0.16, cx + r * esc_x, y + r * esc_x * 0.16],
                  outline=(138, 151, 165, 150), width=1)
    # pedestal + plaquinha
    d.rectangle([285, base_y, 535, base_y + 14], fill=(69, 75, 85))
    d.rectangle([308, base_y + 14, 512, 432], fill=(38, 42, 49), outline=(51, 56, 66))
    d.rectangle([352, 386, 468, 410], fill=(138, 109, 59))
    d.text((410, 398), "ONDA EM PÉ · PLA", font=MONO(13), fill=(29, 21, 3), anchor="mm")
    d.text((40, 30), "ARA 887 — Escultura Digital", font=SERIF_B(24), fill=(236, 229, 216))
    d.text((40, 66), "lathe procedural · malha · checklist de impressão",
           font=MONO(14), fill=(138, 151, 165))
    d.text((780, 432), "127.0.0.1:8870", font=MONO(14), fill=(138, 151, 165), anchor="ra")
    return img


def main():
    cena(1.0).save(RAIZ / "assets/print.png")
    quadros = [cena(0.82 + 0.18 * math.cos(math.radians(a))) for a in range(0, 360, 30)]
    quadros[0].save(RAIZ / "assets/demo.gif", save_all=True, append_images=quadros[1:],
                    duration=160, loop=0)
    print("print.png e demo.gif gerados")


if __name__ == "__main__":
    main()
