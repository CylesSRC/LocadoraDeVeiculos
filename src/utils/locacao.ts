function diaEmUtc(data: string) {
  const partes = data.split("-").map(Number);
  if (partes.length !== 3 || partes.some((parte) => !Number.isInteger(parte) || parte <= 0)) {
    return undefined;
  }

  const [ano, mes, dia] = partes;
  const instante = Date.UTC(ano, mes - 1, dia);
  const dataConvertida = new Date(instante);

  if (
    dataConvertida.getUTCFullYear() !== ano ||
    dataConvertida.getUTCMonth() !== mes - 1 ||
    dataConvertida.getUTCDate() !== dia
  ) {
    return undefined;
  }

  return instante;
}

export function calcularDiarias(dataRetirada: string, dataDevolucaoPrevista: string) {
  const retirada = diaEmUtc(dataRetirada);
  const devolucao = diaEmUtc(dataDevolucaoPrevista);

  if (retirada === undefined || devolucao === undefined || devolucao <= retirada) return 0;

  return Math.ceil((devolucao - retirada) / 86_400_000);
}

export function calcularValorLocacao(
  dataRetirada: string,
  dataDevolucaoPrevista: string,
  valorDiaria: number,
) {
  if (!Number.isFinite(valorDiaria) || valorDiaria < 0) return 0;

  const total = calcularDiarias(dataRetirada, dataDevolucaoPrevista) * valorDiaria;
  return Math.round((total + Number.EPSILON) * 100) / 100;
}

export function calcularDiariasNaDevolucao(dataRetirada: string, dataDevolucaoReal: string) {
  const retirada = diaEmUtc(dataRetirada);
  const devolucao = diaEmUtc(dataDevolucaoReal);

  if (retirada === undefined || devolucao === undefined || devolucao < retirada) return 0;

  return Math.max(1, Math.ceil((devolucao - retirada) / 86_400_000));
}

export function calcularValorFinalLocacao(
  dataRetirada: string,
  dataDevolucaoReal: string,
  valorDiaria: number,
) {
  if (!Number.isFinite(valorDiaria) || valorDiaria < 0) return 0;

  const total = calcularDiariasNaDevolucao(dataRetirada, dataDevolucaoReal) * valorDiaria;
  return Math.round((total + Number.EPSILON) * 100) / 100;
}
