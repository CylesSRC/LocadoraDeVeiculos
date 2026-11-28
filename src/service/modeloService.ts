import type { Modelo } from "../models/Modelo";
import { criarServico } from "./api";

export const modeloService = criarServico<Modelo>("modelos");
