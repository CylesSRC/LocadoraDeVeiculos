import { useEffect, useState } from "react";
import { AlertMessage } from "../../components/AlertMessage";
import { Button } from "../../components/Button";
import { Input } from "../../components/Input";
import { Modal } from "../../components/Modal";
import { Select } from "../../components/Select";
import { Table, type TableColumn } from "../../components/Table";
import type { Locacao } from "../../models/Locacao";
import {
  tipoServicoManutencaoFormatado,
  type Manutencao,
  type SituacaoManutencao,
} from "../../models/Manutencao";
import type { Modelo } from "../../models/Modelo";
import type { Veiculo } from "../../models/Veiculo";
import { locacaoService } from "../../service/locacaoService";
import { manutencaoService } from "../../service/manutencaoService";
import { modeloService } from "../../service/modeloService";
import { veiculoService } from "../../service/veiculoService";
import { ManutencaoForm, type DadosManutencao } from "./ManutencaoForm";

type Aviso = { tipo: "success" | "danger" | "warning" | "info"; texto: string };

const formatadorMoeda = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

function formatarData(data: string) {
  const [ano, mes, dia] = data.split("-");
  return ano && mes && dia ? `${dia}/${mes}/${ano}` : data;
}

function situacaoDaManutencao(manutencao: Manutencao): SituacaoManutencao {
  return manutencao.situacao ?? "CONCLUIDA";
}

function dataLocalHoje() {
  const hoje = new Date();
  return `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, "0")}-${String(hoje.getDate()).padStart(2, "0")}`;
}

function normalizarBusca(valor: string) {
  return valor.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("pt-BR");
}

export function ManutencaoList() {
  const [manutencoes, setManutencoes] = useState<Manutencao[]>([]);
  const [veiculos, setVeiculos] = useState<Veiculo[]>([]);
  const [modelos, setModelos] = useState<Modelo[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [modalAberto, setModalAberto] = useState(false);
  const [manutencaoEmEdicao, setManutencaoEmEdicao] = useState<Manutencao | undefined>();
  const [manutencaoParaExcluir, setManutencaoParaExcluir] = useState<Manutencao | undefined>();
  const [concluindoManutencaoId, setConcluindoManutencaoId] = useState("");
  const [busca, setBusca] = useState("");
  const [filtroTipoServico, setFiltroTipoServico] = useState("");
  const [filtroSituacao, setFiltroSituacao] = useState("");
  const [aviso, setAviso] = useState<Aviso | undefined>();

  const termoBusca = normalizarBusca(busca.trim());
  const manutencoesFiltradas = manutencoes.filter((manutencao) => {
    const veiculo = veiculos.find((item) => item.id === manutencao.veiculoId);
    const tipoServico = manutencao.tipoServico ?? "OUTRO";
    const textoPesquisavel = normalizarBusca([
      veiculo?.placa ?? "",
      manutencao.descricao,
      tipoServicoManutencaoFormatado[tipoServico],
    ].join(" "));
    const correspondeBusca = !termoBusca || textoPesquisavel.includes(termoBusca);
    const correspondeTipo = !filtroTipoServico || tipoServico === filtroTipoServico;
    const correspondeSituacao = !filtroSituacao || situacaoDaManutencao(manutencao) === filtroSituacao;

    return correspondeBusca && correspondeTipo && correspondeSituacao;
  });

  const colunas: TableColumn<Manutencao>[] = [
    {
      key: "data",
      title: "Data",
      render: (manutencao) => formatarData(manutencao.data),
    },
    {
      key: "dataConclusao",
      title: "Conclusão",
      render: (manutencao) => situacaoDaManutencao(manutencao) === "CONCLUIDA"
        ? formatarData(manutencao.dataConclusao ?? manutencao.data)
        : "—",
    },
    {
      key: "veiculoId",
      title: "Veículo",
      render: (manutencao) => {
        const veiculo = veiculos.find((item) => item.id === manutencao.veiculoId);
        const modelo = modelos.find((item) => item.id === veiculo?.modeloId);
        if (!veiculo) return "Veículo não encontrado";
        return `${veiculo.placa}${modelo ? ` · ${modelo.nome}` : ""}`;
      },
    },
    {
      key: "tipoServico",
      title: "Serviço",
      render: (manutencao) => tipoServicoManutencaoFormatado[manutencao.tipoServico ?? "OUTRO"],
    },
    {
      key: "descricao",
      title: "Detalhes",
      render: (manutencao) => manutencao.descricao || "—",
    },
    {
      key: "situacao",
      title: "Situação",
      render: (manutencao) => (
        <span className={`badge ${situacaoDaManutencao(manutencao) === "EM_ANDAMENTO" ? "text-bg-warning" : "text-bg-success"}`}>
          {situacaoDaManutencao(manutencao) === "EM_ANDAMENTO" ? "Em andamento" : "Concluída"}
        </span>
      ),
    },
    {
      key: "valor",
      title: "Valor",
      render: (manutencao) => formatadorMoeda.format(manutencao.valor),
    },
  ];

  async function carregarDados() {
    setCarregando(true);
    try {
      const [listaManutencoes, listaVeiculos, listaModelos] = await Promise.all([
        manutencaoService.listar(),
        veiculoService.listar(),
        modeloService.listar(),
      ]);
      setManutencoes(listaManutencoes);
      setVeiculos(listaVeiculos);
      setModelos(listaModelos);
    } catch {
      setAviso({
        tipo: "danger",
        texto: "Não foi possível carregar as manutenções. Confira se o JSON Server está iniciado.",
      });
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    void carregarDados();
  }, []);

  function abrirNovoCadastro() {
    setManutencaoEmEdicao(undefined);
    setModalAberto(true);
  }

  function abrirEdicao(manutencao: Manutencao) {
    setManutencaoEmEdicao(manutencao);
    setModalAberto(true);
  }

  async function salvarManutencao(dados: DadosManutencao) {
    try {
      if (manutencaoEmEdicao?.id) {
        if (dados.situacao !== situacaoDaManutencao(manutencaoEmEdicao)) {
          throw new Error("A situação da manutenção deve ser alterada pelos botões da lista.");
        }
        await manutencaoService.atualizar(manutencaoEmEdicao.id, dados);
        setAviso({ tipo: "success", texto: "Manutenção atualizada." });
      } else if (dados.situacao === "EM_ANDAMENTO") {
        const [veiculo, locacoes, manutencoesAtuais] = await Promise.all([
          veiculoService.buscarPorId(dados.veiculoId),
          locacaoService.listar(),
          manutencaoService.listar(),
        ]);
        if (!veiculo.id) throw new Error("Não foi possível identificar o veículo selecionado.");

        const possuiLocacaoAberta = locacoes.some(
          (locacao: Locacao) => locacao.veiculoId === dados.veiculoId && locacao.status === "ABERTA",
        );
        if (possuiLocacaoAberta) {
          throw new Error("Encerre a locação aberta antes de iniciar uma manutenção neste veículo.");
        }

        const possuiManutencaoAtiva = manutencoesAtuais.some(
          (item) => item.veiculoId === dados.veiculoId && situacaoDaManutencao(item) === "EM_ANDAMENTO",
        );
        if (possuiManutencaoAtiva) {
          throw new Error("Este veículo já tem uma manutenção em andamento.");
        }

        const manutencaoCriada = await manutencaoService.criar(dados);
        try {
          await veiculoService.atualizar(veiculo.id, {
            chassi: veiculo.chassi,
            placa: veiculo.placa,
            anoFabricacao: veiculo.anoFabricacao,
            cor: veiculo.cor,
            kmRodado: veiculo.kmRodado,
            modeloId: veiculo.modeloId,
            situacao: "EM_MANUTENCAO",
          });
        } catch {
          if (manutencaoCriada.id) {
            try {
              await manutencaoService.excluir(manutencaoCriada.id);
            } catch {
              throw new Error("Não foi possível atualizar o veículo e desfazer o registro da manutenção. Confira os dois registros.");
            }
          }
          throw new Error("Não foi possível atualizar a situação do veículo. O registro da manutenção foi desfeito.");
        }
        setAviso({ tipo: "success", texto: "Manutenção iniciada. O veículo ficou indisponível para locação." });
      } else {
        await manutencaoService.criar(dados);
        setAviso({ tipo: "success", texto: "Serviço concluído registrado no histórico." });
      }
      await carregarDados();
    } catch (erro) {
      const texto = erro instanceof Error ? erro.message : "Não foi possível salvar a manutenção.";
      setAviso({ tipo: "danger", texto });
      throw new Error(texto);
    }
  }

  async function concluirManutencao(manutencao: Manutencao) {
    if (!manutencao.id || situacaoDaManutencao(manutencao) !== "EM_ANDAMENTO") return;
    setConcluindoManutencaoId(manutencao.id);

    try {
      const [manutencaoAtual, manutencoesAtuais, locacoes] = await Promise.all([
        manutencaoService.buscarPorId(manutencao.id),
        manutencaoService.listar(),
        locacaoService.listar(),
      ]);
      if (situacaoDaManutencao(manutencaoAtual) !== "EM_ANDAMENTO") {
        throw new Error("Esta manutenção já foi concluída.");
      }
      if (manutencaoAtual.data > dataLocalHoje()) {
        throw new Error("A data de conclusão não pode ser anterior ao início da manutenção.");
      }

      const possuiLocacaoAberta = locacoes.some(
        (locacao) => locacao.veiculoId === manutencaoAtual.veiculoId && locacao.status === "ABERTA",
      );
      if (possuiLocacaoAberta) {
        throw new Error("O veículo tem uma locação aberta. Encerre a locação antes de concluir a manutenção.");
      }

      const veiculo = await veiculoService.buscarPorId(manutencaoAtual.veiculoId);
      if (!veiculo.id) throw new Error("Não foi possível identificar o veículo desta manutenção.");
      const outraManutencaoAtiva = manutencoesAtuais.some(
        (item) => item.id !== manutencaoAtual.id
          && item.veiculoId === manutencaoAtual.veiculoId
          && situacaoDaManutencao(item) === "EM_ANDAMENTO",
      );
      const situacaoVeiculo = outraManutencaoAtiva ? "EM_MANUTENCAO" : "DISPONIVEL";

      await veiculoService.atualizar(veiculo.id, {
        chassi: veiculo.chassi,
        placa: veiculo.placa,
        anoFabricacao: veiculo.anoFabricacao,
        cor: veiculo.cor,
        kmRodado: veiculo.kmRodado,
        modeloId: veiculo.modeloId,
        situacao: situacaoVeiculo,
      });

      try {
        await manutencaoService.atualizar(manutencao.id, {
          ...manutencaoAtual,
          situacao: "CONCLUIDA",
          dataConclusao: dataLocalHoje(),
        });
      } catch {
        try {
          await veiculoService.atualizar(veiculo.id, {
            chassi: veiculo.chassi,
            placa: veiculo.placa,
            anoFabricacao: veiculo.anoFabricacao,
            cor: veiculo.cor,
            kmRodado: veiculo.kmRodado,
            modeloId: veiculo.modeloId,
            situacao: veiculo.situacao,
          });
        } catch {
          throw new Error("Não foi possível concluir o registro nem restaurar a situação do veículo. Confira os dois registros.");
        }
        throw new Error("Não foi possível concluir o registro. A situação original do veículo foi restaurada.");
      }

      setAviso({ tipo: "success", texto: "Manutenção concluída. O veículo voltou a ficar disponível para locação." });
      await carregarDados();
    } catch (erro) {
      const texto = erro instanceof Error ? erro.message : "Não foi possível concluir a manutenção.";
      setAviso({ tipo: "danger", texto });
    } finally {
      setConcluindoManutencaoId("");
    }
  }

  function solicitarExclusao(manutencao: Manutencao) {
    if (situacaoDaManutencao(manutencao) === "EM_ANDAMENTO") {
      setAviso({ tipo: "warning", texto: "Conclua a manutenção antes de excluir o registro." });
      return;
    }
    setManutencaoParaExcluir(manutencao);
  }

  async function excluirManutencao() {
    const manutencao = manutencaoParaExcluir;
    if (!manutencao?.id) return;

    try {
      await manutencaoService.excluir(manutencao.id);
      setAviso({ tipo: "success", texto: "Registro de manutenção excluído." });
      setManutencaoParaExcluir(undefined);
      await carregarDados();
    } catch {
      setAviso({ tipo: "danger", texto: "Não foi possível excluir o registro. Tente novamente." });
    }
  }

  return (
    <div className="container py-5">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
        <div>
          <p className="text-primary text-uppercase small fw-semibold mb-1">Frota</p>
          <h1 className="h2 mb-0">Manutenções</h1>
        </div>
        <Button label="Iniciar manutenção" onClick={abrirNovoCadastro} disabled={veiculos.length === 0} />
      </div>

      {aviso && (
        <AlertMessage
          type={aviso.tipo}
          message={aviso.texto}
          onClose={() => setAviso(undefined)}
        />
      )}

      {veiculos.length === 0 && !carregando && (
        <AlertMessage type="info" message="Cadastre um veículo antes de registrar manutenções." />
      )}

      <section className="card shadow-sm mb-3">
        <div className="card-body">
          <div className="row g-3 align-items-end">
            <div className="col-12 col-lg-6">
              <Input
                label="Buscar por placa ou serviço"
                name="buscaManutencao"
                value={busca}
                placeholder="Digite a placa ou um detalhe do serviço"
                onChange={setBusca}
              />
            </div>
            <div className="col-12 col-md-6 col-lg-3">
              <Select
                label="Tipo de serviço"
                name="filtroTipoManutencao"
                value={filtroTipoServico}
                options={Object.entries(tipoServicoManutencaoFormatado).map(([value, label]) => ({ value, label }))}
                placeholder="Todos os tipos"
                onChange={setFiltroTipoServico}
              />
            </div>
            <div className="col-12 col-md-6 col-lg-3">
              <Select
                label="Situação"
                name="filtroSituacaoManutencao"
                value={filtroSituacao}
                options={[
                  { value: "EM_ANDAMENTO", label: "Em andamento" },
                  { value: "CONCLUIDA", label: "Concluída" },
                ]}
                placeholder="Todas as situações"
                onChange={setFiltroSituacao}
              />
            </div>
          </div>
          <div className="d-flex justify-content-end">
            <Button
              label="Limpar filtros"
              variant="outline-primary"
              disabled={!busca && !filtroTipoServico && !filtroSituacao}
              onClick={() => {
                setBusca("");
                setFiltroTipoServico("");
                setFiltroSituacao("");
              }}
            />
          </div>
        </div>
      </section>

      <section className="card shadow-sm">
        <div className="card-body p-0">
          {carregando ? (
            <p className="text-secondary text-center py-5 mb-0">Carregando histórico...</p>
          ) : manutencoesFiltradas.length === 0 ? (
            <p className="text-secondary text-center py-5 mb-0">
              {manutencoes.length === 0
                ? "Nenhuma manutenção registrada."
                : "Nenhuma manutenção corresponde aos filtros aplicados."}
            </p>
          ) : (
            <Table
              columns={colunas}
              data={manutencoesFiltradas}
              getRowKey={(manutencao) => manutencao.id ?? `${manutencao.veiculoId}-${manutencao.data}`}
              renderActions={(manutencao) => situacaoDaManutencao(manutencao) === "EM_ANDAMENTO" ? (
                <Button
                  label={concluindoManutencaoId === manutencao.id ? "Concluindo..." : "Concluir"}
                  variant="success"
                  disabled={concluindoManutencaoId !== ""}
                  onClick={() => void concluirManutencao(manutencao)}
                />
              ) : null}
              onEdit={abrirEdicao}
              onDelete={solicitarExclusao}
            />
          )}
        </div>
      </section>

      <Modal
        show={modalAberto}
        title={manutencaoEmEdicao ? "Editar manutenção" : "Iniciar manutenção"}
        onClose={() => setModalAberto(false)}
      >
        <ManutencaoForm
          manutencao={manutencaoEmEdicao}
          veiculos={veiculos}
          modelos={modelos}
          onSubmit={salvarManutencao}
          onCancel={() => setModalAberto(false)}
        />
      </Modal>

      <Modal
        show={Boolean(manutencaoParaExcluir)}
        title="Excluir registro"
        confirmLabel="Excluir"
        onClose={() => setManutencaoParaExcluir(undefined)}
        onConfirm={excluirManutencao}
      >
        <p className="mb-0">
          Quer mesmo excluir o registro <strong>{manutencaoParaExcluir?.descricao}</strong>?
        </p>
      </Modal>
    </div>
  );
}
