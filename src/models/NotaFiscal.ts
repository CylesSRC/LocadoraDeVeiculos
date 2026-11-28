export interface NotaFiscal {
  id?: string;
  numero: string;
  serie: string;
  dataEmissao: string;
  valor: number;
  locacaoId: string;
}

export const notaFiscalInicial: NotaFiscal = {
  numero: "",
  serie: "",
  dataEmissao: "",
  valor: 0,
  locacaoId: "",
};
