import type { Locacao } from "../models/Locacao";
import { criarServico } from "./api";

export const locacaoService = criarServico<Locacao>("locacoes");
