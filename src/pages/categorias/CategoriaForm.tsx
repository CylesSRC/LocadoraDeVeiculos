import { useState, type FormEvent } from "react";
import type { Categoria } from "../../models/Categoria";
import { Button } from "../../components/Button";
import { Input } from "../../components/Input";

export type DadosCategoria = Omit<Categoria, "id">;

interface CategoriaFormProps {
  categoria?: Categoria;
  onSubmit: (dados: DadosCategoria) => Promise<void>;
  onCancel: () => void;
}

export function CategoriaForm({ categoria, onSubmit, onCancel }: CategoriaFormProps) {
  const [nome, setNome] = useState(categoria?.nome ?? "");
  const [valorLocacao, setValorLocacao] = useState(
    categoria?.valorLocacao.toString() ?? "",
  );
  const [erroNome, setErroNome] = useState("");
  const [erroValor, setErroValor] = useState("");
  const [salvando, setSalvando] = useState(false);

  async function enviarFormulario(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const nomeLimpo = nome.trim();
    const valorNumerico = Number(valorLocacao);
    const nomeInvalido = nomeLimpo.length === 0;
    const valorInvalido = !Number.isFinite(valorNumerico) || valorNumerico <= 0;

    setErroNome(nomeInvalido ? "Informe o nome da categoria." : "");
    setErroValor(valorInvalido ? "Informe um valor de diária maior que zero." : "");
    if (nomeInvalido || valorInvalido) return;

    setSalvando(true);
    try {
      await onSubmit({ nome: nomeLimpo, valorLocacao: valorNumerico });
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
        label="Nome da categoria"
        name="nome"
        value={nome}
        placeholder="Ex.: Econômico"
        required
        error={erroNome}
        onChange={setNome}
      />
      <Input
        label="Valor da diária"
        name="valorLocacao"
        type="number"
        value={valorLocacao}
        placeholder="120.00"
        required
        min={0.01}
        step={0.01}
        error={erroValor}
        onChange={setValorLocacao}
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
