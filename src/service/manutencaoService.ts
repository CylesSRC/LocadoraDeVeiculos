import type { Manutencao } from "../models/Manutencao";
import { criarServico } from "./api";

export const manutencaoService = criarServico<Manutencao>("manutencoes");
