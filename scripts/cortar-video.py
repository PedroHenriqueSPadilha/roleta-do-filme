"""Corta trechos parados da gravação ao vivo e emenda com uma transição suave.

    python scripts/cortar-video.py 0:7.9 133:fim

Lê video/quadros-bruto (cópia da gravação) e reescreve video/quadros e video/tempos.json,
mudando o instante de cada fala para o novo tempo. Depois é só rodar o montar-video.py.
"""

import json
import os
import shutil
import sys

import numpy as np
from PIL import Image

BRUTO, SAIDA = 'video/quadros-bruto', 'video/quadros'
if not os.path.isdir(BRUTO):
    shutil.move(SAIDA, BRUTO)
    shutil.copy('video/tempos.json', 'video/tempos-bruto.json')
tempos = json.load(open('video/tempos-bruto.json'))
fps = tempos['fps']
total = tempos['quadros']
TRANSICAO = int(0.35 * fps)

trechos = []
for arg in sys.argv[1:]:
    a, b = arg.split(':')
    trechos.append((int(float(a) * fps), total if b == 'fim' else int(float(b) * fps)))

shutil.rmtree(SAIDA, ignore_errors=True)
os.makedirs(SAIDA)
saida = 0
inicio_saida = []  # em que quadro de saída cada trecho começa
quadro = lambda i: Image.open(f'{BRUTO}/{i:05d}.jpg')
for n, (a, b) in enumerate(trechos):
    if n == 0:
        inicio_saida.append(0)
        for i in range(a, b):
            quadro(i).save(f'{SAIDA}/{saida:05d}.jpg', quality=95)
            saida += 1
        continue
    # funde os últimos quadros do trecho anterior com os primeiros deste
    saida -= TRANSICAO
    inicio_saida.append(saida)
    for k in range(TRANSICAO):
        x = (k + 1) / (TRANSICAO + 1)
        velho = np.asarray(Image.open(f'{SAIDA}/{saida:05d}.jpg'), dtype=np.float32)
        novo = np.asarray(quadro(a + k), dtype=np.float32)
        Image.fromarray((velho * (1 - x) + novo * x).astype(np.uint8)).save(f'{SAIDA}/{saida:05d}.jpg', quality=95)
        saida += 1
    for i in range(a + TRANSICAO, b):
        quadro(i).save(f'{SAIDA}/{saida:05d}.jpg', quality=95)
        saida += 1

falas = []
for f in tempos['falas']:
    q = int(f['t'] * fps)
    for n, (a, b) in enumerate(trechos):
        if a <= q < b:
            falas.append({**f, 't': (inicio_saida[n] + q - a) / fps})
            break
    else:
        print('fala fora dos trechos, saiu do vídeo:', f)
json.dump({**tempos, 'quadros': saida, 'duracao': saida / fps, 'falas': falas}, open('video/tempos.json', 'w'), indent=1)
print(f'Pronto: {saida} quadros ({saida / fps:.1f} s). Falas em:', ', '.join(f"{f['t']:.2f}" for f in falas))
