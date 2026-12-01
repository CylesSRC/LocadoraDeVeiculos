import { useEffect, useState } from "react";
import { AlertMessage } from "../../components/AlertMessage";
import { Button } from "../../components/Button";
import { Modal } from "../../components/Modal";
import { Table, type TableColumn } from "../../components/Table";
import { tipoServicoManutencaoFormatado, type Manutencao } from "../../models/Manutencao";
import type { Locacao } from "../../models/Locacao";
import type { Marca } from "../../models/Marca";
import type { Modelo } from "../../models/Modelo";
import type { Veiculo } from "../../models/Veiculo";
import { locacaoService } from "../../service/locacaoService";
import { manutencaoService } from "../../service/manutencaoService";
import { marcaService } from "../../service/marcaService";
import { modeloService } from "../../service/modeloService";
import { veiculoService } from "../../service/veiculoService";
import {
  existeIdentificadorDuplicado,
  existeRegistroVinculado,
  normalizarIdentificadorVeiculo,
} from "../../utils/regrasCadastro";
import { VeiculoForm, type DadosVeiculo } from "./VeiculoForm";

type Aviso = { tipo: "success" | "danger" | "warning" | "info"; texto: string };
type SituacaoExibida = { nome: string; classe: string };

const formatadorKm = new Intl.NumberFormat("pt-BR");
const formatadorMoeda = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

export function VeiculoList() {
  const [veiculos, setVeiculos] = useState<Veiculo[]>([]);
  const [modelos, setModelos] = useState<Modelo[]>([]);
  const [marcas, setMarcas] = useState<Marca[]>([]);
  const [manutencoes, setManutencoes] = useState<Manutencao[]>([]);
  const [locacoes, setLocacoes] = useState<Locacao[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [modalAberto, setModalAberto] = useState(false);
  const [veiculoEmEdicao, setVeiculoEmEdicao] = useState<Veiculo | undefined>();
  const [veiculoParaExcluir, setVeiculoParaExcluir] = useState<Veiculo | undefined>();
  const [veiculoDoHistorico, setVeiculoDoHistorico] = useState<Veiculo | undefined>();
  const [aviso, setAviso] = useState<Aviso | undefined>();

  function situacaoAtual(veiculo: Veiculo): SituacaoExibida {
    const estaLocado = locacoes.some(
      (locacao) => locacao.veiculoId === veiculo.id && locacao.status === "ABERTA",
    );

    if (estaLocado) return { nome: "Locado", classe: "text-bg-warning" };
    if (veiculo.situacao === "EM_MANUTENCAO") {
      return { nome: "Em manutenção", classe: "text-bg-danger" };
    }
    return { nome: "Disponível", classe: "text-bg-success" };
  }

  const colunas: TableColumn<Veiculo>[] = [
    { key: "placa", title: "Placa" },
    { key: "chassi", title: "Chassi" },
    {
      key: "modeloId",
      title: "Modelo",
      render: (veiculo) => {
        const modelo = modelos.find((item) => item.id === veiculo.modeloId);
        const marca = marcas.find((item) => item.id === modelo?.marcaId);
        if (!modelo) return "Modelo não encontrado";
        return `${marca ? `${marca.nome} ` : ""}${modelo.nome} (${veiculo.anoFabricacao})`;
      },
    },
    { key: "cor", title: "Cor" },
    {
      key: "kmRodado",
      title: "Quilometragem",
      render: (veiculo) => `${formatadorKm.format(veiculo.kmRodado)} km`,
    },
    {
      key: "situacao",
      title: "Situação",
      render: (veiculo) => {
        const situacao = situacaoAtual(veiculo);
        return <span className={`badge ${situacao.classe}`}>{situacao.nome}</span>;
      },
    },
  ];

  async function carregarDados() {
    setCarregando(true);
    try {
      const [listaVeiculos, listaModelos, listaMarcas, listaLocacoes, listaManutencoes] = await Promise.all([
        veiculoService.listar(),
        modeloService.listar(),
        marcaService.listar(),
        locacaoService.listar(),
        manutencaoService.listar(),
      ]);
      setVeiculos(listaVeiculos);
      setModelos(listaModelos);
      setMarcas(listaMarcas);
      setLocacoes(listaLocacoes);
      setManutencoes(listaManutencoes);
    } catch {
      setAviso({
        tipo: "danger",
        texto: "Não foi possível carregar a frota. Confira se o JSON Server está iniciado.",
      });
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    void carregarDados();
  }, []);

  function abrirNovoCadastro() {
    setVeiculoEmEdicao(undefined);
    setModalAberto(true);
  }

  function abrirEdicao(veiculo: Veiculo) {
    setVeiculoEmEdicao(veiculo);
    setModalAberto(true);
  }

  async function salvarVeiculo(dados: DadosVeiculo) {
    if (existeIdentificadorDuplicado(
      veiculos,
      veiculoEmEdicao?.id,
      dados.placa,
      (veiculo) => veiculo.placa,
      normalizarIdentificadorVeiculo,
    )) {
      setAviso({ tipo: "warning", texto: "Já existe um veículo cadastrado com esta placa." });
      throw new Error("Placa já cadastrada");
    }
    if (existeIdentificadorDuplicado(
      veiculos,
      veiculoEmEdicao?.id,
      dados.chassi,
      (veiculo) => veiculo.chassi,
      normalizarIdentificadorVeiculo,
    )) {
      setAviso({ tipo: "warning", texto: "Já existe um veículo cadastrado com este chassi." });
      throw new Error("Chassi já cadastrado");
    }

    const veiculoIdAtual = veiculoEmEdicao?.id;
    const possuiManutencaoAtiva = manutencoes.some(
      (manutencao) => manutencao.veiculoId === veiculoIdAtual && manutencao.situacao === "EM_ANDAMENTO",
    );
    if (possuiManutencaoAtiva && dados.situacao !== "EM_MANUTENCAO") {
      const texto = "Conclua a manutenção antes de deixar este veículo disponível.";
      setAviso({ tipo: "warning", texto });
      throw new Error(texto);
    }

    const possuiLocacaoAberta = locacoes.some(
      (locacao) => locacao.veiculoId === veiculoIdAtual && locacao.status === "ABERTA",
    );
    if (possuiLocacaoAberta && dados.situacao === "EM_MANUTENCAO") {
      const texto = "Encerre a locação aberta antes de colocar o veículo em manutenção.";
      setAviso({ tipo: "warning", texto });
      throw new Error(texto);
    }

    try {
      if (veiculoEmEdicao?.id) {
        await veiculoService.atualizar(veiculoEmEdicao.id, dados);
        setAviso({ tipo: "success", texto: "Veículo atualizado." });
      } else {
        await veiculoService.criar(dados);
        setAviso({ tipo: "success", texto: "Veículo cadastrado." });
      }
      await carregarDados();
    } catch {
      setAviso({ tipo: "danger", texto: "Não foi possível salvar o veículo. Tente novamente." });
      throw new Error("Falha ao salvar veículo");
    }
  }

  async function excluirVeiculo() {
    const veiculo = veiculoParaExcluir;
    if (!veiculo?.id) return;

    try {
      const [manutencoes, todasLocacoes] = await Promise.all([
        manutencaoService.listar(),
        locacaoService.listar(),
      ]);
      const possuiHistorico = existeRegistroVinculado(manutencoes, (item) => item.veiculoId === veiculo.id);
      const possuiLocacoes = existeRegistroVinculado(todasLocacoes, (item) => item.veiculoId === veiculo.id);

      if (possuiHistorico || possuiLocacoes) {
        setAviso({
          tipo: "warning",
          texto: "Este veículo tem manutenções ou locações vinculadas e não pode ser excluído.",
        });
        setVeiculoParaExcluir(undefined);
        return;
      }

      await veiculoService.excluir(veiculo.id);
      setAviso({ tipo: "success", texto: "Veículo excluído." });
      setVeiculoParaExcluir(undefined);
      await carregarDados();
    } catch {
      setAviso({ tipo: "danger", texto: "Não foi possível excluir o veículo. Tente novamente." });
    }
  }

  return (
    <div className="container py-5">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
        <div>
          <p className="text-primary text-uppercase small fw-semibold mb-1">Cadastro básico</p>
          <h1 className="h2 mb-0">Veículos</h1>
        </div>
        <Button label="Novo veículo" onClick={abrirNovoCadastro} disabled={modelos.length === 0} />
      </div>

      {aviso && (
        <AlertMessage
          type={aviso.tipo}
          message={aviso.texto}
          onClose={() => setAviso(undefined)}
        />
      )}

      {modelos.length === 0 && !carregando && (
        <AlertMessage
          type="info"
          message="Cadastre um modelo antes de incluir veículos na frota."
        />
      )}

      <section className="card shadow-sm">
        <div className="card-body p-0">
          {carregando ? (
            <p className="text-secondary text-center py-5 mb-0">Carregando veículos...</p>
          ) : (
            <Table
              columns={colunas}
              data={veiculos}
              getRowKey={(veiculo) => veiculo.id ?? veiculo.placa}
              renderActions={(veiculo) => (
                <Button
                  label="Histórico"
                  variant="outline-primary"
                  onClick={() => setVeiculoDoHistorico(veiculo)}
                />
              )}
              onEdit={abrirEdicao}
              onDelete={setVeiculoParaExcluir}
            />
          )}
        </div>
      </section>

      <Modal
        show={modalAberto}
        title={veiculoEmEdicao ? "Editar veículo" : "Novo veículo"}
        onClose={() => setModalAberto(false)}
      >
        <VeiculoForm
          veiculo={veiculoEmEdicao}
          modelos={modelos}
          marcas={marcas}
          onSubmit={salvarVeiculo}
          onCancel={() => setModalAberto(false)}
        />
      </Modal>

      <Modal
        show={Boolean(veiculoParaExcluir)}
        title="Excluir veículo"
        confirmLabel="Excluir"
        onClose={() => setVeiculoParaExcluir(undefined)}
        onConfirm={excluirVeiculo}
      >
        <p className="mb-0">
          Quer mesmo excluir o veículo de placa <strong>{veiculoParaExcluir?.placa}</strong>?
        </p>
      </Modal>

      <Modal
        show={Boolean(veiculoDoHistorico)}
        title={`Manutenções de ${veiculoDoHistorico?.placa ?? "veículo"}`}
        onClose={() => setVeiculoDoHistorico(undefined)}
      >
        {(() => {
          const historico = manutencoes.filter((item) => item.veiculoId === veiculoDoHistorico?.id);
          if (historico.length === 0) {
            return <p className="text-secondary mb-0">Este veículo ainda não tem manutenções registradas.</p>;
          }
          return (
            <Table
              columns={[
                { key: "data", title: "Data" },
                {
                  key: "tipoServico",
                  title: "Serviço",
                  render: (manutencao) => tipoServicoManutencaoFormatado[manutencao.tipoServico ?? "OUTRO"],
                },
                { key: "descricao", title: "Detalhes", render: (manutencao) => manutencao.descricao || "—" },
                { key: "valor", title: "Valor", render: (manutencao) => formatadorMoeda.format(manutencao.valor) },
              ]}
              data={historico}
              getRowKey={(manutencao) => manutencao.id ?? `${manutencao.veiculoId}-${manutencao.data}`}
            />
          );
        })()}
      </Modal>
    </div>
  );
}
