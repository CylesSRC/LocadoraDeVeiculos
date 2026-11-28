import type { Marca } from "../models/Marca";
import { criarServico } from "./api";

export const marcaService = criarServico<Marca>("marcas");
