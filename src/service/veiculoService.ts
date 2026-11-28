import type { Veiculo } from "../models/Veiculo";
import { criarServico } from "./api";

export const veiculoService = criarServico<Veiculo>("veiculos");
