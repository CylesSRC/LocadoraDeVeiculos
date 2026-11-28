import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { AlertMessage } from "../../components/AlertMessage";
import { Button } from "../../components/Button";
import { Card } from "../../components/Card";
import { Table, type TableColumn } from "../../components/Table";
import type { Categoria } from "../../models/Categoria";
import type { Cliente } from "../../models/Cliente";
import type { Contrato } from "../../models/Contrato";
import type { Locacao } from "../../models/Locacao";
import type { Marca } from "../../models/Marca";
import type { Modelo } from "../../models/Modelo";
import type { NotaFiscal } from "../../models/NotaFiscal";
import type { Pagamento, FormaPagamento, StatusPagamento } from "../../models/Pagamento";
import type { Veiculo } from "../../models/Veiculo";
import type { NivelCombustivel, Vistoria } from "../../models/Vistoria";
import { categoriaService } from "../../service/categoriaService";
import { clienteService } from "../../service/clienteService";
import { contratoService } from "../../service/contratoService";
import { locacaoService } from "../../service/locacaoService";
import { marcaService } from "../../service/marcaService";
import { modeloService } from "../../service/modeloService";
import { notaFiscalService } from "../../service/notaFiscalService";
import { pagamentoService } from "../../service/pagamentoService";
import { veiculoService } from "../../service/veiculoService";
import { vistoriaService } from "../../service/vistoriaService";
import { podeEmitirNotaFiscal } from "../../utils/regrasLocacao";

type Aviso = { tipo: "success" | "danger" | "warning" | "info"; texto: string };

const formatadorMoeda = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

const formaPagamentoFormatada: Record<FormaPagamento, string> = {
  DINHEIRO: "Dinheiro",
  PIX: "Pix",
  CARTAO_CREDITO: "Cartão de crédito",
  CARTAO_DEBITO: "Cartão de débito",
  TRANSFERENCIA: "Transferência",
};

const statusPagamentoFormatado: Record<StatusPagamento, string> = {
  PENDENTE: "Pendente",
  PAGO: "Pago",
  ESTORNADO: "Estornado",
};

const nivelCombustivelFormatado: Record<NivelCombustivel, string> = {
  VAZIO: "Vazio",
  UM_QUARTO: "1/4",
  MEIO: "1/2",
  TRES_QUARTOS: "3/4",
  CHEIO: "Cheio",
};

function formatarData(data?: string) {
  if (!data) return "—";
  const [ano, mes, dia] = data.split("T")[0].split("-");
  return ano && mes && dia ? `${dia}/${mes}/${ano}` : data;
}

function dataLocalHoje() {
  const hoje = new Date();
  return `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, "0")}-${String(hoje.getDate()).padStart(2, "0")}`;
}

export function LocacaoDetalhe() {
  const { id } = useParams();
  const [locacao, setLocacao] = useState<Locacao | undefined>();
  const [cliente, setCliente] = useState<Cliente | undefined>();
  const [veiculo, setVeiculo] = useState<Veiculo | undefined>();
  const [modelo, setModelo] = useState<Modelo | undefined>();
  const [marca, setMarca] = useState<Marca | undefined>();
  const [categoria, setCategoria] = useState<Categoria | undefined>();
  const [contrato, setContrato] = useState<Contrato | undefined>();
  const [vistorias, setVistorias] = useState<Vistoria[]>([]);
  const [pagamentos, setPagamentos] = useState<Pagamento[]>([]);
  const [notaFiscal, setNotaFiscal] = useState<NotaFiscal | undefined>();
  const [carregando, setCarregando] = useState(true);
  const [emitindoNota, setEmitindoNota] = useState(false);
  const [aviso, setAviso] = useState<Aviso | undefined>();

  async function carregarDados() {
    if (!id) return;
    setCarregando(true);
    try {
      const [locacaoAtual, clientes, veiculos, modelos, marcas, categorias, contratos, listaVistorias, listaPagamentos, notasFiscais] = await Promise.all([
        locacaoService.buscarPorId(id),
        clienteService.listar(),
        veiculoService.listar(),
        modeloService.listar(),
        marcaService.listar(),
        categoriaService.listar(),
        contratoService.listar(),
        vistoriaService.listar(),
        pagamentoService.listar(),
        notaFiscalService.listar(),
      ]);

      const veiculoAtual = veiculos.find((item) => item.id === locacaoAtual.veiculoId);
      const modeloAtual = modelos.find((item) => item.id === veiculoAtual?.modeloId);
      setLocacao(locacaoAtual);
      setCliente(clientes.find((item) => item.id === locacaoAtual.clienteId));
      setVeiculo(veiculoAtual);
      setModelo(modeloAtual);
      setMarca(marcas.find((item) => item.id === modeloAtual?.marcaId));
      setCategoria(categorias.find((item) => item.id === modeloAtual?.categoriaId));
      setContrato(contratos.find((item) => item.locacaoId === id));
      setVistorias(listaVistorias.filter((item) => item.locacaoId === id));
      setPagamentos(listaPagamentos.filter((item) => item.locacaoId === id));
      setNotaFiscal(notasFiscais.find((item) => item.locacaoId === id));
    } catch {
      setAviso({
        tipo: "danger",
        texto: "Não foi possível carregar os detalhes da locação. Confira se ela existe e se o JSON Server está iniciado.",
      });
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    void carregarDados();
  }, [id]);

  async function emitirNotaFiscal() {
    if (!id || !locacao) return;
    setEmitindoNota(true);
    setAviso(undefined);

    try {
      const [locacaoAtual, notasExistentes] = await Promise.all([
        locacaoService.buscarPorId(id),
        notaFiscalService.listar(),
      ]);
      if (!podeEmitirNotaFiscal(locacaoAtual.status, false)) {
        throw new Error("A nota fiscal só pode ser emitida depois da finalização da locação.");
      }

      const notaExistente = notasExistentes.find((item) => item.locacaoId === id);
      if (!podeEmitirNotaFiscal(locacaoAtual.status, Boolean(notaExistente))) {
        setNotaFiscal(notaExistente);
        setAviso({ tipo: "info", texto: "Esta locação já tem uma nota fiscal." });
        return;
      }

      const notaCriada = await notaFiscalService.criar({
        numero: `NF-${id}-${Date.now()}`,
        serie: "1",
        dataEmissao: dataLocalHoje(),
        valor: locacaoAtual.valorTotal,
        locacaoId: id,
      });
      setNotaFiscal(notaCriada);
      setAviso({ tipo: "success", texto: "Nota fiscal emitida para esta locação." });
    } catch (erro) {
      setAviso({
        tipo: "danger",
        texto: erro instanceof Error ? erro.message : "Não foi possível emitir a nota fiscal.",
      });
    } finally {
      setEmitindoNota(false);
    }
  }

  const colunasVistoria: TableColumn<Vistoria>[] = [
    { key: "tipo", title: "Etapa", render: (vistoria) => vistoria.tipo === "RETIRADA" ? "Retirada" : "Devolução" },
    { key: "data", title: "Data", render: (vistoria) => formatarData(vistoria.data) },
    { key: "km", title: "Quilometragem", render: (vistoria) => `${vistoria.km.toLocaleString("pt-BR")} km` },
    { key: "nivelCombustivel", title: "Combustível", render: (vistoria) => nivelCombustivelFormatado[vistoria.nivelCombustivel] },
    { key: "observacoes", title: "Observações" },
  ];

  const colunasPagamento: TableColumn<Pagamento>[] = [
    { key: "data", title: "Data", render: (pagamento) => formatarData(pagamento.data) },
    { key: "valor", title: "Valor", render: (pagamento) => formatadorMoeda.format(pagamento.valor) },
    { key: "forma", title: "Forma", render: (pagamento) => formaPagamentoFormatada[pagamento.forma] },
    { key: "status", title: "Situação", render: (pagamento) => statusPagamentoFormatado[pagamento.status] },
  ];

  if (carregando) {
    return <div className="container py-5"><p className="text-secondary">Carregando detalhes da locação...</p></div>;
  }

  if (!locacao) {
    return (
      <div className="container py-5">
        {aviso && <AlertMessage type={aviso.tipo} message={aviso.texto} />}
        <Link className="btn btn-outline-primary" to="/locacoes">Voltar para locações</Link>
      </div>
    );
  }

  return (
    <div className="container py-5">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
        <div>
          <p className="text-primary text-uppercase small fw-semibold mb-1">Ciclo da locação</p>
          <h1 className="h2 mb-0">Detalhes da locação #{locacao.id}</h1>
        </div>
        <Link className="btn btn-outline-primary" to="/locacoes">Voltar para locações</Link>
      </div>

      {aviso && <AlertMessage type={aviso.tipo} message={aviso.texto} onClose={() => setAviso(undefined)} />}

      <div className="row g-3 mb-3">
        <div className="col-12 col-lg-6">
          <Card title="Cliente">
            {cliente ? (
              <dl className="row mb-0">
                <dt className="col-sm-4">Nome</dt><dd className="col-sm-8">{cliente.nome}</dd>
                <dt className="col-sm-4">CPF</dt><dd className="col-sm-8">{cliente.cpf}</dd>
                <dt className="col-sm-4">CNH</dt><dd className="col-sm-8">{cliente.cnh}</dd>
                <dt className="col-sm-4">Validade</dt><dd className="col-sm-8">{formatarData(cliente.validadeCnh)}</dd>
                <dt className="col-sm-4">Telefone</dt><dd className="col-sm-8">{cliente.telefone}</dd>
                <dt className="col-sm-4">E-mail</dt><dd className="col-sm-8">{cliente.email}</dd>
              </dl>
            ) : <p className="text-secondary mb-0">Cliente não encontrado.</p>}
          </Card>
        </div>
        <div className="col-12 col-lg-6">
          <Card title="Veículo">
            {veiculo ? (
              <dl className="row mb-0">
                <dt className="col-sm-4">Modelo</dt><dd className="col-sm-8">{marca ? `${marca.nome} ` : ""}{modelo?.nome ?? "Não encontrado"}</dd>
                <dt className="col-sm-4">Placa</dt><dd className="col-sm-8">{veiculo.placa}</dd>
                <dt className="col-sm-4">Chassi</dt><dd className="col-sm-8">{veiculo.chassi}</dd>
                <dt className="col-sm-4">Categoria</dt><dd className="col-sm-8">{categoria?.nome ?? "Não encontrada"}</dd>
                <dt className="col-sm-4">Quilometragem atual</dt><dd className="col-sm-8">{veiculo.kmRodado.toLocaleString("pt-BR")} km</dd>
              </dl>
            ) : <p className="text-secondary mb-0">Veículo não encontrado.</p>}
          </Card>
        </div>
        <div className="col-12">
          <Card title="Dados da locação">
            <div className="row">
              <p className="col-12 col-md-4 mb-2"><strong>Situação:</strong> {locacao.status}</p>
              <p className="col-12 col-md-4 mb-2"><strong>Retirada:</strong> {formatarData(locacao.dataRetirada)}</p>
              <p className="col-12 col-md-4 mb-2"><strong>Devolução prevista:</strong> {formatarData(locacao.dataDevolucaoPrevista)}</p>
              <p className="col-12 col-md-4 mb-2"><strong>Devolução real:</strong> {formatarData(locacao.dataDevolucaoReal)}</p>
              <p className="col-12 col-md-4 mb-2"><strong>Km na retirada:</strong> {locacao.kmRetirada.toLocaleString("pt-BR")} km</p>
              <p className="col-12 col-md-4 mb-2"><strong>Km na devolução:</strong> {locacao.kmDevolucao === undefined ? "—" : `${locacao.kmDevolucao.toLocaleString("pt-BR")} km`}</p>
              <p className="col-12 mb-0"><strong>Valor total:</strong> {formatadorMoeda.format(locacao.valorTotal)}</p>
            </div>
          </Card>
        </div>
      </div>

      <div className="row g-3">
        <div className="col-12 col-lg-6">
          <Card title="Contrato">
            {contrato ? (
              <>
                <p><strong>Número:</strong> {contrato.numero}</p>
                <p><strong>Emissão:</strong> {formatarData(contrato.dataEmissao)}</p>
                <p className="mb-0"><strong>Termos:</strong> {contrato.termos}</p>
              </>
            ) : <p className="text-secondary mb-0">Contrato não encontrado.</p>}
          </Card>
        </div>
        <div className="col-12 col-lg-6">
          <Card title="Nota fiscal">
            {notaFiscal ? (
              <dl className="row mb-0">
                <dt className="col-sm-4">Número</dt><dd className="col-sm-8">{notaFiscal.numero}</dd>
                <dt className="col-sm-4">Série</dt><dd className="col-sm-8">{notaFiscal.serie}</dd>
                <dt className="col-sm-4">Emissão</dt><dd className="col-sm-8">{formatarData(notaFiscal.dataEmissao)}</dd>
                <dt className="col-sm-4">Valor</dt><dd className="col-sm-8">{formatadorMoeda.format(notaFiscal.valor)}</dd>
              </dl>
            ) : podeEmitirNotaFiscal(locacao.status, Boolean(notaFiscal)) ? (
              <>
                <p className="text-secondary">Esta locação finalizada ainda não tem nota fiscal.</p>
                <Button
                  label={emitindoNota ? "Emitindo..." : "Emitir nota fiscal"}
                  onClick={emitirNotaFiscal}
                  disabled={emitindoNota}
                />
              </>
            ) : <p className="text-secondary mb-0">A nota fiscal poderá ser emitida depois que a locação for finalizada.</p>}
          </Card>
        </div>
        <div className="col-12">
          <Card title="Vistorias">
            <Table
              columns={colunasVistoria}
              data={vistorias}
              getRowKey={(vistoria) => vistoria.id ?? `${vistoria.tipo}-${vistoria.data}`}
            />
          </Card>
        </div>
        <div className="col-12">
          <Card title="Pagamentos" footer={<Link className="link-primary text-decoration-none" to="/pagamentos">Abrir aba de pagamentos</Link>}>
            <Table
              columns={colunasPagamento}
              data={pagamentos}
              getRowKey={(pagamento) => pagamento.id ?? `${pagamento.data}-${pagamento.valor}`}
            />
          </Card>
        </div>
      </div>
    </div>
  );
}
