export function normalizarIdentificadorVeiculo(valor: string) {
  return valor.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
}

export function normalizarCpf(valor: string) {
  return valor.replace(/\D/g, "");
}

export function normalizarCnh(valor: string) {
  return valor.trim().toUpperCase().replace(/\s+/g, "");
}

export function existeIdentificadorDuplicado<T extends { id?: string }>(
  registros: readonly T[],
  idAtual: string | undefined,
  valorInformado: string,
  obterValor: (registro: T) => string,
  normalizar: (valor: string) => string,
) {
  const valorNormalizado = normalizar(valorInformado);

  return registros.some((registro) => (
    (idAtual === undefined || registro.id !== idAtual)
    && normalizar(obterValor(registro)) === valorNormalizado
  ));
}

export function existeRegistroVinculado<T>(
  registros: readonly T[],
  estaVinculado: (registro: T) => boolean,
) {
  return registros.some(estaVinculado);
}
