import { useState, type FormEvent } from "react";
import { AlertMessage } from "../../components/AlertMessage";
import { Button } from "../../components/Button";
import { Input } from "../../components/Input";
import { Select } from "../../components/Select";
import type { Marca } from "../../models/Marca";
import type { Modelo } from "../../models/Modelo";
import type { SituacaoVeiculo, Veiculo } from "../../models/Veiculo";

export type DadosVeiculo = Omit<Veiculo, "id">;

interface VeiculoFormProps {
  veiculo?: Veiculo;
  modelos: Modelo[];
  marcas: Marca[];
  onSubmit: (dados: DadosVeiculo) => Promise<void>;
  onCancel: () => void;
}

const opcoesSituacao: { value: SituacaoVeiculo; label: string }[] = [
  { value: "DISPONIVEL", label: "Disponível" },
  { value: "EM_MANUTENCAO", label: "Em manutenção" },
];

export function VeiculoForm({
  veiculo,
  modelos,
  marcas,
  onSubmit,
  onCancel,
}: VeiculoFormProps) {
  const [chassi, setChassi] = useState(veiculo?.chassi ?? "");
  const [placa, setPlaca] = useState(veiculo?.placa ?? "");
  const [anoFabricacao, setAnoFabricacao] = useState(
    veiculo?.anoFabricacao.toString() ?? new Date().getFullYear().toString(),
  );
  const [cor, setCor] = useState(veiculo?.cor ?? "");
  const [kmRodado, setKmRodado] = useState(veiculo?.kmRodado.toString() ?? "0");
  const [modeloId, setModeloId] = useState(veiculo?.modeloId ?? "");
  const [situacao, setSituacao] = useState<SituacaoVeiculo>(
    veiculo?.situacao ?? "DISPONIVEL",
  );
  const [erros, setErros] = useState<Record<string, string>>({});
  const [salvando, setSalvando] = useState(false);

  const opcoesModelo = modelos.map((modelo) => {
    const marca = marcas.find((item) => item.id === modelo.marcaId);
    const nomeMarca = marca ? `${marca.nome} ` : "";
    return {
      value: modelo.id ?? "",
      label: `${nomeMarca}${modelo.nome} (${modelo.ano})`,
    };
  });

  async function enviarFormulario(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const chassiNormalizado = chassi.trim().toUpperCase().replace(/\s+/g, "");
    const placaNormalizada = placa.trim().toUpperCase().replace(/\s+/g, "");
    const anoNumerico = Number(anoFabricacao);
    const kmNumerico = Number(kmRodado);
    const novosErros: Record<string, string> = {};

    if (!chassiNormalizado) novosErros.chassi = "Informe o chassi.";
    if (!placaNormalizada) novosErros.placa = "Informe a placa.";
    if (!Number.isInteger(anoNumerico) || anoNumerico < 1) {
      novosErros.anoFabricacao = "Informe um ano válido.";
    }
    if (!cor.trim()) novosErros.cor = "Informe a cor do veículo.";
    if (!Number.isInteger(kmNumerico) || kmNumerico < 0) {
      novosErros.kmRodado = "Informe uma quilometragem válida.";
    }
    if (!modeloId) novosErros.modeloId = "Selecione um modelo.";

    setErros(novosErros);
    if (Object.keys(novosErros).length > 0) return;

    setSalvando(true);
    try {
      await onSubmit({
        chassi: chassiNormalizado,
        placa: placaNormalizada,
        anoFabricacao: anoNumerico,
        cor: cor.trim(),
        kmRodado: kmNumerico,
        modeloId,
        situacao,
      });
      onCancel();
    } catch {
      // A página exibe a mensagem de erro da API ou de duplicidade.
    } finally {
      setSalvando(false);
    }
  }

  return (
    <form onSubmit={enviarFormulario}>
      {modelos.length === 0 && (
        <AlertMessage
          type="warning"
          message="Cadastre um modelo antes de adicionar um veículo."
        />
      )}
      <div className="row">
        <div className="col-12 col-md-6">
          <Input
            label="Chassi"
            name="chassi"
            value={chassi}
            placeholder="Número do chassi"
            required
            error={erros.chassi}
            onChange={setChassi}
          />
        </div>
        <div className="col-12 col-md-6">
          <Input
            label="Placa"
            name="placa"
            value={placa}
            placeholder="Ex.: ABC1D23"
            required
            error={erros.placa}
            onChange={setPlaca}
          />
        </div>
        <div className="col-12 col-md-6">
          <Input
            label="Ano de fabricação"
            name="anoFabricacao"
            type="number"
            value={anoFabricacao}
            required
            error={erros.anoFabricacao}
            onChange={setAnoFabricacao}
          />
        </div>
        <div className="col-12 col-md-6">
          <Input
            label="Cor"
            name="cor"
            value={cor}
            placeholder="Ex.: Prata"
            required
            error={erros.cor}
            onChange={setCor}
          />
        </div>
        <div className="col-12 col-md-6">
          <Input
            label="Quilometragem atual"
            name="kmRodado"
            type="number"
            value={kmRodado}
            required
            error={erros.kmRodado}
            onChange={setKmRodado}
          />
        </div>
        <div className="col-12 col-md-6">
          <Select
            label="Situação"
            name="situacao"
            value={situacao}
            options={opcoesSituacao}
            onChange={(valor) => setSituacao(valor as SituacaoVeiculo)}
          />
        </div>
      </div>
      <Select
        label="Modelo"
        name="modeloId"
        value={modeloId}
        options={opcoesModelo}
        required
        error={erros.modeloId}
        onChange={setModeloId}
      />
      <div className="d-flex justify-content-end gap-2">
        <Button label="Cancelar" variant="secondary" onClick={onCancel} />
        <Button
          label={salvando ? "Salvando..." : "Salvar"}
          type="submit"
          disabled={salvando || modelos.length === 0}
        />
      </div>
    </form>
  );
}
