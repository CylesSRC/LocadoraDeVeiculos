import { useEffect, useState } from "react";
import { AlertMessage } from "../../components/AlertMessage";
import { Button } from "../../components/Button";
import { Modal } from "../../components/Modal";
import { Table, type TableColumn } from "../../components/Table";
import type { Manutencao } from "../../models/Manutencao";
import type { Modelo } from "../../models/Modelo";
import type { Veiculo } from "../../models/Veiculo";
import { manutencaoService } from "../../services/manutencaoService";
import { modeloService } from "../../services/modeloService";
import { veiculoService } from "../../services/veiculoService";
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

export function ManutencaoList() {
  const [manutencoes, setManutencoes] = useState<Manutencao[]>([]);
  const [veiculos, setVeiculos] = useState<Veiculo[]>([]);
  const [modelos, setModelos] = useState<Modelo[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [modalAberto, setModalAberto] = useState(false);
  const [manutencaoEmEdicao, setManutencaoEmEdicao] = useState<Manutencao | undefined>();
  const [manutencaoParaExcluir, setManutencaoParaExcluir] = useState<Manutencao | undefined>();
  const [aviso, setAviso] = useState<Aviso | undefined>();

  const colunas: TableColumn<Manutencao>[] = [
    {
      key: "data",
      title: "Data",
      render: (manutencao) => formatarData(manutencao.data),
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
    { key: "descricao", title: "Serviço" },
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
        await manutencaoService.atualizar(manutencaoEmEdicao.id, dados);
        setAviso({ tipo: "success", texto: "Manutenção atualizada." });
      } else {
        await manutencaoService.criar(dados);
        setAviso({ tipo: "success", texto: "Manutenção registrada." });
      }
      await carregarDados();
    } catch {
      setAviso({ tipo: "danger", texto: "Não foi possível salvar a manutenção. Tente novamente." });
      throw new Error("Falha ao salvar manutenção");
    }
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
        <Button label="Registrar manutenção" onClick={abrirNovoCadastro} disabled={veiculos.length === 0} />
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

      <section className="card shadow-sm">
        <div className="card-body p-0">
          {carregando ? (
            <p className="text-secondary text-center py-5 mb-0">Carregando histórico...</p>
          ) : (
            <Table
              columns={colunas}
              data={manutencoes}
              getRowKey={(manutencao) => manutencao.id ?? `${manutencao.veiculoId}-${manutencao.data}`}
              onEdit={abrirEdicao}
              onDelete={setManutencaoParaExcluir}
            />
          )}
        </div>
      </section>

      <Modal
        show={modalAberto}
        title={manutencaoEmEdicao ? "Editar manutenção" : "Registrar manutenção"}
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
