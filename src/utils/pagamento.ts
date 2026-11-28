import type { Pagamento } from "../models/Pagamento";

export function calcularSaldoDisponivel(
  valorTotalLocacao: number,
  pagamentos: Pagamento[],
  pagamentoIgnoradoId?: string,
) {
  const valorReservado = pagamentos
    .filter((pagamento) =>
      pagamento.id !== pagamentoIgnoradoId && pagamento.status !== "ESTORNADO",
    )
    .reduce((total, pagamento) => total + pagamento.valor, 0);

  const saldo = Math.max(0, valorTotalLocacao - valorReservado);
  return Math.round((saldo + Number.EPSILON) * 100) / 100;
}

export function ultrapassaSaldoPagamento(valor: number, saldoDisponivel: number) {
  return valor > saldoDisponivel + 0.009;
}
