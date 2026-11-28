import { useState, type FormEvent } from "react";
import { AlertMessage } from "../../components/AlertMessage";
import { Button } from "../../components/Button";
import { Input } from "../../components/Input";
import { Select } from "../../components/Select";
import { TextArea } from "../../components/TextArea";
import type { Categoria } from "../../models/Categoria";
import type { Cliente } from "../../models/Cliente";
import type { Modelo } from "../../models/Modelo";
import type { NivelCombustivel } from "../../models/Vistoria";
import type { Veiculo } from "../../models/Veiculo";
import { calcularDiarias, calcularValorLocacao } from "../../utils/locacao";
import { cnhValidaNaRetirada, devolucaoPrevistaValida } from "../../utils/regrasLocacao";

export interface DadosNovaLocacao {
  clienteId: string;
  veiculoId: string;
  dataRetirada: string;
  dataDevolucaoPrevista: string;
  kmRetirada: number;
  valorTotal: number;
  nivelCombustivel: NivelCombustivel;
  observacoesVistoria: string;
}

interface LocacaoFormProps {
  clientes: Cliente[];
  veiculos: Veiculo[];
  modelos: Modelo[];
  categorias: Categoria[];
  onSubmit: (dados: DadosNovaLocacao) => Promise<void>;
  onCancel: () => void;
}

function dataLocalHoje() {
  const hoje = new Date();
  return `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, "0")}-${String(hoje.getDate()).padStart(2, "0")}`;
}

function dataLocalAmanha() {
  const amanha = new Date();
  amanha.setDate(amanha.getDate() + 1);
  return `${amanha.getFullYear()}-${String(amanha.getMonth() + 1).padStart(2, "0")}-${String(amanha.getDate()).padStart(2, "0")}`;
}

const opcoesCombustivel: { value: string; label: string }[] = [
  { value: "VAZIO", label: "Vazio" },
  { value: "UM_QUARTO", label: "1/4" },
  { value: "MEIO", label: "1/2" },
  { value: "TRES_QUARTOS", label: "3/4" },
  { value: "CHEIO", label: "Cheio" },
];

const formatadorMoeda = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

export function LocacaoForm({
  clientes,
  veiculos,
  modelos,
  categorias,
  onSubmit,
  onCancel,
}: LocacaoFormProps) {
  const [clienteId, setClienteId] = useState("");
  const [veiculoId, setVeiculoId] = useState("");
  const [dataRetirada, setDataRetirada] = useState(dataLocalHoje);
  const [dataDevolucaoPrevista, setDataDevolucaoPrevista] = useState(dataLocalAmanha);
  const [kmRetirada, setKmRetirada] = useState("");
  const [nivelCombustivel, setNivelCombustivel] = useState<NivelCombustivel>("CHEIO");
  const [observacoesVistoria, setObservacoesVistoria] = useState("");
  const [erros, setErros] = useState<Record<string, string>>({});
  const [erroEnvio, setErroEnvio] = useState("");
  const [salvando, setSalvando] = useState(false);

  const clienteSelecionado = clientes.find((cliente) => cliente.id === clienteId);
  const veiculoSelecionado = veiculos.find((veiculo) => veiculo.id === veiculoId);
  const modeloSelecionado = modelos.find((modelo) => modelo.id === veiculoSelecionado?.modeloId);
  const categoriaSelecionada = categorias.find(
    (categoria) => categoria.id === modeloSelecionado?.categoriaId,
  );
  const valorDiaria = categoriaSelecionada?.valorLocacao ?? 0;
  const diarias = calcularDiarias(dataRetirada, dataDevolucaoPrevista);
  const valorTotal = calcularValorLocacao(dataRetirada, dataDevolucaoPrevista, valorDiaria);
  const cnhVencidaNaRetirada = Boolean(
    clienteSelecionado && !cnhValidaNaRetirada(clienteSelecionado.validadeCnh, dataRetirada),
  );

  const opcoesCliente = clientes.map((cliente) => ({
    value: cliente.id ?? "",
    label: `${cliente.nome} · CPF ${cliente.cpf}`,
  }));

  const opcoesVeiculo = veiculos.map((veiculo) => {
    const modelo = modelos.find((item) => item.id === veiculo.modeloId);
    const categoria = categorias.find((item) => item.id === modelo?.categoriaId);
    return {
      value: veiculo.id ?? "",
      label: `${veiculo.placa}${modelo ? ` · ${modelo.nome}` : ""}${categoria ? ` · ${formatadorMoeda.format(categoria.valorLocacao)}/dia` : ""}`,
    };
  });

  async function enviarFormulario(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const quilometragem = Number(kmRetirada);
    const novosErros: Record<string, string> = {};

    if (!clienteId) novosErros.clienteId = "Selecione um cliente.";
    if (!veiculoId) novosErros.veiculoId = "Selecione um veículo disponível.";
    if (!dataRetirada) novosErros.dataRetirada = "Informe a data de retirada.";
    if (!devolucaoPrevistaValida(dataRetirada, dataDevolucaoPrevista)) {
      novosErros.dataDevolucaoPrevista = "A devolução prevista deve ser depois da retirada.";
    }
    if (!Number.isInteger(quilometragem) || quilometragem < 0) {
      novosErros.kmRetirada = "Informe uma quilometragem válida.";
    } else if (veiculoSelecionado && quilometragem < veiculoSelecionado.kmRodado) {
      novosErros.kmRetirada = `A quilometragem deve ser igual ou maior que ${veiculoSelecionado.kmRodado} km.`;
    }
    if (clienteSelecionado && !cnhValidaNaRetirada(clienteSelecionado.validadeCnh, dataRetirada)) {
      novosErros.clienteId = "A CNH do cliente estará vencida na data de retirada.";
    }
    if (!categoriaSelecionada) {
      novosErros.veiculoId = "O veículo selecionado não tem uma categoria com diária cadastrada.";
    }

    setErros(novosErros);
    if (Object.keys(novosErros).length > 0) return;

    setSalvando(true);
    setErroEnvio("");
    try {
      await onSubmit({
        clienteId,
        veiculoId,
        dataRetirada,
        dataDevolucaoPrevista,
        kmRetirada: quilometragem,
        valorTotal,
        nivelCombustivel,
        observacoesVistoria: observacoesVistoria.trim(),
      });
      onCancel();
    } catch (erro) {
      setErroEnvio(erro instanceof Error ? erro.message : "Não foi possível iniciar a locação.");
    } finally {
      setSalvando(false);
    }
  }

  return (
    <form onSubmit={enviarFormulario}>
      {erroEnvio && <AlertMessage type="danger" message={erroEnvio} />}
      {clientes.length === 0 && (
        <AlertMessage type="warning" message="Cadastre um cliente antes de iniciar uma locação." />
      )}
      {veiculos.length === 0 && (
        <AlertMessage type="warning" message="Não há veículos disponíveis para locação." />
      )}
      {cnhVencidaNaRetirada && (
        <AlertMessage type="danger" message="A CNH deste cliente estará vencida na retirada." />
      )}

      <Select
        label="Cliente"
        name="clienteId"
        value={clienteId}
        options={opcoesCliente}
        required
        error={erros.clienteId}
        onChange={setClienteId}
      />
      {clienteSelecionado && (
        <p className="small text-secondary mt-n2 mb-3">
          Validade da CNH: {clienteSelecionado.validadeCnh.split("-").reverse().join("/")}
        </p>
      )}
      <Select
        label="Veículo disponível"
        name="veiculoId"
        value={veiculoId}
        options={opcoesVeiculo}
        required
        error={erros.veiculoId}
        onChange={(id) => {
          setVeiculoId(id);
          const veiculo = veiculos.find((item) => item.id === id);
          setKmRetirada(veiculo ? String(veiculo.kmRodado) : "");
        }}
      />

      <div className="row">
        <div className="col-12 col-md-6">
          <Input
            label="Data da retirada"
            name="dataRetirada"
            type="date"
            value={dataRetirada}
            required
            error={erros.dataRetirada}
            onChange={setDataRetirada}
          />
        </div>
        <div className="col-12 col-md-6">
          <Input
            label="Devolução prevista"
            name="dataDevolucaoPrevista"
            type="date"
            value={dataDevolucaoPrevista}
            required
            error={erros.dataDevolucaoPrevista}
            onChange={setDataDevolucaoPrevista}
          />
        </div>
      </div>

      <Input
        label="Quilometragem na retirada"
        name="kmRetirada"
        type="number"
        value={kmRetirada}
        min={0}
        step={1}
        required
        error={erros.kmRetirada}
        onChange={setKmRetirada}
      />
      <Select
        label="Combustível na retirada"
        name="nivelCombustivel"
        value={nivelCombustivel}
        options={opcoesCombustivel}
        onChange={(valor) => setNivelCombustivel(valor as NivelCombustivel)}
      />
      <TextArea
        label="Observações da vistoria"
        name="observacoesVistoria"
        value={observacoesVistoria}
        rows={2}
        placeholder="Descreva o estado do veículo na entrega"
        onChange={setObservacoesVistoria}
      />

      <div className="rounded bg-light p-3 mb-3">
        <div className="d-flex justify-content-between">
          <span>Diárias</span>
          <strong>{diarias || "—"}</strong>
        </div>
        <div className="d-flex justify-content-between">
          <span>Valor da diária</span>
          <strong>{formatadorMoeda.format(valorDiaria)}</strong>
        </div>
        <hr className="my-2" />
        <div className="d-flex justify-content-between">
          <span>Valor previsto</span>
          <strong>{formatadorMoeda.format(valorTotal)}</strong>
        </div>
      </div>

      <div className="d-flex justify-content-end gap-2">
        <Button label="Cancelar" variant="secondary" onClick={onCancel} />
        <Button
          label={salvando ? "Salvando..." : "Iniciar locação"}
          type="submit"
          disabled={salvando || clientes.length === 0 || veiculos.length === 0}
        />
      </div>
    </form>
  );
}
