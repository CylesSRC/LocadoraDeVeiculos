import { useState, type FormEvent } from "react";
import { AlertMessage } from "../../components/AlertMessage";
import { Button } from "../../components/Button";
import { Input } from "../../components/Input";
import { Select } from "../../components/Select";
import { TextArea } from "../../components/TextArea";
import type { Manutencao } from "../../models/Manutencao";
import type { Modelo } from "../../models/Modelo";
import type { Veiculo } from "../../models/Veiculo";

export type DadosManutencao = Omit<Manutencao, "id">;

interface ManutencaoFormProps {
  manutencao?: Manutencao;
  veiculos: Veiculo[];
  modelos: Modelo[];
  onSubmit: (dados: DadosManutencao) => Promise<void>;
  onCancel: () => void;
}

export function ManutencaoForm({
  manutencao,
  veiculos,
  modelos,
  onSubmit,
  onCancel,
}: ManutencaoFormProps) {
  const [data, setData] = useState(manutencao?.data ?? "");
  const [descricao, setDescricao] = useState(manutencao?.descricao ?? "");
  const [valor, setValor] = useState(manutencao?.valor.toString() ?? "0");
  const [veiculoId, setVeiculoId] = useState(manutencao?.veiculoId ?? "");
  const [erros, setErros] = useState<Record<string, string>>({});
  const [salvando, setSalvando] = useState(false);

  const opcoesVeiculo = veiculos.map((veiculo) => {
    const modelo = modelos.find((item) => item.id === veiculo.modeloId);
    return {
      value: veiculo.id ?? "",
      label: `${veiculo.placa}${modelo ? ` · ${modelo.nome}` : ""}`,
    };
  });

  async function enviarFormulario(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const descricaoLimpa = descricao.trim();
    const valorNumerico = Number(valor);
    const novosErros: Record<string, string> = {};

    if (!data) novosErros.data = "Informe a data da manutenção.";
    if (!descricaoLimpa) novosErros.descricao = "Descreva o serviço realizado.";
    if (!Number.isFinite(valorNumerico) || valorNumerico < 0) {
      novosErros.valor = "Informe um valor válido, igual ou maior que zero.";
    }
    if (!veiculoId) novosErros.veiculoId = "Selecione um veículo.";

    setErros(novosErros);
    if (Object.keys(novosErros).length > 0) return;

    setSalvando(true);
    try {
      await onSubmit({ data, descricao: descricaoLimpa, valor: valorNumerico, veiculoId });
      onCancel();
    } catch {
      // A página exibe a mensagem de erro da API.
    } finally {
      setSalvando(false);
    }
  }

  return (
    <form onSubmit={enviarFormulario}>
      {veiculos.length === 0 && (
        <AlertMessage type="warning" message="Cadastre um veículo antes de registrar uma manutenção." />
      )}
      <Input
        label="Data da manutenção"
        name="data"
        type="date"
        value={data}
        required
        error={erros.data}
        onChange={setData}
      />
      <Select
        label="Veículo"
        name="veiculoId"
        value={veiculoId}
        options={opcoesVeiculo}
        required
        error={erros.veiculoId}
        onChange={setVeiculoId}
      />
      <TextArea
        label="Descrição do serviço"
        name="descricao"
        value={descricao}
        rows={3}
        placeholder="Ex.: troca de óleo e filtros"
        error={erros.descricao}
        onChange={setDescricao}
      />
      <Input
        label="Valor da manutenção"
        name="valor"
        type="number"
        value={valor}
        min={0}
        step={0.01}
        required
        error={erros.valor}
        onChange={setValor}
      />
      <div className="d-flex justify-content-end gap-2">
        <Button label="Cancelar" variant="secondary" onClick={onCancel} />
        <Button
          label={salvando ? "Salvando..." : "Salvar"}
          type="submit"
          disabled={salvando || veiculos.length === 0}
        />
      </div>
    </form>
  );
}
