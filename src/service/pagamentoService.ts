import type { Pagamento } from "../models/Pagamento";
import { criarServico } from "./api";

export const pagamentoService = criarServico<Pagamento>("pagamentos");
