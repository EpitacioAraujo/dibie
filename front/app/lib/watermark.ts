const TEXT = "dibiê · prévia";

/**
 * Foto do cliente com "dibiê · prévia" repetido em diagonal, pronta pra virar
 * a estampa da caneca no simulador. A marca vai gravada na imagem (não num
 * overlay) pra sair junto em qualquer print da prévia.
 */
export async function watermark(file: File): Promise<string> {
  const bmp = await createImageBitmap(file);
  // ponytail: teto de 2048px, foto de celular cheia pesa demais pro WebGL
  const scale = Math.min(1, 2048 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * scale);
  c.height = Math.round(bmp.height * scale);
  const ctx = c.getContext("2d")!;
  ctx.drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close();

  const size = Math.max(14, Math.round(c.height / 12));
  ctx.font = `600 ${size}px "DM Sans", sans-serif`;
  ctx.fillStyle = "rgba(255, 255, 255, 0.62)";
  ctx.shadowColor = "rgba(0, 0, 0, 0.3)";
  ctx.shadowBlur = size / 7;
  ctx.translate(c.width / 2, c.height / 2);
  ctx.rotate((-22 * Math.PI) / 180);

  const reach = Math.hypot(c.width, c.height) / 2;
  const stepX = ctx.measureText(TEXT).width + size * 2;
  const stepY = size * 3;
  for (let row = 0, y = -reach; y < reach; row++, y += stepY) {
    for (let x = -reach + (row % 2) * (stepX / 2); x < reach; x += stepX) {
      ctx.fillText(TEXT, x, y);
    }
  }
  return c.toDataURL("image/jpeg", 0.9);
}
