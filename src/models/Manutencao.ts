export type SituacaoManutencao = "EM_ANDAMENTO" | "CONCLUIDA";
export type TipoServicoManutencao = "ROTINA" | "TROCA_OLEO" | "PNEU" | "BATIDA_AVARIA" | "OUTRO";

export const tipoServicoManutencaoFormatado: Record<TipoServicoManutencao, string> = {
  ROTINA: "Manutenção de rotina",
  TROCA_OLEO: "Troca de óleo",
  PNEU: "Pneu",
  BATIDA_AVARIA: "Batida ou avaria",
  OUTRO: "Outro",
};

export interface Manutencao {
  id?: string;
  data: string;
  dataConclusao?: string;
  descricao: string;
  valor: number;
  veiculoId: string;
  situacao?: SituacaoManutencao;
  tipoServico?: TipoServicoManutencao;
}

export const manutencaoInicial: Manutencao = {
  data: "",
  situacao: "EM_ANDAMENTO",
  tipoServico: "ROTINA",
  descricao: "",
  valor: 0,
  veiculoId: "",
};
