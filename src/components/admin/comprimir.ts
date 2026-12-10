/** Lado maior da foto depois de comprimir: nítida no celular e leve no 4G da maternidade. */
const LADO_MAX = 1600;

function paraBlob(canvas: HTMLCanvasElement, tipo: string, qualidade: number): Promise<Blob | null> {
  return new Promise((resolver) => canvas.toBlob(resolver, tipo, qualidade));
}

/**
 * Redimensiona e recomprime a foto no próprio celular, antes do envio.
 * WebP quando o navegador sabe gerar; senão JPEG (Safari antigo devolve PNG para WebP).
 * A orientação EXIF já é aplicada pelo createImageBitmap.
 */
export async function comprimirFoto(arquivo: File): Promise<Blob> {
  const imagem = await createImageBitmap(arquivo, { imageOrientation: "from-image" });
  const escala = Math.min(1, LADO_MAX / Math.max(imagem.width, imagem.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(imagem.width * escala);
  canvas.height = Math.round(imagem.height * escala);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas indisponível");
  ctx.drawImage(imagem, 0, 0, canvas.width, canvas.height);
  imagem.close();

  const webp = await paraBlob(canvas, "image/webp", 0.8);
  if (webp?.type === "image/webp") return webp;
  const jpeg = await paraBlob(canvas, "image/jpeg", 0.85);
  if (!jpeg) throw new Error("Não consegui comprimir a foto");
  return jpeg;
}
