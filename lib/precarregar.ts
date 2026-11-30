// Baixa e decodifica imagens antes de mostrar, para nada aparecer "em branco".
// Espera no máximo `limite` ms: rede lenta não pode travar a roleta para sempre.
export function precarregar(srcs: string[], limite = 3000): Promise<void> {
  const unicos = [...new Set(srcs.filter(Boolean))];
  const todas = Promise.all(
    unicos.map(
      (src) =>
        new Promise<void>((ok) => {
          const img = new Image();
          img.src = src;
          img.decode().then(ok, ok);
        }),
    ),
  ).then(() => undefined);
  return Promise.race([todas, new Promise<void>((ok) => setTimeout(ok, limite))]);
}
