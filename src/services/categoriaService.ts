import type { Categoria } from "../models/Categoria";
import { criarServico } from "./api";

export const categoriaService = criarServico<Categoria>("categorias");
