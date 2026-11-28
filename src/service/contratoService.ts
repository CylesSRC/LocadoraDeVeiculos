import type { Contrato } from "../models/Contrato";
import { criarServico } from "./api";

export const contratoService = criarServico<Contrato>("contratos");
