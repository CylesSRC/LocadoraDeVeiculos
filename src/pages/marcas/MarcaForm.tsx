import { useState, type FormEvent } from "react";
import type { Marca } from "../../models/Marca";
import { Button } from "../../components/Button";
import { Input } from "../../components/Input";

export type DadosMarca = Omit<Marca, "id">;

interface MarcaFormProps {
  marca?: Marca;
  onSubmit: (dados: DadosMarca) => Promise<void>;
  onCancel: () => void;
}

export function MarcaForm({ marca, onSubmit, onCancel }: MarcaFormProps) {
  const [nome, setNome] = useState(marca?.nome ?? "");
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);

  async function enviarFormulario(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nomeLimpo = nome.trim();

    if (!nomeLimpo) {
      setErro("Informe o nome da marca.");
      return;
    }

    setErro("");
    setSalvando(true);
    try {
      await onSubmit({ nome: nomeLimpo });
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
        label="Nome da marca"
        name="nome"
        value={nome}
        placeholder="Ex.: Toyota"
        required
        error={erro}
        onChange={setNome}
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
