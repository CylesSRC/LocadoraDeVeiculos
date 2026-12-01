import { useState, type FormEvent } from "react";
import { AlertMessage } from "../../components/AlertMessage";
import { Button } from "../../components/Button";
import { Input } from "../../components/Input";
import { Select } from "../../components/Select";
import type { Cliente } from "../../models/Cliente";
import type { Locacao } from "../../models/Locacao";
import type { Pagamento, FormaPagamento, StatusPagamento } from "../../models/Pagamento";
import type { Veiculo } from "../../models/Veiculo";
import { calcularSaldoDisponivel, locacaoPodeReceberPagamento, ultrapassaSaldoPagamento } from "../../utils/pagamento";

export type DadosPagamento = Omit<Pagamento, "id">;

interface PagamentoFormProps {
  pagamento?: Pagamento;
  pagamentos: Pagamento[];
  locacoes: Locacao[];
  clientes: Cliente[];
  veiculos: Veiculo[];
  locacaoIdFixo?: string;
  numeroContratoFixo?: string;
  onSubmit: (dados: DadosPagamento) => Promise<void>;
  onCancel: () => void;
}

function dataLocalHoje() {
  const hoje = new Date();
  return `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, "0")}-${String(hoje.getDate()).padStart(2, "0")}`;
}

const opcoesFormaPagamento: { value: string; label: string }[] = [
  { value: "DINHEIRO", label: "Dinheiro" },
  { value: "PIX", label: "Pix" },
  { value: "CARTAO_CREDITO", label: "Cartão de crédito" },
  { value: "CARTAO_DEBITO", label: "Cartão de débito" },
  { value: "TRANSFERENCIA", label: "Transferência" },
];

const opcoesStatus: { value: string; label: string }[] = [
  { value: "PENDENTE", label: "Pendente" },
  { value: "PAGO", label: "Pago" },
  { value: "ESTORNADO", label: "Estornado" },
];

const formatadorMoeda = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

export function PagamentoForm({
  pagamento,
  pagamentos,
  locacoes,
  clientes,
  veiculos,
  locacaoIdFixo = "",
  numeroContratoFixo,
  onSubmit,
  onCancel,
}: PagamentoFormProps) {
  const locacaoInicialId = pagamento?.locacaoId ?? locacaoIdFixo;
  const locacaoInicial = locacoes.find((locacao) => locacao.id === locacaoInicialId);
  const pagamentosIniciais = pagamentos.filter((item) => item.locacaoId === locacaoInicialId);
  const valorInicial = locacaoInicial
    ? calcularSaldoDisponivel(locacaoInicial.valorTotal, pagamentosIniciais, pagamento?.id).toFixed(2)
    : "";
  const [locacaoId, setLocacaoId] = useState(locacaoInicialId);
  const [data, setData] = useState(pagamento?.data.split("T")[0] ?? dataLocalHoje());
  const [valor, setValor] = useState(pagamento?.valor.toString() ?? valorInicial);
  const [forma, setForma] = useState<FormaPagamento>(pagamento?.forma ?? "PIX");
  const [status, setStatus] = useState<StatusPagamento>(pagamento?.status ?? "PENDENTE");
  const [erros, setErros] = useState<Record<string, string>>({});
  const [erroEnvio, setErroEnvio] = useState("");
  const [salvando, setSalvando] = useState(false);

  const locacoesComSaldo = locacoes.filter((locacao) =>
    locacaoPodeReceberPagamento(
      locacao.status,
      locacao.valorTotal,
      pagamentos.filter((item) => item.locacaoId === locacao.id),
    ),
  );
  const locacoesPermitidas = pagamento
    ? locacoes.filter((locacao) =>
      locacao.id === pagamento.locacaoId || locacoesComSaldo.some((item) => item.id === locacao.id),
    )
    : locacoesComSaldo;
  const locacaoSelecionada = locacoes.find((locacao) => locacao.id === locacaoId);
  const clienteSelecionado = clientes.find((cliente) => cliente.id === locacaoSelecionada?.clienteId);
  const veiculoSelecionado = veiculos.find((veiculo) => veiculo.id === locacaoSelecionada?.veiculoId);
  const saldoDisponivel = locacaoSelecionada
    ? calcularSaldoDisponivel(
      locacaoSelecionada.valorTotal,
      pagamentos.filter((item) => item.locacaoId === locacaoId),
      pagamento?.id,
    )
    : 0;

  const opcoesLocacao = locacoesPermitidas.map((locacao) => {
    const cliente = clientes.find((item) => item.id === locacao.clienteId)?.nome ?? "Cliente";
    const veiculo = veiculos.find((item) => item.id === locacao.veiculoId)?.placa ?? "Veículo";
    return {
      value: locacao.id ?? "",
      label: `#${locacao.id} · ${cliente} · ${veiculo} · total ${formatadorMoeda.format(locacao.valorTotal)}`,
    };
  });

  async function enviarFormulario(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const valorNumerico = Number(valor);
    const novosErros: Record<string, string> = {};

    if (!locacaoSelecionada) novosErros.locacaoId = "Selecione uma locação.";
    if (!data) novosErros.data = "Informe a data do pagamento.";
    if (!Number.isFinite(valorNumerico) || valorNumerico <= 0) {
      novosErros.valor = "Informe um valor maior que zero.";
    }
    if (status === "PAGO" && data > dataLocalHoje()) {
      novosErros.data = "Um pagamento não pode estar pago antes da data informada.";
    }
    if (status !== "ESTORNADO" && ultrapassaSaldoPagamento(valorNumerico, saldoDisponivel)) {
      novosErros.valor = `O valor ultrapassa o saldo da locação (${formatadorMoeda.format(saldoDisponivel)}).`;
    }
    if (locacaoSelecionada?.status === "CANCELADA" && status !== "ESTORNADO") {
      novosErros.status = "Uma locação cancelada só pode ter um pagamento estornado.";
    }

    setErros(novosErros);
    if (Object.keys(novosErros).length > 0 || !locacaoSelecionada) return;

    setSalvando(true);
    setErroEnvio("");
    try {
      await onSubmit({ locacaoId, data, valor: valorNumerico, forma, status });
      onCancel();
    } catch (erro) {
      setErroEnvio(erro instanceof Error ? erro.message : "Não foi possível salvar o pagamento.");
    } finally {
      setSalvando(false);
    }
  }

  return (
    <form onSubmit={enviarFormulario}>
      {erroEnvio && <AlertMessage type="danger" message={erroEnvio} />}
      {locacoesPermitidas.length === 0 && (
        <AlertMessage type="info" message="Não há locações com saldo disponível para receber um pagamento." />
      )}

      {!locacaoIdFixo && (
        <Select
          label="Locação"
          name="locacaoPagamentoId"
          value={locacaoId}
          options={opcoesLocacao}
          required
          error={erros.locacaoId}
          onChange={(id) => {
            setLocacaoId(id);
            if (!pagamento) {
              const locacao = locacoes.find((item) => item.id === id);
              const pagamentosDaLocacao = pagamentos.filter((item) => item.locacaoId === id);
              const saldo = locacao ? calcularSaldoDisponivel(locacao.valorTotal, pagamentosDaLocacao) : 0;
              setValor(locacao ? saldo.toFixed(2) : "");
            }
          }}
        />
      )}

      {locacaoSelecionada && (
        <div className="rounded bg-light p-3 mb-3">
          {locacaoIdFixo && <p className="mb-1"><strong>Contrato:</strong> {numeroContratoFixo ?? `Locação #${locacaoId}`}</p>}
          <p className="mb-1"><strong>Cliente:</strong> {clienteSelecionado?.nome ?? "Não encontrado"}</p>
          <p className="mb-1"><strong>Veículo:</strong> {veiculoSelecionado?.placa ?? "Não encontrado"}</p>
          <p className="mb-0"><strong>Saldo disponível:</strong> {formatadorMoeda.format(saldoDisponivel)}</p>
        </div>
      )}

      <div className="row">
        <div className="col-12 col-md-6">
          <Input
            label="Data do pagamento"
            name="dataPagamento"
            type="date"
            value={data}
            required
            error={erros.data}
            onChange={setData}
          />
        </div>
        <div className="col-12 col-md-6">
          <Input
            label="Valor"
            name="valorPagamento"
            type="number"
            value={valor}
            min={0.01}
            step={0.01}
            required
            error={erros.valor}
            onChange={setValor}
          />
        </div>
      </div>
      <Select
        label="Forma de pagamento"
        name="formaPagamento"
        value={forma}
        options={opcoesFormaPagamento}
        required
        onChange={(opcao) => setForma(opcao as FormaPagamento)}
      />
      <Select
        label="Situação"
        name="statusPagamento"
        value={status}
        options={opcoesStatus}
        required
        error={erros.status}
        onChange={(opcao) => setStatus(opcao as StatusPagamento)}
      />

      <div className="d-flex justify-content-end gap-2">
        <Button label="Cancelar" variant="secondary" onClick={onCancel} />
        <Button
          label={salvando ? "Salvando..." : "Salvar pagamento"}
          type="submit"
          disabled={salvando || locacoesPermitidas.length === 0}
        />
      </div>
    </form>
  );
}
