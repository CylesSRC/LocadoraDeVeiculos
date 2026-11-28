import assert from "node:assert/strict";
import test from "node:test";
import {
  calcularDiarias,
  calcularDiariasNaDevolucao,
  calcularValorFinalLocacao,
  calcularValorLocacao,
} from "../src/utils/locacao.ts";
import { calcularSaldoDisponivel, locacaoPodeReceberPagamento, ultrapassaSaldoPagamento } from "../src/utils/pagamento.ts";
import { normalizarIdentificadores } from "../src/utils/identificadores.ts";

test("calcula as diárias entre a retirada e a devolução prevista", () => {
  assert.equal(calcularDiarias("2026-11-28", "2026-12-01"), 3);
  assert.equal(calcularValorLocacao("2026-11-28", "2026-12-01", 120), 360);
});

test("cobra pelo menos uma diária quando a devolução ocorre no mesmo dia", () => {
  assert.equal(calcularDiariasNaDevolucao("2026-11-28", "2026-11-28"), 1);
  assert.equal(calcularValorFinalLocacao("2026-11-28", "2026-11-28", 280), 280);
});

test("calcula o valor final usando a data real de devolução", () => {
  assert.equal(calcularDiariasNaDevolucao("2026-11-28", "2026-12-01"), 3);
  assert.equal(calcularValorFinalLocacao("2026-11-28", "2026-12-01", 180), 540);
});

test("retorna zero para datas inválidas ou intervalos impossíveis", () => {
  assert.equal(calcularDiarias("2026-02-30", "2026-03-01"), 0);
  assert.equal(calcularDiariasNaDevolucao("2026-11-29", "2026-11-28"), 0);
  assert.equal(calcularValorFinalLocacao("2026-11-28", "2026-11-29", -10), 0);
});

test("calcula o saldo considerando pagamentos pendentes e pagos, mas ignora estornos", () => {
  const pagamentos = [
    { id: "1", locacaoId: "10", data: "2026-11-28", valor: 200, forma: "PIX", status: "PAGO" },
    { id: "2", locacaoId: "10", data: "2026-11-28", valor: 150, forma: "DINHEIRO", status: "PENDENTE" },
    { id: "3", locacaoId: "10", data: "2026-11-28", valor: 100, forma: "PIX", status: "ESTORNADO" },
  ];

  assert.equal(calcularSaldoDisponivel(500, pagamentos), 150);
  assert.equal(calcularSaldoDisponivel(500, pagamentos, "2"), 300);
  assert.equal(ultrapassaSaldoPagamento(150, 150), false);
  assert.equal(ultrapassaSaldoPagamento(150.01, 150), true);
  assert.equal(locacaoPodeReceberPagamento("FINALIZADA", 450, pagamentos), true);
  assert.equal(locacaoPodeReceberPagamento("FINALIZADA", 450, [...pagamentos, {
    id: "4", locacaoId: "10", data: "2026-11-28", valor: 150, forma: "PIX", status: "PAGO",
  }]), false);
  assert.equal(locacaoPodeReceberPagamento("CANCELADA", 500, []), false);
});

test("normaliza identificadores numéricos e referências para texto", () => {
  const locacao = normalizarIdentificadores({ id: 1, clienteId: 2, veiculoId: "3" });

  assert.deepEqual(locacao, { id: "1", clienteId: "2", veiculoId: "3" });
});
