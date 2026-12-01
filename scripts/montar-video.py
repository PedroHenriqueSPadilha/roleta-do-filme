"""Junta os quadros gravados com a narração da Pipoca num .mp4 para o LinkedIn.

Roda depois do scripts/gravar-video.mjs, com um Python que tenha numpy, soundfile e imageio-ffmpeg:

    python scripts/montar-video.py

Cada frase entra no instante em que o roteiro mandou a Pipoca falar (video/tempos.json),
então boca, balão e voz andam juntos.
"""

import json
import os
import subprocess

import imageio_ffmpeg
import numpy as np
import soundfile as sf

tempos = json.load(open('video/tempos.json'))
frases = {f['arquivo']: f for f in json.load(open('video/frases/frases.json'))['frases']}
SR = 44100
duracao = tempos['duracao']

trilha = np.zeros(int(SR * duracao) + SR, dtype=np.float32)
for fala in tempos['falas']:
    clipe, sr = sf.read(f"video/frases/{fala['arquivo']}", dtype='float32')
    if clipe.ndim > 1:
        clipe = clipe.mean(1)
    if sr != SR:
        x = np.linspace(0, len(clipe) - 1, int(len(clipe) * SR / sr))
        clipe = np.interp(x, np.arange(len(clipe)), clipe).astype(np.float32)
    i = int(SR * (fala['t'] + 0.05))  # o balão começa a digitar e a voz vem colada
    trilha[i:i + len(clipe)] += clipe[: max(0, len(trilha) - i)]
trilha = trilha[: int(SR * duracao)]
trilha *= 0.95 / max(1e-6, float(np.abs(trilha).max()))
if os.environ.get('SEM_VOZ'):
    trilha[:] = 0  # versão só com o balão: o LinkedIn toca o vídeo mudo de qualquer jeito
sf.write('video/audio.wav', trilha, SR)

ff = imageio_ffmpeg.get_ffmpeg_exe()
subprocess.run(
    [
        ff, '-y', '-loglevel', 'error',
        '-framerate', str(tempos['fps']), '-i', 'video/quadros/%05d.jpg',
        '-i', 'video/audio.wav',
        # 1080p e cor na faixa de TV: o JPEG do screencast vem em faixa cheia e alguns players desbotam
        '-vf', 'scale=1920:1080:flags=lanczos:out_range=tv,format=yuv420p',
        '-c:v', 'libx264', '-preset', 'slow', '-crf', '17',
        '-c:a', 'aac', '-b:a', '192k',
        '-movflags', '+faststart', '-shortest',
        'video/roleta-do-filme-sem-voz.mp4' if os.environ.get('SEM_VOZ') else 'video/roleta-do-filme.mp4',
    ],
    check=True,
)
print(f"Pronto: video/roleta-do-filme{'-sem-voz' if os.environ.get('SEM_VOZ') else ''}.mp4 ({duracao:.1f} s)")
