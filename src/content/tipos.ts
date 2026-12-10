export type Bloco =
  | { tipo: "texto"; texto: string }
  | { tipo: "foto"; arquivo: string; alt: string; legenda?: string };

export type Mes = {
  id: string;
  titulo: string;
  /** Mostrado quando o mês ainda não tem blocos (ex.: dezembro antes do parto). */
  emBreve?: string;
  blocos: Bloco[];
};

export type Historia = {
  meses: Mes[];
};
