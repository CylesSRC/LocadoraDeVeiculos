import axios from "axios";
import { normalizarIdentificadores } from "../utils/identificadores";

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? "http://localhost:3001",
  timeout: 10000,
});

export interface ApiService<T extends { id?: string }> {
  listar(): Promise<T[]>;
  buscarPorId(id: string): Promise<T>;
  criar(dados: Omit<T, "id">): Promise<T>;
  atualizar(id: string, dados: Omit<T, "id">): Promise<T>;
  excluir(id: string): Promise<void>;
}

export function criarServico<T extends { id?: string }>(
  recurso: string,
): ApiService<T> {
  return {
    listar: async (): Promise<T[]> => {
      const resposta = await api.get<T[]>(`/${recurso}`);
      return resposta.data.map(normalizarIdentificadores);
    },
    buscarPorId: async (id: string): Promise<T> => {
      const resposta = await api.get<T>(`/${recurso}/${id}`);
      return normalizarIdentificadores(resposta.data);
    },
    criar: async (dados: Omit<T, "id">): Promise<T> => {
      const resposta = await api.post<T>(`/${recurso}`, dados);
      return normalizarIdentificadores(resposta.data);
    },
    atualizar: async (id: string, dados: Omit<T, "id">): Promise<T> => {
      const resposta = await api.put<T>(`/${recurso}/${id}`, dados);
      return normalizarIdentificadores(resposta.data);
    },
    excluir: async (id: string): Promise<void> => {
      await api.delete(`/${recurso}/${id}`);
    },
  };
}
