import { useEffect, useState } from "react";
import { AlertMessage } from "../../components/AlertMessage";
import { Button } from "../../components/Button";
import { Card } from "../../components/Card";
import { Input } from "../../components/Input";
import { Modal } from "../../components/Modal";
import { Select } from "../../components/Select";
import { Table, type TableColumn } from "../../components/Table";
import type { Cliente } from "../../models/Cliente";
import type { Contrato } from "../../models/Contrato";
import type { Locacao } from "../../models/Locacao";
import type { Pagamento, FormaPagamento, StatusPagamento } from "../../models/Pagamento";
import type { Veiculo } from "../../models/Veiculo";
import { clienteService } from "../../service/clienteService";
import { contratoService } from "../../service/contratoService";
import { locacaoService } from "../../service/locacaoService";
import { pagamentoService } from "../../service/pagamentoService";
import { veiculoService } from "../../service/veiculoService";
import { calcularSaldoDisponivel, ultrapassaSaldoPagamento } from "../../utils/pagamento";
import { PagamentoForm, type DadosPagamento } from "./PagamentoForm";

type Aviso = { tipo: "success" | "danger" | "warning" | "info"; texto: string };
type SituacaoFinanceira = "CANCELADA" | "QUITADA" | "PENDENTE" | "EM_ABERTO";

interface GrupoContrato {
  locacao: Locacao;
  contrato?: Contrato;
  cliente?: Cliente;
  veiculo?: Veiculo;
  pagamentos: Pagamento[];
  totalPago: number;
  totalPendente: number;
  saldoDisponivel: number;
  situacaoFinanceira: SituacaoFinanceira;
}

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

const statusPagamentoFormatado: Record<StatusPagamento, { texto: string; classe: string }> = {
  PENDENTE: { texto: "Pendente", classe: "text-bg-warning" },
  PAGO: { texto: "Pago", classe: "text-bg-success" },
  ESTORNADO: { texto: "Estornado", classe: "text-bg-secondary" },
};

const situacaoFinanceiraFormatada: Record<SituacaoFinanceira, { texto: string; classe: string }> = {
  CANCELADA: { texto: "Cancelada", classe: "text-bg-secondary" },
  QUITADA: { texto: "Quitada", classe: "text-bg-success" },
  PENDENTE: { texto: "Aguardando pagamento", classe: "text-bg-warning" },
  EM_ABERTO: { texto: "Em aberto", classe: "text-bg-primary" },
};

function formatarData(data: string) {
  const [ano, mes, dia] = data.split("T")[0].split("-");
  return ano && mes && dia ? `${dia}/${mes}/${ano}` : data;
}

function normalizarBusca(valor: string) {
  return valor.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("pt-BR");
}

export function PagamentoList() {
  const [pagamentos, setPagamentos] = useState<Pagamento[]>([]);
  const [locacoes, setLocacoes] = useState<Locacao[]>([]);
  const [contratos, setContratos] = useState<Contrato[]>([]);
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [veiculos, setVeiculos] = useState<Veiculo[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [modalAberto, setModalAberto] = useState(false);
  const [pagamentoEmEdicao, setPagamentoEmEdicao] = useState<Pagamento | undefined>();
  const [locacaoFixaId, setLocacaoFixaId] = useState("");
  const [numeroContratoFixo, setNumeroContratoFixo] = useState("");
  const [busca, setBusca] = useState("");
  const [filtroFinanceiro, setFiltroFinanceiro] = useState("");
  const [locacaoExpandidaId, setLocacaoExpandidaId] = useState("");
  const [aviso, setAviso] = useState<Aviso | undefined>();

  const gruposContrato: GrupoContrato[] = locacoes.map((locacao) => {
    const pagamentosDaLocacao = pagamentos.filter((pagamento) => pagamento.locacaoId === locacao.id);
    const totalPagoDaLocacao = pagamentosDaLocacao
      .filter((pagamento) => pagamento.status === "PAGO")
      .reduce((total, pagamento) => total + pagamento.valor, 0);
    const totalPendenteDaLocacao = pagamentosDaLocacao
      .filter((pagamento) => pagamento.status === "PENDENTE")
      .reduce((total, pagamento) => total + pagamento.valor, 0);
    const saldoDisponivel = locacao.status === "CANCELADA"
      ? 0
      : calcularSaldoDisponivel(locacao.valorTotal, pagamentosDaLocacao);
    const situacaoFinanceira: SituacaoFinanceira = locacao.status === "CANCELADA"
      ? "CANCELADA"
      : totalPagoDaLocacao >= locacao.valorTotal && locacao.valorTotal > 0
        ? "QUITADA"
        : totalPendenteDaLocacao > 0
          ? "PENDENTE"
          : "EM_ABERTO";

    return {
      locacao,
      contrato: contratos.find((contrato) => contrato.locacaoId === locacao.id),
      cliente: clientes.find((cliente) => cliente.id === locacao.clienteId),
      veiculo: veiculos.find((veiculo) => veiculo.id === locacao.veiculoId),
      pagamentos: pagamentosDaLocacao.sort((a, b) => b.data.localeCompare(a.data)),
      totalPago: totalPagoDaLocacao,
      totalPendente: totalPendenteDaLocacao,
      saldoDisponivel,
      situacaoFinanceira,
    };
  });

  const totalPago = pagamentos
    .filter((pagamento) => pagamento.status === "PAGO")
    .reduce((total, pagamento) => total + pagamento.valor, 0);
  const totalPendente = pagamentos
    .filter((pagamento) => pagamento.status === "PENDENTE")
    .reduce((total, pagamento) => total + pagamento.valor, 0);
  const saldoDisponivelTotal = gruposContrato.reduce((total, grupo) => total + grupo.saldoDisponivel, 0);
  const termoBusca = normalizarBusca(busca.trim());

  const gruposFiltrados = gruposContrato.filter((grupo) => {
    const dadosBusca = [
      grupo.contrato?.numero,
      grupo.locacao.id ? `#${grupo.locacao.id}` : "",
      grupo.locacao.id,
      grupo.cliente?.nome,
      grupo.cliente?.cpf,
      grupo.veiculo?.placa,
    ].filter((valor): valor is string => Boolean(valor));
    const correspondeBusca = !termoBusca || dadosBusca.some(
      (valor) => normalizarBusca(valor).includes(termoBusca),
    );
    const correspondeFiltro = !filtroFinanceiro || (
      filtroFinanceiro === "COM_SALDO"
        ? grupo.saldoDisponivel > 0
        : filtroFinanceiro === "PENDENTE"
          ? grupo.totalPendente > 0
          : grupo.situacaoFinanceira === filtroFinanceiro
    );

    return correspondeBusca && correspondeFiltro;
  });

  const grupoSelecionado = gruposContrato.find((grupo) => grupo.locacao.id === locacaoExpandidaId);

  const colunasContrato: TableColumn<GrupoContrato>[] = [
    {
      key: "contrato",
      title: "Contrato / locação",
      render: (grupo) => (
        <div>
          <strong>{grupo.contrato?.numero ?? "Contrato não encontrado"}</strong>
          <div className="small text-secondary">Locação #{grupo.locacao.id}</div>
        </div>
      ),
    },
    {
      key: "cliente",
      title: "Cliente",
      render: (grupo) => grupo.cliente?.nome ?? "Cliente não encontrado",
    },
    {
      key: "veiculo",
      title: "Veículo",
      render: (grupo) => grupo.veiculo?.placa ?? "Veículo não encontrado",
    },
    { key: "locacao", title: "Valor", render: (grupo) => formatadorMoeda.format(grupo.locacao.valorTotal) },
    { key: "totalPago", title: "Pago", render: (grupo) => formatadorMoeda.format(grupo.totalPago) },
    { key: "totalPendente", title: "Pendente", render: (grupo) => formatadorMoeda.format(grupo.totalPendente) },
    { key: "saldoDisponivel", title: "Disponível", render: (grupo) => formatadorMoeda.format(grupo.saldoDisponivel) },
    {
      key: "situacaoFinanceira",
      title: "Situação",
      render: (grupo) => {
        const situacao = situacaoFinanceiraFormatada[grupo.situacaoFinanceira];
        return <span className={`badge ${situacao.classe}`}>{situacao.texto}</span>;
      },
    },
  ];

  const colunasPagamento: TableColumn<Pagamento>[] = [
    { key: "data", title: "Data", render: (pagamento) => formatarData(pagamento.data) },
    { key: "valor", title: "Valor", render: (pagamento) => formatadorMoeda.format(pagamento.valor) },
    { key: "forma", title: "Forma", render: (pagamento) => formaFormatada[pagamento.forma] },
    {
      key: "status",
      title: "Situação",
      render: (pagamento) => {
        const situacao = statusPagamentoFormatado[pagamento.status];
        return <span className={`badge ${situacao.classe}`}>{situacao.texto}</span>;
      },
    },
  ];

  async function carregarDados() {
    setCarregando(true);
    try {
      const [listaPagamentos, listaLocacoes, listaContratos, listaClientes, listaVeiculos] = await Promise.all([
        pagamentoService.listar(),
        locacaoService.listar(),
        contratoService.listar(),
        clienteService.listar(),
        veiculoService.listar(),
      ]);
      setPagamentos(listaPagamentos);
      setLocacoes(listaLocacoes);
      setContratos(listaContratos);
      setClientes(listaClientes);
      setVeiculos(listaVeiculos);
    } catch {
      setAviso({
        tipo: "danger",
        texto: "Não foi possível carregar os contratos e pagamentos. Confira se o JSON Server está iniciado.",
      });
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    void carregarDados();
  }, []);

  function abrirNovoPagamento(grupo: GrupoContrato) {
    if (!grupo.locacao.id) return;
    setPagamentoEmEdicao(undefined);
    setLocacaoFixaId(grupo.locacao.id);
    setNumeroContratoFixo(grupo.contrato?.numero ?? `Locação #${grupo.locacao.id}`);
    setModalAberto(true);
  }

  function abrirEdicao(pagamento: Pagamento, grupo: GrupoContrato) {
    setPagamentoEmEdicao(pagamento);
    setLocacaoFixaId(pagamento.locacaoId);
    setNumeroContratoFixo(grupo.contrato?.numero ?? `Locação #${grupo.locacao.id}`);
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
      <div className="mb-4">
        <p className="text-primary text-uppercase small fw-semibold mb-1">Financeiro</p>
        <h1 className="h2 mb-1">Pagamentos por contrato</h1>
        <p className="text-secondary mb-0">Consulte o valor, os pagamentos e o saldo de cada locação.</p>
      </div>

      {aviso && <AlertMessage type={aviso.tipo} message={aviso.texto} onClose={() => setAviso(undefined)} />}

      <div className="row g-3 mb-4">
        <div className="col-12 col-md-4">
          <div className="card shadow-sm h-100"><div className="card-body">
            <p className="text-secondary mb-1">Total recebido</p>
            <p className="h4 mb-0">{formatadorMoeda.format(totalPago)}</p>
          </div></div>
        </div>
        <div className="col-12 col-md-4">
          <div className="card shadow-sm h-100"><div className="card-body">
            <p className="text-secondary mb-1">Aguardando pagamento</p>
            <p className="h4 mb-0">{formatadorMoeda.format(totalPendente)}</p>
          </div></div>
        </div>
        <div className="col-12 col-md-4">
          <div className="card shadow-sm h-100"><div className="card-body">
            <p className="text-secondary mb-1">Disponível para lançamento</p>
            <p className="h4 mb-0">{formatadorMoeda.format(saldoDisponivelTotal)}</p>
          </div></div>
        </div>
      </div>

      {!carregando && locacoes.length === 0 && (
        <AlertMessage type="info" message="Registre uma locação antes de acompanhar pagamentos por contrato." />
      )}

      <section className="card shadow-sm mb-4">
        <div className="card-body">
          <div className="row g-3 align-items-end">
            <div className="col-12 col-lg-8">
              <Input
                label="Buscar contrato, cliente ou veículo"
                name="buscaPagamentoContrato"
                value={busca}
                placeholder="Ex.: CTR-12, Ana Silva, CPF ou ABC1D23"
                onChange={setBusca}
              />
            </div>
            <div className="col-12 col-lg-4">
              <Select
                label="Filtrar contratos"
                name="filtroFinanceiro"
                value={filtroFinanceiro}
                options={[
                  { value: "COM_SALDO", label: "Com valor disponível" },
                  { value: "PENDENTE", label: "Aguardando pagamento" },
                  { value: "QUITADA", label: "Quitados" },
                  { value: "CANCELADA", label: "Cancelados" },
                ]}
                placeholder="Todos os contratos"
                onChange={setFiltroFinanceiro}
              />
            </div>
          </div>
        </div>
      </section>

      <Card title="Contratos e saldos">
        {carregando ? (
          <p className="text-secondary mb-0">Carregando contratos...</p>
        ) : gruposFiltrados.length === 0 ? (
          <p className="text-secondary mb-0">
            {gruposContrato.length === 0
              ? "Nenhum contrato encontrado."
              : "Nenhum contrato corresponde à busca ou ao filtro selecionado."}
          </p>
        ) : (
          <Table
            columns={colunasContrato}
            data={gruposFiltrados}
            getRowKey={(grupo) => grupo.locacao.id ?? grupo.contrato?.numero ?? grupo.locacao.dataRetirada}
            renderActions={(grupo) => (
              <div className="d-flex justify-content-end gap-2">
                <Button
                  label="Ver pagamentos"
                  variant="outline-primary"
                  onClick={() => setLocacaoExpandidaId(grupo.locacao.id ?? "")}
                />
                <Button
                  label="Registrar pagamento"
                  disabled={!grupo.locacao.id || grupo.saldoDisponivel <= 0 || grupo.locacao.status === "CANCELADA"}
                  onClick={() => abrirNovoPagamento(grupo)}
                />
              </div>
            )}
          />
        )}
      </Card>

      <Modal
        show={Boolean(grupoSelecionado)}
        title={`Pagamentos · ${grupoSelecionado?.contrato?.numero ?? `Locação #${grupoSelecionado?.locacao.id ?? ""}`}`}
        onClose={() => setLocacaoExpandidaId("")}
      >
        {grupoSelecionado && (
          <>
            <div className="rounded bg-light p-3 mb-3">
              <p className="mb-1"><strong>Cliente:</strong> {grupoSelecionado.cliente?.nome ?? "Não encontrado"}</p>
              <p className="mb-1"><strong>Veículo:</strong> {grupoSelecionado.veiculo?.placa ?? "Não encontrado"}</p>
              <p className="mb-1"><strong>Valor do contrato:</strong> {formatadorMoeda.format(grupoSelecionado.locacao.valorTotal)}</p>
              <p className="mb-1"><strong>Total pago:</strong> {formatadorMoeda.format(grupoSelecionado.totalPago)}</p>
              <p className="mb-1"><strong>Pendente:</strong> {formatadorMoeda.format(grupoSelecionado.totalPendente)}</p>
              <p className="mb-0"><strong>Disponível para lançamento:</strong> {formatadorMoeda.format(grupoSelecionado.saldoDisponivel)}</p>
            </div>

            <div className="d-flex justify-content-end mb-3">
              <Button
                label="Registrar outro pagamento"
                disabled={grupoSelecionado.saldoDisponivel <= 0 || grupoSelecionado.locacao.status === "CANCELADA"}
                onClick={() => {
                  abrirNovoPagamento(grupoSelecionado);
                  setLocacaoExpandidaId("");
                }}
              />
            </div>

            {grupoSelecionado.pagamentos.length === 0 ? (
              <p className="text-secondary mb-0">Ainda não há pagamentos registrados neste contrato.</p>
            ) : (
              <Table
                columns={colunasPagamento}
                data={grupoSelecionado.pagamentos}
                getRowKey={(pagamento) => pagamento.id ?? `${pagamento.locacaoId}-${pagamento.data}`}
                onEdit={(pagamento) => {
                  abrirEdicao(pagamento, grupoSelecionado);
                  setLocacaoExpandidaId("");
                }}
              />
            )}
          </>
        )}
      </Modal>

      <Modal
        show={modalAberto}
        title={pagamentoEmEdicao ? "Editar pagamento" : `Pagamento · ${numeroContratoFixo}`}
        onClose={() => setModalAberto(false)}
      >
        <PagamentoForm
          pagamento={pagamentoEmEdicao}
          pagamentos={pagamentos}
          locacoes={locacoes}
          clientes={clientes}
          veiculos={veiculos}
          locacaoIdFixo={locacaoFixaId}
          numeroContratoFixo={numeroContratoFixo}
          onSubmit={salvarPagamento}
          onCancel={() => setModalAberto(false)}
        />
      </Modal>
    </div>
  );
}
