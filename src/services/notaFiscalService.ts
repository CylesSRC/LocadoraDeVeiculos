import type { NotaFiscal } from "../models/NotaFiscal";
import { criarServico } from "./api";

export const notaFiscalService = criarServico<NotaFiscal>("notasFiscais");
