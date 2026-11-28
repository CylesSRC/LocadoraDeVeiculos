import type { Cliente } from "../models/Cliente";
import { criarServico } from "./api";

export const clienteService = criarServico<Cliente>("clientes");
