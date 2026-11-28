import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AlertMessage } from "../../components/AlertMessage";
import { Button } from "../../components/Button";
import { Modal } from "../../components/Modal";
import { Select } from "../../components/Select";
import { Table, type TableColumn } from "../../components/Table";
import type { Categoria } from "../../models/Categoria";
import type { Cliente } from "../../models/Cliente";
import type { Contrato } from "../../models/Contrato";
import type { Locacao, StatusLocacao } from "../../models/Locacao";
import type { Modelo } from "../../models/Modelo";
import type { Vistoria } from "../../models/Vistoria";
import type { Veiculo } from "../../models/Veiculo";
import { categoriaService } from "../../service/categoriaService";
import { clienteService } from "../../service/clienteService";
import { contratoService } from "../../service/contratoService";
import { locacaoService } from "../../service/locacaoService";
import { modeloService } from "../../service/modeloService";
import { veiculoService } from "../../service/veiculoService";
import { vistoriaService } from "../../service/vistoriaService";
import { calcularValorFinalLocacao } from "../../utils/locacao";
import { cnhValidaNaRetirada, quilometragemDevolucaoValida, veiculoPodeSerLocado } from "../../utils/regrasLocacao";
import { DevolucaoForm, type DadosDevolucao } from "./DevolucaoForm";
import { LocacaoForm, type DadosNovaLocacao } from "./LocacaoForm";

type Aviso = { tipo: "success" | "danger" | "warning" | "info"; texto: string };

const formatadorMoeda = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

function formatarData(data: string) {
  const [ano, mes, dia] = data.split("-");
  return ano && mes && dia ? `${dia}/${mes}/${ano}` : data;
}

function dataLocalHoje() {
  const hoje = new Date();
  return `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, "0")}-${String(hoje.getDate()).padStart(2, "0")}`;
}

function statusFormatado(status: StatusLocacao) {
  const apresentacao: Record<StatusLocacao, { texto: string; classe: string }> = {
    ABERTA: { texto: "Aberta", classe: "text-bg-primary" },
    FINALIZADA: { texto: "Finalizada", classe: "text-bg-success" },
    CANCELADA: { texto: "Cancelada", classe: "text-bg-secondary" },
  };
  const item = apresentacao[status];
  return <span className={`badge ${item.classe}`}>{item.texto}</span>;
}

export function LocacaoList() {
  const navegar = useNavigate();
  const [locacoes, setLocacoes] = useState<Locacao[]>([]);
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [veiculos, setVeiculos] = useState<Veiculo[]>([]);
  const [modelos, setModelos] = useState<Modelo[]>([]);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [modalAberto, setModalAberto] = useState(false);
  const [modalDevolucaoAberto, setModalDevolucaoAberto] = useState(false);
  const [filtroStatus, setFiltroStatus] = useState("");
  const [filtroCliente, setFiltroCliente] = useState("");
  const [aviso, setAviso] = useState<Aviso | undefined>();

  const veiculosDisponiveis = veiculos.filter((veiculo) =>
    veiculoPodeSerLocado(
      veiculo.situacao,
      locacoes.some((locacao) => locacao.veiculoId === veiculo.id && locacao.status === "ABERTA"),
    ),
  );
  const locacoesParaDevolucao = locacoes.filter((locacao) =>
    locacao.status === "ABERTA" && locacao.dataRetirada <= dataLocalHoje(),
  );

  const locacoesFiltradas = locacoes.filter((locacao) =>
    (!filtroStatus || locacao.status === filtroStatus) &&
    (!filtroCliente || locacao.clienteId === filtroCliente),
  );

  const colunas: TableColumn<Locacao>[] = [
    { key: "id", title: "Locação", render: (locacao) => `#${locacao.id ?? ""}` },
    {
      key: "clienteId",
      title: "Cliente",
      render: (locacao) => clientes.find((cliente) => cliente.id === locacao.clienteId)?.nome ?? "Cliente não encontrado",
    },
    {
      key: "veiculoId",
      title: "Veículo",
      render: (locacao) => {
        const veiculo = veiculos.find((item) => item.id === locacao.veiculoId);
        const modelo = modelos.find((item) => item.id === veiculo?.modeloId);
        return veiculo ? `${veiculo.placa}${modelo ? ` · ${modelo.nome}` : ""}` : "Veículo não encontrado";
      },
    },
    { key: "dataRetirada", title: "Retirada", render: (locacao) => formatarData(locacao.dataRetirada) },
    {
      key: "dataDevolucaoPrevista",
      title: "Devolução prevista",
      render: (locacao) => formatarData(locacao.dataDevolucaoPrevista),
    },
    {
      key: "dataDevolucaoReal",
      title: "Devolução realizada",
      render: (locacao) => locacao.dataDevolucaoReal ? formatarData(locacao.dataDevolucaoReal) : "—",
    },
    { key: "valorTotal", title: "Valor", render: (locacao) => formatadorMoeda.format(locacao.valorTotal) },
    { key: "status", title: "Situação", render: (locacao) => statusFormatado(locacao.status) },
  ];

  async function carregarDados() {
    setCarregando(true);
    try {
      const [listaLocacoes, listaClientes, listaVeiculos, listaModelos, listaCategorias] = await Promise.all([
        locacaoService.listar(),
        clienteService.listar(),
        veiculoService.listar(),
        modeloService.listar(),
        categoriaService.listar(),
      ]);
      setLocacoes(listaLocacoes);
      setClientes(listaClientes);
      setVeiculos(listaVeiculos);
      setModelos(listaModelos);
      setCategorias(listaCategorias);
    } catch {
      setAviso({
        tipo: "danger",
        texto: "Não foi possível carregar as locações. Confira se o JSON Server está iniciado.",
      });
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    void carregarDados();
  }, []);

  async function salvarLocacao(dados: DadosNovaLocacao) {
    let locacaoCriada: Locacao | undefined;
    let contratoCriado: Contrato | undefined;
    let vistoriaCriada: Vistoria | undefined;

    try {
      const [listaLocacoes, listaVeiculos, clienteAtual] = await Promise.all([
        locacaoService.listar(),
        veiculoService.listar(),
        clienteService.buscarPorId(dados.clienteId),
      ]);
      const veiculoAtual = listaVeiculos.find((veiculo) => veiculo.id === dados.veiculoId);

      if (!veiculoAtual) {
        throw new Error("Este veículo não está mais disponível para locação.");
      }
      const possuiLocacaoAberta = listaLocacoes.some(
        (locacao) => locacao.veiculoId === dados.veiculoId && locacao.status === "ABERTA",
      );
      if (!veiculoPodeSerLocado(veiculoAtual.situacao, possuiLocacaoAberta)) {
        throw new Error("Este veículo já tem uma locação em aberto.");
      }
      if (!cnhValidaNaRetirada(clienteAtual.validadeCnh, dados.dataRetirada)) {
        throw new Error("A CNH do cliente estará vencida na data de retirada.");
      }
      if (dados.kmRetirada < veiculoAtual.kmRodado) {
        throw new Error(`A quilometragem informada está abaixo dos ${veiculoAtual.kmRodado} km registrados para o veículo.`);
      }

      locacaoCriada = await locacaoService.criar({
        clienteId: dados.clienteId,
        veiculoId: dados.veiculoId,
        dataRetirada: dados.dataRetirada,
        dataDevolucaoPrevista: dados.dataDevolucaoPrevista,
        kmRetirada: dados.kmRetirada,
        valorTotal: dados.valorTotal,
        status: "ABERTA",
      });

      if (!locacaoCriada.id) throw new Error("A API não retornou o número da locação criada.");

      contratoCriado = await contratoService.criar({
        numero: `CTR-${locacaoCriada.id}`,
        dataEmissao: new Date().toISOString(),
        termos: `Locação do veículo ${veiculoAtual.placa}, com retirada em ${formatarData(dados.dataRetirada)} e devolução prevista para ${formatarData(dados.dataDevolucaoPrevista)}. A vistoria de retirada registra as condições do veículo no início da locação.`,
        locacaoId: locacaoCriada.id,
      });

      vistoriaCriada = await vistoriaService.criar({
        tipo: "RETIRADA",
        data: dados.dataRetirada,
        km: dados.kmRetirada,
        nivelCombustivel: dados.nivelCombustivel,
        observacoes: dados.observacoesVistoria,
        locacaoId: locacaoCriada.id,
      });

      setAviso({ tipo: "success", texto: "Locação iniciada. O contrato e a vistoria de retirada foram registrados." });
      setModalAberto(false);
      await carregarDados();
    } catch (erro) {
      const erroCadastro = erro instanceof Error ? erro.message : "Não foi possível salvar a locação.";
      const falhasAoDesfazer: string[] = [];

      if (vistoriaCriada?.id) {
        try {
          await vistoriaService.excluir(vistoriaCriada.id);
        } catch {
          falhasAoDesfazer.push("vistoria");
        }
      }
      if (contratoCriado?.id) {
        try {
          await contratoService.excluir(contratoCriado.id);
        } catch {
          falhasAoDesfazer.push("contrato");
        }
      }
      if (locacaoCriada?.id) {
        try {
          await locacaoService.excluir(locacaoCriada.id);
        } catch {
          falhasAoDesfazer.push("locação");
        }
      }

      setAviso({
        tipo: "danger",
        texto: falhasAoDesfazer.length > 0
          ? `A locação não foi concluída (${erroCadastro}). Confira também o registro de ${falhasAoDesfazer.join(", ")}.`
          : erroCadastro,
      });
      throw new Error(erroCadastro);
    }
  }

  async function salvarDevolucao(dados: DadosDevolucao) {
    let vistoriaCriada: Vistoria | undefined;
    let veiculoOriginal: Veiculo | undefined;
    let veiculoAtualizado = false;

    try {
      const locacaoAtual = await locacaoService.buscarPorId(dados.locacaoId);
      if (locacaoAtual.status !== "ABERTA") {
        throw new Error("Esta locação já foi encerrada.");
      }
      if (dados.dataDevolucaoReal < locacaoAtual.dataRetirada) {
        throw new Error("A data da devolução não pode ser anterior à retirada.");
      }
      if (dados.dataDevolucaoReal > dataLocalHoje()) {
        throw new Error("A data da devolução não pode ser futura.");
      }
      if (!quilometragemDevolucaoValida(locacaoAtual.kmRetirada, dados.kmDevolucao)) {
        throw new Error(`A quilometragem precisa ser igual ou maior que ${locacaoAtual.kmRetirada} km.`);
      }

      veiculoOriginal = await veiculoService.buscarPorId(locacaoAtual.veiculoId);
      if (!veiculoOriginal.id) throw new Error("A API não retornou o identificador do veículo.");
      const modelo = modelos.find((item) => item.id === veiculoOriginal?.modeloId);
      const categoria = categorias.find((item) => item.id === modelo?.categoriaId);
      if (!categoria) throw new Error("Não foi possível encontrar o valor da diária desta locação.");

      const valorFinal = calcularValorFinalLocacao(
        locacaoAtual.dataRetirada,
        dados.dataDevolucaoReal,
        categoria.valorLocacao,
      );

      vistoriaCriada = await vistoriaService.criar({
        tipo: "DEVOLUCAO",
        data: dados.dataDevolucaoReal,
        km: dados.kmDevolucao,
        nivelCombustivel: dados.nivelCombustivel,
        observacoes: dados.observacoes,
        locacaoId: locacaoAtual.id ?? dados.locacaoId,
      });

      await veiculoService.atualizar(veiculoOriginal.id, {
        chassi: veiculoOriginal.chassi,
        placa: veiculoOriginal.placa,
        anoFabricacao: veiculoOriginal.anoFabricacao,
        cor: veiculoOriginal.cor,
        kmRodado: dados.kmDevolucao,
        modeloId: veiculoOriginal.modeloId,
        situacao: veiculoOriginal.situacao,
      });
      veiculoAtualizado = true;

      await locacaoService.atualizar(dados.locacaoId, {
        clienteId: locacaoAtual.clienteId,
        veiculoId: locacaoAtual.veiculoId,
        dataRetirada: locacaoAtual.dataRetirada,
        dataDevolucaoPrevista: locacaoAtual.dataDevolucaoPrevista,
        dataDevolucaoReal: dados.dataDevolucaoReal,
        kmRetirada: locacaoAtual.kmRetirada,
        kmDevolucao: dados.kmDevolucao,
        valorTotal: valorFinal,
        status: "FINALIZADA",
      });

      setAviso({
        tipo: "success",
        texto: "Devolução registrada. A locação foi encerrada e o veículo teve a quilometragem atualizada.",
      });
      setModalDevolucaoAberto(false);
      await carregarDados();
    } catch (erro) {
      const erroCadastro = erro instanceof Error ? erro.message : "Não foi possível registrar a devolução.";
      const falhasAoDesfazer: string[] = [];

      if (veiculoAtualizado && veiculoOriginal?.id) {
        try {
          await veiculoService.atualizar(veiculoOriginal.id, {
            chassi: veiculoOriginal.chassi,
            placa: veiculoOriginal.placa,
            anoFabricacao: veiculoOriginal.anoFabricacao,
            cor: veiculoOriginal.cor,
            kmRodado: veiculoOriginal.kmRodado,
            modeloId: veiculoOriginal.modeloId,
            situacao: veiculoOriginal.situacao,
          });
        } catch {
          falhasAoDesfazer.push("quilometragem do veículo");
        }
      }
      if (vistoriaCriada?.id) {
        try {
          await vistoriaService.excluir(vistoriaCriada.id);
        } catch {
          falhasAoDesfazer.push("vistoria de devolução");
        }
      }

      setAviso({
        tipo: "danger",
        texto: falhasAoDesfazer.length > 0
          ? `${erroCadastro} Confira também ${falhasAoDesfazer.join(" e ")}.`
          : erroCadastro,
      });
      throw new Error(erroCadastro);
    }
  }

  return (
    <div className="container py-5">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
        <div>
          <p className="text-primary text-uppercase small fw-semibold mb-1">Atendimento</p>
          <h1 className="h2 mb-0">Locações</h1>
        </div>
        <div className="d-flex flex-wrap gap-2">
          <Button
            label="Registrar devolução"
            variant="outline-primary"
            onClick={() => setModalDevolucaoAberto(true)}
            disabled={locacoesParaDevolucao.length === 0}
          />
          <Button
            label="Iniciar locação"
            onClick={() => setModalAberto(true)}
            disabled={clientes.length === 0 || veiculosDisponiveis.length === 0}
          />
        </div>
      </div>

      {aviso && <AlertMessage type={aviso.tipo} message={aviso.texto} onClose={() => setAviso(undefined)} />}

      {!carregando && clientes.length === 0 && (
        <AlertMessage type="info" message="Cadastre um cliente antes de iniciar uma locação." />
      )}
      {!carregando && clientes.length > 0 && veiculosDisponiveis.length === 0 && (
        <AlertMessage type="info" message="Não há veículos disponíveis. Verifique se estão em manutenção ou com locações abertas." />
      )}

      <div className="row justify-content-end mb-3">
        <div className="col-12 col-md-4">
          <Select
            label="Filtrar situação"
            name="filtroStatusLocacao"
            value={filtroStatus}
            options={[
              { value: "ABERTA", label: "Abertas" },
              { value: "FINALIZADA", label: "Finalizadas" },
              { value: "CANCELADA", label: "Canceladas" },
            ]}
            placeholder="Todas"
            onChange={setFiltroStatus}
          />
        </div>
        <div className="col-12 col-md-4">
          <Select
            label="Filtrar cliente"
            name="filtroClienteLocacao"
            value={filtroCliente}
            options={clientes.map((cliente) => ({
              value: cliente.id ?? "",
              label: cliente.nome,
            }))}
            placeholder="Todos os clientes"
            onChange={setFiltroCliente}
          />
        </div>
      </div>

      <section className="card shadow-sm">
        <div className="card-body p-0">
          {carregando ? (
            <p className="text-secondary text-center py-5 mb-0">Carregando locações...</p>
          ) : (
            <Table
              columns={colunas}
              data={locacoesFiltradas}
              getRowKey={(locacao) => locacao.id ?? `${locacao.clienteId}-${locacao.dataRetirada}`}
              renderActions={(locacao) => (
                <Button
                  label="Detalhes"
                  variant="outline-primary"
                  onClick={() => locacao.id && navegar(`/locacoes/${locacao.id}`)}
                />
              )}
            />
          )}
        </div>
      </section>

      <Modal
        show={modalAberto}
        title="Iniciar locação"
        onClose={() => setModalAberto(false)}
      >
        <LocacaoForm
          clientes={clientes}
          veiculos={veiculosDisponiveis}
          modelos={modelos}
          categorias={categorias}
          onSubmit={salvarLocacao}
          onCancel={() => setModalAberto(false)}
        />
      </Modal>

      <Modal
        show={modalDevolucaoAberto}
        title="Registrar devolução"
        onClose={() => setModalDevolucaoAberto(false)}
      >
        <DevolucaoForm
          locacoes={locacoesParaDevolucao}
          clientes={clientes}
          veiculos={veiculos}
          modelos={modelos}
          categorias={categorias}
          onSubmit={salvarDevolucao}
          onCancel={() => setModalDevolucaoAberto(false)}
        />
      </Modal>
    </div>
  );
}
