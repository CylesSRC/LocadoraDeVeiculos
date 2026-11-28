export function normalizarIdentificadores<T extends { id?: string }>(registro: T): T {
  const normalizado: Record<string, unknown> = { ...registro };

  for (const chave of Object.keys(normalizado)) {
    const valor = normalizado[chave];
    if ((chave === "id" || chave.endsWith("Id")) && valor !== undefined && valor !== null) {
      normalizado[chave] = String(valor);
    }
  }

  return normalizado as T;
}
