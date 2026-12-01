import { useState, type FormEvent } from "react";
import { AlertMessage } from "../../components/AlertMessage";
import { Button } from "../../components/Button";
import { Input } from "../../components/Input";
import { Select } from "../../components/Select";
import { TextArea } from "../../components/TextArea";
import {
  tipoServicoManutencaoFormatado,
  type Manutencao,
  type SituacaoManutencao,
  type TipoServicoManutencao,
} from "../../models/Manutencao";
import type { Modelo } from "../../models/Modelo";
import type { Veiculo } from "../../models/Veiculo";

export type DadosManutencao = Omit<Manutencao, "id">;

const opcoesSituacao: { value: string; label: string }[] = [
  { value: "EM_ANDAMENTO", label: "Em andamento" },
  { value: "CONCLUIDA", label: "Concluída" },
];

const opcoesTipoServico = Object.entries(tipoServicoManutencaoFormatado)
  .map(([value, label]) => ({ value, label }));

function dataLocalHoje() {
  const hoje = new Date();
  return `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, "0")}-${String(hoje.getDate()).padStart(2, "0")}`;
}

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
  const [situacao, setSituacao] = useState<SituacaoManutencao>(
    manutencao?.situacao ?? (manutencao ? "CONCLUIDA" : "EM_ANDAMENTO"),
  );
  const [dataConclusao, setDataConclusao] = useState(
    manutencao?.dataConclusao ?? (manutencao && manutencao.situacao !== "EM_ANDAMENTO" ? manutencao.data : dataLocalHoje()),
  );
  const [tipoServico, setTipoServico] = useState<TipoServicoManutencao>(
    manutencao?.tipoServico ?? (manutencao ? "OUTRO" : "ROTINA"),
  );
  const [descricao, setDescricao] = useState(manutencao?.descricao ?? "");
  const [detalhesAberto, setDetalhesAberto] = useState(
    Boolean(manutencao?.descricao) || manutencao?.tipoServico === "BATIDA_AVARIA",
  );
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
  const veiculoSelecionado = veiculos.find((veiculo) => veiculo.id === veiculoId);
  const modeloSelecionado = modelos.find((modelo) => modelo.id === veiculoSelecionado?.modeloId);

  async function enviarFormulario(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const descricaoLimpa = descricao.trim();
    const valorNumerico = Number(valor);
    const novosErros: Record<string, string> = {};

    if (!data) novosErros.data = "Informe a data da manutenção.";
    if (situacao === "CONCLUIDA" && !dataConclusao) {
      novosErros.dataConclusao = "Informe a data de conclusão.";
    }
    if (situacao === "CONCLUIDA" && data && dataConclusao < data) {
      novosErros.dataConclusao = "A conclusão não pode ser anterior ao início da manutenção.";
    }
    if (tipoServico === "BATIDA_AVARIA" && !descricaoLimpa) {
      novosErros.descricao = "Descreva o que aconteceu com o veículo.";
      setDetalhesAberto(true);
    }
    if (!Number.isFinite(valorNumerico) || valorNumerico < 0) {
      novosErros.valor = "Informe um valor válido, igual ou maior que zero.";
    }
    if (!veiculoId) novosErros.veiculoId = "Selecione um veículo.";

    setErros(novosErros);
    if (Object.keys(novosErros).length > 0) return;

    setSalvando(true);
    try {
      await onSubmit({
        data,
        dataConclusao: situacao === "CONCLUIDA" ? dataConclusao : undefined,
        situacao,
        tipoServico,
        descricao: descricaoLimpa,
        valor: valorNumerico,
        veiculoId,
      });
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
      {manutencao?.situacao === "EM_ANDAMENTO" ? (
        <div className="mb-3">
          <span className="form-label d-block">Veículo</span>
          <p className="form-control-plaintext mb-0">
            {veiculoSelecionado
              ? `${veiculoSelecionado.placa}${modeloSelecionado ? ` · ${modeloSelecionado.nome}` : ""}`
              : "Veículo não encontrado"}
          </p>
        </div>
      ) : (
        <Select
          label="Veículo"
          name="veiculoId"
          value={veiculoId}
          options={opcoesVeiculo}
          required
          error={erros.veiculoId}
          onChange={setVeiculoId}
        />
      )}
      {!manutencao && (
        <Select
          label="Situação"
          name="situacaoManutencao"
          value={situacao}
          options={opcoesSituacao}
          onChange={(valorSelecionado) => setSituacao(valorSelecionado as SituacaoManutencao)}
        />
      )}
      {manutencao && (
        <AlertMessage
          type="info"
          message={situacao === "EM_ANDAMENTO"
            ? "Esta manutenção está em andamento. Para encerrá-la, use o botão Concluir na lista."
            : "Este registro já foi concluído. A situação não pode ser alterada por aqui."}
        />
      )}
      {situacao === "CONCLUIDA" && (
        <Input
          label="Data de conclusão"
          name="dataConclusao"
          type="date"
          value={dataConclusao}
          required
          error={erros.dataConclusao}
          onChange={setDataConclusao}
        />
      )}
      <Select
        label="Tipo de serviço"
        name="tipoServico"
        value={tipoServico}
        options={opcoesTipoServico}
        required
        onChange={(valorSelecionado) => {
          const tipoSelecionado = valorSelecionado as TipoServicoManutencao;
          setTipoServico(tipoSelecionado);
          if (tipoSelecionado === "BATIDA_AVARIA") setDetalhesAberto(true);
          if (tipoSelecionado !== "BATIDA_AVARIA") {
            setErros((errosAtuais) => ({ ...errosAtuais, descricao: "" }));
          }
        }}
      />
      <div className="mb-3">
        <button
          className="btn btn-link p-0 text-decoration-none"
          type="button"
          aria-expanded={detalhesAberto}
          onClick={() => setDetalhesAberto((aberto) => !aberto)}
        >
          {detalhesAberto ? "Ocultar detalhes" : "Adicionar detalhes"}
        </button>
        {tipoServico === "BATIDA_AVARIA" && (
          <span className="small text-secondary ms-2">Descreva a ocorrência.</span>
        )}
      </div>
      {detalhesAberto && (
        <TextArea
          label={tipoServico === "BATIDA_AVARIA" ? "O que aconteceu com o veículo?" : "Detalhes do serviço"}
          name="descricao"
          value={descricao}
          rows={3}
          placeholder={tipoServico === "BATIDA_AVARIA"
            ? "Informe como ocorreu e quais partes foram danificadas"
            : "Ex.: troca de óleo e filtros"}
          error={erros.descricao}
          onChange={setDescricao}
        />
      )}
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
          label={salvando ? "Salvando..." : manutencao ? "Salvar alterações" : situacao === "EM_ANDAMENTO" ? "Iniciar manutenção" : "Registrar serviço concluído"}
          type="submit"
          disabled={salvando || veiculos.length === 0}
        />
      </div>
    </form>
  );
}
