import type { Momento } from "@/content/tipos";
import { FotoAmpliavel } from "./FotoAmpliavel";

/** Tamanho da letra no momento só de texto: quanto mais longo, menor, para caber no quadrado. */
function tamanhoTexto(texto: string): "g" | "m" | "p" {
  if (texto.length <= 120) return "g";
  if (texto.length <= 300) return "m";
  return "p";
}

type Props = {
  momento: Omit<Momento, "id">;
  /** Lado do giro: alterna entre um momento e outro, como fotos coladas num álbum. */
  lado: "esq" | "dir";
  /** Prévia local (blob:) da foto, usada no formulário do admin antes de enviar. */
  srcPrevia?: string;
  className?: string;
  revelar?: boolean;
  /** Usa a foto inteira no lugar da miniatura. */
  grande?: boolean;
  /** Tocar na foto abre em tela cheia. */
  ampliavel?: boolean;
};

export function Polaroid({ momento, lado, srcPrevia, className = "", revelar = false, grande = false, ampliavel = false }: Props) {
  const { foto, texto } = momento;
  const classes = `polaroid polaroid--${lado} ${className}`.trim();
  const reveal = revelar ? { "data-reveal": true } : {};

  if (!foto) {
    return (
      <figure className={`${classes} polaroid--so-texto`} {...reveal}>
        <div className="polaroid__quadro" data-tamanho={tamanhoTexto(texto ?? "")}>
          <p>{texto}</p>
        </div>
      </figure>
    );
  }

  const inteira = foto.arquivo ? `/midia/${encodeURIComponent(foto.arquivo)}` : null;
  const src = srcPrevia ?? (inteira && !grande ? `${inteira}?mini` : inteira);
  return (
    <figure className={classes} {...reveal}>
      <div className="polaroid__quadro">
        {src && ampliavel && inteira ? (
          <FotoAmpliavel src={src} inteira={inteira} alt={foto.alt} />
        ) : src ? (
          // eslint-disable-next-line @next/next/no-img-element -- rota protegida por senha, não passa pelo otimizador
          <img src={src} alt={foto.alt} loading="lazy" decoding="async" />
        ) : (
          <div className="polaroid__exemplo" role="img" aria-label={foto.alt} />
        )}
      </div>
      {texto && <figcaption>{texto}</figcaption>}
    </figure>
  );
}
