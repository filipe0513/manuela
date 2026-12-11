/** Um momento da história: foto + texto, só foto ou só texto (sempre pelo menos um dos dois). */
export type Momento = {
  id: string;
  texto?: string;
  foto?: { arquivo: string; alt: string };
};

/** Vários momentos reunidos sob um título (carrossel). */
export type Grupo = { id: string; titulo: string; momentos: Momento[] };

/** O que há num mês, na ordem: momentos soltos e grupos. */
export type Item = { tipo: "momento"; momento: Momento } | { tipo: "grupo"; grupo: Grupo };

export type Mes = {
  id: string;
  titulo: string;
  /** Mostrado quando o mês ainda não tem momentos (ex.: dezembro antes do parto). */
  emBreve?: string;
  momentos: Momento[];
};

export type Historia = {
  meses: Mes[];
};

/** Limite de caracteres do texto de um momento (o banco confere o mesmo valor). */
export const TEXTO_MAX = 600;
