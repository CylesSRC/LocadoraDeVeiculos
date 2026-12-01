export type SituacaoManutencao = "EM_ANDAMENTO" | "CONCLUIDA";

export interface Manutencao {
  id?: string;
  data: string;
  dataConclusao?: string;
  descricao: string;
  valor: number;
  veiculoId: string;
  situacao?: SituacaoManutencao;
}

export const manutencaoInicial: Manutencao = {
  data: "",
  situacao: "EM_ANDAMENTO",
  descricao: "",
  valor: 0,
  veiculoId: "",
};
