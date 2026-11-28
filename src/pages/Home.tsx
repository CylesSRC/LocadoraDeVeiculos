import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AlertMessage } from "../components/AlertMessage";
import { Card } from "../components/Card";
import { Table, type TableColumn } from "../components/Table";
import type { Cliente } from "../models/Cliente";
import type { Locacao } from "../models/Locacao";
import type { Pagamento } from "../models/Pagamento";
import type { Veiculo } from "../models/Veiculo";
import { clienteService } from "../service/clienteService";
import { locacaoService } from "../service/locacaoService";
import { pagamentoService } from "../service/pagamentoService";
import { veiculoService } from "../service/veiculoService";

type Aviso = { tipo: "success" | "danger" | "warning" | "info"; texto: string };

const formatadorMoeda = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

function dataLocalHoje() {
  const hoje = new Date();
  return `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, "0")}-${String(hoje.getDate()).padStart(2, "0")}`;
}

function formatarData(data: string) {
  const [ano, mes, dia] = data.split("-");
  return ano && mes && dia ? `${dia}/${mes}/${ano}` : data;
}

export function Home() {
  const [veiculos, setVeiculos] = useState<Veiculo[]>([]);
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [locacoes, setLocacoes] = useState<Locacao[]>([]);
  const [pagamentos, setPagamentos] = useState<Pagamento[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [aviso, setAviso] = useState<Aviso | undefined>();

  useEffect(() => {
    async function carregarResumo() {
      try {
        const [listaVeiculos, listaClientes, listaLocacoes, listaPagamentos] = await Promise.all([
          veiculoService.listar(),
          clienteService.listar(),
          locacaoService.listar(),
          pagamentoService.listar(),
        ]);
        setVeiculos(listaVeiculos);
        setClientes(listaClientes);
        setLocacoes(listaLocacoes);
        setPagamentos(listaPagamentos);
      } catch {
        setAviso({
          tipo: "danger",
          texto: "Não foi possível carregar o resumo. Confira se o JSON Server está iniciado.",
        });
      } finally {
        setCarregando(false);
      }
    }

    void carregarResumo();
  }, []);

  const locacoesAbertas = locacoes
    .filter((locacao) => locacao.status === "ABERTA")
    .sort((a, b) => a.dataDevolucaoPrevista.localeCompare(b.dataDevolucaoPrevista));
  const idsVeiculosLocados = new Set(locacoesAbertas.map((locacao) => locacao.veiculoId));
  const veiculosDisponiveis = veiculos.filter(
    (veiculo) => veiculo.situacao === "DISPONIVEL" && !idsVeiculosLocados.has(veiculo.id ?? ""),
  ).length;
  const veiculosEmManutencao = veiculos.filter((veiculo) => veiculo.situacao === "EM_MANUTENCAO").length;
  const pagamentosPendentes = pagamentos
    .filter((pagamento) => pagamento.status === "PENDENTE")
    .reduce((total, pagamento) => total + pagamento.valor, 0);
  const devolucoesAtrasadas = locacoesAbertas.filter(
    (locacao) => locacao.dataDevolucaoPrevista < dataLocalHoje(),
  );

  const colunas: TableColumn<Locacao>[] = [
    {
      key: "clienteId",
      title: "Cliente",
      render: (locacao) => clientes.find((cliente) => cliente.id === locacao.clienteId)?.nome ?? "Cliente não encontrado",
    },
    {
      key: "veiculoId",
      title: "Veículo",
      render: (locacao) => veiculos.find((veiculo) => veiculo.id === locacao.veiculoId)?.placa ?? "Veículo não encontrado",
    },
    {
      key: "dataDevolucaoPrevista",
      title: "Devolução prevista",
      render: (locacao) => (
        <span>
          {formatarData(locacao.dataDevolucaoPrevista)}
          {locacao.dataDevolucaoPrevista < dataLocalHoje() && (
            <span className="badge text-bg-danger ms-2">Atrasada</span>
          )}
        </span>
      ),
    },
    { key: "valorTotal", title: "Valor", render: (locacao) => formatadorMoeda.format(locacao.valorTotal) },
  ];

  const indicadores = [
    { titulo: "Veículos disponíveis", valor: veiculosDisponiveis, detalhe: `de ${veiculos.length} veículos`, cor: "primary" },
    { titulo: "Locações abertas", valor: locacoesAbertas.length, detalhe: `${devolucoesAtrasadas.length} atrasadas`, cor: "warning" },
    { titulo: "Em manutenção", valor: veiculosEmManutencao, detalhe: "veículos fora de uso", cor: "danger" },
    { titulo: "Pagamentos pendentes", valor: formatadorMoeda.format(pagamentosPendentes), detalhe: "valor aguardando baixa", cor: "success" },
  ];

  return (
    <div className="container py-4 py-lg-5">
      <div className="d-flex flex-wrap align-items-end justify-content-between gap-3 mb-4">
        <div>
          <p className="text-primary text-uppercase small fw-semibold mb-1">ViaLivre · Locadora</p>
          <h1 className="h2 mb-1">Visão geral</h1>
          <p className="text-secondary mb-0">Resumo da frota e das locações em andamento.</p>
        </div>
        <div className="d-flex flex-wrap gap-2">
          <Link className="btn btn-outline-primary" to="/pagamentos">Pagamentos</Link>
          <Link className="btn btn-primary" to="/locacoes">Abrir locações</Link>
        </div>
      </div>

      {aviso && <AlertMessage type={aviso.tipo} message={aviso.texto} onClose={() => setAviso(undefined)} />}

      <div className="row g-3 mb-4">
        {indicadores.map((indicador) => (
          <div className="col-12 col-sm-6 col-xl-3" key={indicador.titulo}>
            <section className="card shadow-sm h-100">
              <div className="card-body">
                <p className="text-secondary mb-2">{indicador.titulo}</p>
                <p className={`h3 text-${indicador.cor} mb-1`}>
                  {carregando ? "—" : indicador.valor}
                </p>
                <p className="small text-secondary mb-0">{indicador.detalhe}</p>
              </div>
            </section>
          </div>
        ))}
      </div>

      <div className="row g-3">
        <div className="col-12 col-xl-8">
          <Card
            title="Locações em aberto"
            footer={<Link className="link-primary text-decoration-none fw-semibold" to="/locacoes">Ver todas as locações</Link>}
          >
            {carregando ? (
              <p className="text-secondary mb-0">Carregando locações...</p>
            ) : locacoesAbertas.length === 0 ? (
              <div className="rounded-3 bg-body-tertiary p-4 text-center">
                <p className="fw-semibold mb-1">Nenhuma locação em aberto</p>
                <p className="text-secondary mb-3">Quando houver uma retirada, ela aparecerá aqui.</p>
                <Link className="btn btn-primary btn-sm" to="/locacoes">Consultar locações</Link>
              </div>
            ) : (
              <Table
                columns={colunas}
                data={locacoesAbertas.slice(0, 5)}
                getRowKey={(locacao) => locacao.id ?? `${locacao.clienteId}-${locacao.dataRetirada}`}
                renderActions={(locacao) => (
                  <Link className="btn btn-sm btn-outline-primary" to={`/locacoes/${locacao.id}`}>Detalhes</Link>
                )}
              />
            )}
          </Card>
        </div>

        <div className="col-12 col-xl-4">
          <Card title="Atenção">
            {carregando ? (
              <p className="text-secondary">Verificando as devoluções...</p>
            ) : devolucoesAtrasadas.length > 0 ? (
              <div className="alert alert-warning mb-3">
                {devolucoesAtrasadas.length === 1
                  ? "Há uma locação com devolução atrasada."
                  : `Há ${devolucoesAtrasadas.length} locações com devolução atrasada.`}
              </div>
            ) : (
              <p className="text-secondary">Nenhuma devolução está atrasada.</p>
            )}
            <p className="mb-3">
              <strong>{carregando ? "—" : clientes.length}</strong> clientes cadastrados · <strong>{carregando ? "—" : veiculos.length}</strong> veículos na frota
            </p>
            <div className="d-grid gap-2">
              <Link className="btn btn-outline-primary" to="/veiculos">Consultar frota</Link>
              <Link className="btn btn-outline-primary" to="/manutencoes">Ver manutenções</Link>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
