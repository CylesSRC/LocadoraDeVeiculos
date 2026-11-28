import { useEffect, useState } from "react";
import { AlertMessage } from "../../components/AlertMessage";
import { Button } from "../../components/Button";
import { Modal } from "../../components/Modal";
import { Select } from "../../components/Select";
import { Table, type TableColumn } from "../../components/Table";
import type { Cliente } from "../../models/Cliente";
import type { Locacao } from "../../models/Locacao";
import type { Pagamento, FormaPagamento, StatusPagamento } from "../../models/Pagamento";
import type { Veiculo } from "../../models/Veiculo";
import { clienteService } from "../../service/clienteService";
import { locacaoService } from "../../service/locacaoService";
import { pagamentoService } from "../../service/pagamentoService";
import { veiculoService } from "../../service/veiculoService";
import { calcularSaldoDisponivel, locacaoPodeReceberPagamento, ultrapassaSaldoPagamento } from "../../utils/pagamento";
import { PagamentoForm, type DadosPagamento } from "./PagamentoForm";

type Aviso = { tipo: "success" | "danger" | "warning" | "info"; texto: string };

const formatadorMoeda = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

const formaFormatada: Record<FormaPagamento, string> = {
  DINHEIRO: "Dinheiro",
  PIX: "Pix",
  CARTAO_CREDITO: "Cartão de crédito",
  CARTAO_DEBITO: "Cartão de débito",
  TRANSFERENCIA: "Transferência",
};

const statusFormatado: Record<StatusPagamento, { texto: string; classe: string }> = {
  PENDENTE: { texto: "Pendente", classe: "text-bg-warning" },
  PAGO: { texto: "Pago", classe: "text-bg-success" },
  ESTORNADO: { texto: "Estornado", classe: "text-bg-secondary" },
};

function formatarData(data: string) {
  const [ano, mes, dia] = data.split("T")[0].split("-");
  return ano && mes && dia ? `${dia}/${mes}/${ano}` : data;
}

export function PagamentoList() {
  const [pagamentos, setPagamentos] = useState<Pagamento[]>([]);
  const [locacoes, setLocacoes] = useState<Locacao[]>([]);
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [veiculos, setVeiculos] = useState<Veiculo[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [modalAberto, setModalAberto] = useState(false);
  const [pagamentoEmEdicao, setPagamentoEmEdicao] = useState<Pagamento | undefined>();
  const [filtroStatus, setFiltroStatus] = useState("");
  const [aviso, setAviso] = useState<Aviso | undefined>();

  const pagamentosFiltrados = filtroStatus
    ? pagamentos.filter((pagamento) => pagamento.status === filtroStatus)
    : pagamentos;
  const totalPago = pagamentos
    .filter((pagamento) => pagamento.status === "PAGO")
    .reduce((total, pagamento) => total + pagamento.valor, 0);
  const totalPendente = pagamentos
    .filter((pagamento) => pagamento.status === "PENDENTE")
    .reduce((total, pagamento) => total + pagamento.valor, 0);
  const locacoesComSaldo = locacoes.filter((locacao) =>
    locacaoPodeReceberPagamento(
      locacao.status,
      locacao.valorTotal,
      pagamentos.filter((pagamento) => pagamento.locacaoId === locacao.id),
    ),
  );

  const colunas: TableColumn<Pagamento>[] = [
    { key: "data", title: "Data", render: (pagamento) => formatarData(pagamento.data) },
    {
      key: "locacaoId",
      title: "Locação, cliente e veículo",
      render: (pagamento) => {
        const locacao = locacoes.find((item) => item.id === pagamento.locacaoId);
        const cliente = clientes.find((item) => item.id === locacao?.clienteId);
        const veiculo = veiculos.find((item) => item.id === locacao?.veiculoId);
        return `#${pagamento.locacaoId} · ${cliente?.nome ?? "Cliente não encontrado"} · ${veiculo?.placa ?? "Veículo não encontrado"}`;
      },
    },
    { key: "valor", title: "Valor", render: (pagamento) => formatadorMoeda.format(pagamento.valor) },
    { key: "forma", title: "Forma", render: (pagamento) => formaFormatada[pagamento.forma] },
    {
      key: "status",
      title: "Situação",
      render: (pagamento) => {
        const item = statusFormatado[pagamento.status];
        return <span className={`badge ${item.classe}`}>{item.texto}</span>;
      },
    },
  ];

  async function carregarDados() {
    setCarregando(true);
    try {
      const [listaPagamentos, listaLocacoes, listaClientes, listaVeiculos] = await Promise.all([
        pagamentoService.listar(),
        locacaoService.listar(),
        clienteService.listar(),
        veiculoService.listar(),
      ]);
      setPagamentos(listaPagamentos);
      setLocacoes(listaLocacoes);
      setClientes(listaClientes);
      setVeiculos(listaVeiculos);
    } catch {
      setAviso({
        tipo: "danger",
        texto: "Não foi possível carregar os pagamentos. Confira se o JSON Server está iniciado.",
      });
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    void carregarDados();
  }, []);

  function abrirNovoPagamento() {
    setPagamentoEmEdicao(undefined);
    setModalAberto(true);
  }

  function abrirEdicao(pagamento: Pagamento) {
    setPagamentoEmEdicao(pagamento);
    setModalAberto(true);
  }

  async function salvarPagamento(dados: DadosPagamento) {
    try {
      const [locacaoAtual, todosPagamentos] = await Promise.all([
        locacaoService.buscarPorId(dados.locacaoId),
        pagamentoService.listar(),
      ]);
      if (locacaoAtual.status === "CANCELADA" && dados.status !== "ESTORNADO") {
        throw new Error("Uma locação cancelada só pode ter pagamentos estornados.");
      }

      const pagamentosDaLocacao = todosPagamentos.filter((pagamento) => pagamento.locacaoId === dados.locacaoId);
      const saldo = calcularSaldoDisponivel(
        locacaoAtual.valorTotal,
        pagamentosDaLocacao,
        pagamentoEmEdicao?.id,
      );
      if (dados.status !== "ESTORNADO" && ultrapassaSaldoPagamento(dados.valor, saldo)) {
        throw new Error(`O valor ultrapassa o saldo disponível de ${formatadorMoeda.format(saldo)}.`);
      }

      if (pagamentoEmEdicao?.id) {
        await pagamentoService.atualizar(pagamentoEmEdicao.id, dados);
        setAviso({ tipo: "success", texto: "Pagamento atualizado." });
      } else {
        await pagamentoService.criar(dados);
        setAviso({ tipo: "success", texto: "Pagamento registrado." });
      }

      setModalAberto(false);
      await carregarDados();
    } catch (erro) {
      const texto = erro instanceof Error ? erro.message : "Não foi possível salvar o pagamento.";
      setAviso({ tipo: "danger", texto });
      throw new Error(texto);
    }
  }

  return (
    <div className="container py-5">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
        <div>
          <p className="text-primary text-uppercase small fw-semibold mb-1">Financeiro</p>
          <h1 className="h2 mb-0">Pagamentos</h1>
        </div>
      <Button label="Registrar pagamento" onClick={abrirNovoPagamento} disabled={locacoesComSaldo.length === 0} />
      </div>

      {aviso && <AlertMessage type={aviso.tipo} message={aviso.texto} onClose={() => setAviso(undefined)} />}

      {!carregando && locacoes.length === 0 && (
        <AlertMessage type="info" message="Registre uma locação antes de lançar um pagamento." />
      )}
      {!carregando && locacoes.length > 0 && locacoesComSaldo.length === 0 && (
        <AlertMessage type="info" message="Todas as locações estão canceladas ou sem saldo disponível para pagamento." />
      )}

      <div className="row g-3 mb-4">
        <div className="col-12 col-md-6">
          <div className="card shadow-sm h-100"><div className="card-body">
            <p className="text-secondary mb-1">Total pago</p>
            <p className="h4 mb-0">{formatadorMoeda.format(totalPago)}</p>
          </div></div>
        </div>
        <div className="col-12 col-md-6">
          <div className="card shadow-sm h-100"><div className="card-body">
            <p className="text-secondary mb-1">Total pendente</p>
            <p className="h4 mb-0">{formatadorMoeda.format(totalPendente)}</p>
          </div></div>
        </div>
      </div>

      <div className="d-flex justify-content-end mb-3">
        <div className="col-12 col-md-4">
          <Select
            label="Filtrar situação"
            name="filtroStatusPagamento"
            value={filtroStatus}
            options={[
              { value: "PENDENTE", label: "Pendentes" },
              { value: "PAGO", label: "Pagos" },
              { value: "ESTORNADO", label: "Estornados" },
            ]}
            placeholder="Todas"
            onChange={setFiltroStatus}
          />
        </div>
      </div>

      <section className="card shadow-sm">
        <div className="card-body p-0">
          {carregando ? (
            <p className="text-secondary text-center py-5 mb-0">Carregando pagamentos...</p>
          ) : (
            <Table
              columns={colunas}
              data={pagamentosFiltrados}
              getRowKey={(pagamento) => pagamento.id ?? `${pagamento.locacaoId}-${pagamento.data}`}
              onEdit={abrirEdicao}
            />
          )}
        </div>
      </section>

      <Modal
        show={modalAberto}
        title={pagamentoEmEdicao ? "Editar pagamento" : "Registrar pagamento"}
        onClose={() => setModalAberto(false)}
      >
        <PagamentoForm
          pagamento={pagamentoEmEdicao}
          pagamentos={pagamentos}
          locacoes={locacoes}
          clientes={clientes}
          veiculos={veiculos}
          onSubmit={salvarPagamento}
          onCancel={() => setModalAberto(false)}
        />
      </Modal>
    </div>
  );
}
