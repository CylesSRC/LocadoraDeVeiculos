import { useState, type FormEvent } from "react";
import { Button } from "../../components/Button";
import { Input } from "../../components/Input";
import { Select } from "../../components/Select";
import type { Categoria } from "../../models/Categoria";
import type { Marca } from "../../models/Marca";
import type { Modelo } from "../../models/Modelo";

export type DadosModelo = Omit<Modelo, "id">;

interface ModeloFormProps {
  modelo?: Modelo;
  marcas: Marca[];
  categorias: Categoria[];
  onSubmit: (dados: DadosModelo) => Promise<void>;
  onCancel: () => void;
}

export function ModeloForm({
  modelo,
  marcas,
  categorias,
  onSubmit,
  onCancel,
}: ModeloFormProps) {
  const [nome, setNome] = useState(modelo?.nome ?? "");
  const [ano, setAno] = useState(modelo?.ano.toString() ?? new Date().getFullYear().toString());
  const [marcaId, setMarcaId] = useState(modelo?.marcaId ?? "");
  const [categoriaId, setCategoriaId] = useState(modelo?.categoriaId ?? "");
  const [erros, setErros] = useState<Record<string, string>>({});
  const [salvando, setSalvando] = useState(false);

  async function enviarFormulario(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const nomeLimpo = nome.trim();
    const anoNumerico = Number(ano);
    const novosErros: Record<string, string> = {};

    if (!nomeLimpo) novosErros.nome = "Informe o nome do modelo.";
    if (!Number.isInteger(anoNumerico) || anoNumerico < 1) {
      novosErros.ano = "Informe um ano válido.";
    }
    if (!marcaId) novosErros.marcaId = "Selecione uma marca.";
    if (!categoriaId) novosErros.categoriaId = "Selecione uma categoria.";

    setErros(novosErros);
    if (Object.keys(novosErros).length > 0) return;

    setSalvando(true);
    try {
      await onSubmit({ nome: nomeLimpo, ano: anoNumerico, marcaId, categoriaId });
      onCancel();
    } catch {
      // A página exibe a mensagem de erro da API.
    } finally {
      setSalvando(false);
    }
  }

  return (
    <form onSubmit={enviarFormulario}>
      <Input
        label="Nome do modelo"
        name="nome"
        value={nome}
        placeholder="Ex.: Corolla"
        required
        error={erros.nome}
        onChange={setNome}
      />
      <Input
        label="Ano do modelo"
        name="ano"
        type="number"
        value={ano}
        required
        error={erros.ano}
        onChange={setAno}
      />
      <Select
        label="Marca"
        name="marcaId"
        value={marcaId}
        options={marcas.map((marca) => ({
          value: marca.id ?? "",
          label: marca.nome,
        }))}
        required
        error={erros.marcaId}
        onChange={setMarcaId}
      />
      <Select
        label="Categoria"
        name="categoriaId"
        value={categoriaId}
        options={categorias.map((categoria) => ({
          value: categoria.id ?? "",
          label: categoria.nome,
        }))}
        required
        error={erros.categoriaId}
        onChange={setCategoriaId}
      />
      <div className="d-flex justify-content-end gap-2">
        <Button label="Cancelar" variant="secondary" onClick={onCancel} />
        <Button
          label={salvando ? "Salvando..." : "Salvar"}
          type="submit"
          disabled={salvando}
        />
      </div>
    </form>
  );
}
