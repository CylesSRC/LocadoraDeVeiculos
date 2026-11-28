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
import {
  cnhValidaNaRetirada,
  devolucaoPrevistaValida,
  podeEmitirNotaFiscal,
  quilometragemDevolucaoValida,
  veiculoPodeSerLocado,
} from "../src/utils/regrasLocacao.ts";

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

test("RN01 e RF07: não permite locar veículo ocupado ou em manutenção", () => {
  assert.equal(veiculoPodeSerLocado("DISPONIVEL", false), true);
  assert.equal(veiculoPodeSerLocado("DISPONIVEL", true), false);
  assert.equal(veiculoPodeSerLocado("EM_MANUTENCAO", false), false);
});

test("RN02: a devolução prevista precisa ser posterior à retirada", () => {
  assert.equal(devolucaoPrevistaValida("2026-11-28", "2026-11-29"), true);
  assert.equal(devolucaoPrevistaValida("2026-11-28", "2026-11-28"), false);
  assert.equal(devolucaoPrevistaValida("2026-11-29", "2026-11-28"), false);
});

test("RN03: a CNH deve estar válida na data da retirada", () => {
  assert.equal(cnhValidaNaRetirada("2026-11-28", "2026-11-28"), true);
  assert.equal(cnhValidaNaRetirada("2026-11-27", "2026-11-28"), false);
  assert.equal(cnhValidaNaRetirada("", "2026-11-28"), false);
});

test("RN04: o km da devolução não pode ser menor que o km da retirada", () => {
  assert.equal(quilometragemDevolucaoValida(15000, 15000), true);
  assert.equal(quilometragemDevolucaoValida(15000, 15001), true);
  assert.equal(quilometragemDevolucaoValida(15000, 14999), false);
  assert.equal(quilometragemDevolucaoValida(15000, 15000.5), false);
});

test("RN05 e RF13: nota fiscal só pode ser emitida uma vez após finalizar", () => {
  assert.equal(podeEmitirNotaFiscal("ABERTA", false), false);
  assert.equal(podeEmitirNotaFiscal("FINALIZADA", false), true);
  assert.equal(podeEmitirNotaFiscal("FINALIZADA", true), false);
  assert.equal(podeEmitirNotaFiscal("CANCELADA", false), false);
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
