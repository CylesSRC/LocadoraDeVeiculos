import { useState, type FormEvent } from "react";
import { AlertMessage } from "../../components/AlertMessage";
import { Button } from "../../components/Button";
import { Input } from "../../components/Input";
import { Select } from "../../components/Select";
import { TextArea } from "../../components/TextArea";
import type { Categoria } from "../../models/Categoria";
import type { Cliente } from "../../models/Cliente";
import type { Locacao } from "../../models/Locacao";
import type { Modelo } from "../../models/Modelo";
import type { NivelCombustivel } from "../../models/Vistoria";
import type { Veiculo } from "../../models/Veiculo";
import { calcularDiariasNaDevolucao, calcularValorFinalLocacao } from "../../utils/locacao";
import { quilometragemDevolucaoValida } from "../../utils/regrasLocacao";

export interface DadosDevolucao {
  locacaoId: string;
  dataDevolucaoReal: string;
  kmDevolucao: number;
  valorTotal: number;
  nivelCombustivel: NivelCombustivel;
  observacoes: string;
}

interface DevolucaoFormProps {
  locacoes: Locacao[];
  clientes: Cliente[];
  veiculos: Veiculo[];
  modelos: Modelo[];
  categorias: Categoria[];
  onSubmit: (dados: DadosDevolucao) => Promise<void>;
  onCancel: () => void;
}

function dataLocalHoje() {
  const hoje = new Date();
  return `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, "0")}-${String(hoje.getDate()).padStart(2, "0")}`;
}

function formatarData(data: string) {
  const [ano, mes, dia] = data.split("-");
  return ano && mes && dia ? `${dia}/${mes}/${ano}` : data;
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

export function DevolucaoForm({
  locacoes,
  clientes,
  veiculos,
  modelos,
  categorias,
  onSubmit,
  onCancel,
}: DevolucaoFormProps) {
  const [locacaoId, setLocacaoId] = useState("");
  const [dataDevolucaoReal, setDataDevolucaoReal] = useState(dataLocalHoje);
  const [kmDevolucao, setKmDevolucao] = useState("");
  const [nivelCombustivel, setNivelCombustivel] = useState<NivelCombustivel>("CHEIO");
  const [observacoes, setObservacoes] = useState("");
  const [erros, setErros] = useState<Record<string, string>>({});
  const [erroEnvio, setErroEnvio] = useState("");
  const [salvando, setSalvando] = useState(false);

  const locacaoSelecionada = locacoes.find((locacao) => String(locacao.id ?? "") === locacaoId);
  const cliente = clientes.find((item) => item.id === locacaoSelecionada?.clienteId);
  const veiculo = veiculos.find((item) => item.id === locacaoSelecionada?.veiculoId);
  const modelo = modelos.find((item) => item.id === veiculo?.modeloId);
  const categoria = categorias.find((item) => item.id === modelo?.categoriaId);
  const valorDiaria = categoria?.valorLocacao ?? 0;
  const diariasRealizadas = locacaoSelecionada
    ? calcularDiariasNaDevolucao(locacaoSelecionada.dataRetirada, dataDevolucaoReal)
    : 0;
  const valorFinal = locacaoSelecionada
    ? calcularValorFinalLocacao(locacaoSelecionada.dataRetirada, dataDevolucaoReal, valorDiaria)
    : 0;

  const opcoesLocacao = locacoes.map((locacao) => {
    const nomeCliente = clientes.find((item) => item.id === locacao.clienteId)?.nome ?? "Cliente";
    const carro = veiculos.find((item) => item.id === locacao.veiculoId);
    return {
      value: String(locacao.id ?? ""),
      label: `#${locacao.id} · ${nomeCliente} · ${carro?.placa ?? "Veículo"} · prevista ${formatarData(locacao.dataDevolucaoPrevista)}`,
    };
  });

  function limparErro(campo: string) {
    setErros((atuais) => {
      if (!atuais[campo]) return atuais;
      const novosErros = { ...atuais };
      delete novosErros[campo];
      return novosErros;
    });
    setErroEnvio("");
  }

  async function enviarFormulario(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const quilometragem = Number(kmDevolucao);
    const novosErros: Record<string, string> = {};
    const hoje = dataLocalHoje();

    if (!locacaoSelecionada) novosErros.locacaoId = "Selecione uma locação em aberto.";
    if (!dataDevolucaoReal) novosErros.dataDevolucaoReal = "Informe a data da devolução.";
    if (locacaoSelecionada && dataDevolucaoReal < locacaoSelecionada.dataRetirada) {
      novosErros.dataDevolucaoReal = "A devolução não pode ser anterior à retirada.";
    }
    if (dataDevolucaoReal > hoje) {
      novosErros.dataDevolucaoReal = "Informe uma data de devolução igual ou anterior a hoje.";
    }
    if (!Number.isInteger(quilometragem) || quilometragem < 0) {
      novosErros.kmDevolucao = "Informe uma quilometragem válida.";
    } else if (locacaoSelecionada && !quilometragemDevolucaoValida(locacaoSelecionada.kmRetirada, quilometragem)) {
      novosErros.kmDevolucao = `A quilometragem deve ser igual ou maior que ${locacaoSelecionada.kmRetirada} km.`;
    }
    if (locacaoSelecionada && !categoria) {
      novosErros.locacaoId = "Não foi possível encontrar a categoria e o valor da diária deste veículo.";
    }

    setErros(novosErros);
    if (Object.keys(novosErros).length > 0 || !locacaoSelecionada || !locacaoSelecionada.id) return;

    setSalvando(true);
    setErroEnvio("");
    try {
      await onSubmit({
        locacaoId: locacaoSelecionada.id,
        dataDevolucaoReal,
        kmDevolucao: quilometragem,
        valorTotal: valorFinal,
        nivelCombustivel,
        observacoes: observacoes.trim(),
      });
      onCancel();
    } catch (erro) {
      setErroEnvio(erro instanceof Error ? erro.message : "Não foi possível registrar a devolução.");
    } finally {
      setSalvando(false);
    }
  }

  return (
    <form onSubmit={enviarFormulario}>
      {erroEnvio && <AlertMessage type="danger" message={erroEnvio} />}
      {locacoes.length === 0 && (
        <AlertMessage type="info" message="Não há locações em aberto iniciadas que possam ser devolvidas." />
      )}

      <Select
        label="Locação em aberto"
        name="locacaoDevolucaoId"
        value={locacaoId}
        options={opcoesLocacao}
        required
        error={erros.locacaoId}
        onChange={(id) => {
          setLocacaoId(id);
          const locacao = locacoes.find((item) => String(item.id ?? "") === id);
          setKmDevolucao(locacao ? String(locacao.kmRetirada) : "");
          limparErro("locacaoId");
          limparErro("kmDevolucao");
        }}
      />

      {locacaoSelecionada && (
        <div className="rounded bg-light p-3 mb-3">
          <p className="mb-1"><strong>Cliente:</strong> {cliente?.nome ?? "Não encontrado"}</p>
          <p className="mb-1"><strong>Veículo:</strong> {veiculo ? `${veiculo.placa}${modelo ? ` · ${modelo.nome}` : ""}` : "Não encontrado"}</p>
          <p className="mb-0"><strong>Retirada:</strong> {formatarData(locacaoSelecionada.dataRetirada)} às {locacaoSelecionada.kmRetirada.toLocaleString("pt-BR")} km</p>
        </div>
      )}

      <div className="row">
        <div className="col-12 col-md-6">
          <Input
            label="Data real da devolução"
            name="dataDevolucaoReal"
            type="date"
            value={dataDevolucaoReal}
            required
            error={erros.dataDevolucaoReal}
            onChange={(data) => {
              setDataDevolucaoReal(data);
              limparErro("dataDevolucaoReal");
            }}
          />
          <p className="small text-secondary mt-n2 mb-3">
            Informe o dia em que o veículo foi devolvido. Não é possível registrar uma data futura.
          </p>
        </div>
        <div className="col-12 col-md-6">
          <Input
            label="Quilometragem na devolução"
            name="kmDevolucao"
            type="number"
            value={kmDevolucao}
            min={0}
            step={1}
            required
            error={erros.kmDevolucao}
            onChange={(km) => {
              setKmDevolucao(km);
              limparErro("kmDevolucao");
            }}
          />
        </div>
      </div>

      <Select
        label="Combustível na devolução"
        name="nivelCombustivelDevolucao"
        value={nivelCombustivel}
        options={opcoesCombustivel}
        onChange={(valor) => setNivelCombustivel(valor as NivelCombustivel)}
      />
      <TextArea
        label="Observações da vistoria"
        name="observacoesDevolucao"
        value={observacoes}
        rows={2}
        placeholder="Registre o estado do veículo na devolução"
        onChange={setObservacoes}
      />

      <div className="rounded bg-light p-3 mb-3">
        <div className="d-flex justify-content-between">
          <span>Diárias realizadas</span>
          <strong>{diariasRealizadas || "—"}</strong>
        </div>
        <div className="d-flex justify-content-between">
          <span>Valor da diária</span>
          <strong>{formatadorMoeda.format(valorDiaria)}</strong>
        </div>
        <hr className="my-2" />
        <div className="d-flex justify-content-between">
          <span>Valor final da locação</span>
          <strong>{formatadorMoeda.format(valorFinal)}</strong>
        </div>
      </div>

      <div className="d-flex justify-content-end gap-2">
        <Button label="Cancelar" variant="secondary" onClick={onCancel} />
        <Button
          label={salvando ? "Salvando..." : "Confirmar devolução"}
          type="submit"
          disabled={salvando || locacoes.length === 0}
        />
      </div>
    </form>
  );
}
