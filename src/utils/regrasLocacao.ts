import type { StatusLocacao } from "../models/Locacao";
import type { SituacaoVeiculo } from "../models/Veiculo";
import { calcularDiarias } from "./locacao.ts";

export function veiculoPodeSerLocado(situacao: SituacaoVeiculo, possuiLocacaoAberta: boolean) {
  return situacao === "DISPONIVEL" && !possuiLocacaoAberta;
}

export function cnhValidaNaRetirada(validadeCnh: string, dataRetirada: string) {
  return Boolean(validadeCnh && dataRetirada && validadeCnh >= dataRetirada);
}

export function devolucaoPrevistaValida(dataRetirada: string, dataDevolucaoPrevista: string) {
  return calcularDiarias(dataRetirada, dataDevolucaoPrevista) > 0;
}

export function quilometragemDevolucaoValida(kmRetirada: number, kmDevolucao: number) {
  return Number.isInteger(kmDevolucao) && kmDevolucao >= kmRetirada;
}

export function podeEmitirNotaFiscal(status: StatusLocacao, jaExisteNotaFiscal: boolean) {
  return status === "FINALIZADA" && !jaExisteNotaFiscal;
}
