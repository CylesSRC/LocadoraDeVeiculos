import type { Vistoria } from "../models/Vistoria";
import { criarServico } from "./api";

export const vistoriaService = criarServico<Vistoria>("vistorias");
