import { useEffect, useState } from "react";
import { AlertMessage } from "../../components/AlertMessage";
import { Button } from "../../components/Button";
import { Modal } from "../../components/Modal";
import { Table, type TableColumn } from "../../components/Table";
import type { Categoria } from "../../models/Categoria";
import type { Marca } from "../../models/Marca";
import type { Modelo } from "../../models/Modelo";
import type { Veiculo } from "../../models/Veiculo";
import { categoriaService } from "../../service/categoriaService";
import { marcaService } from "../../service/marcaService";
import { modeloService } from "../../service/modeloService";
import { veiculoService } from "../../service/veiculoService";
import { existeRegistroVinculado } from "../../utils/regrasCadastro";
import { ModeloForm, type DadosModelo } from "./ModeloForm";

type Aviso = { tipo: "success" | "danger" | "warning" | "info"; texto: string };

const formatadorMoeda = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

export function ModeloList() {
  const [modelos, setModelos] = useState<Modelo[]>([]);
  const [marcas, setMarcas] = useState<Marca[]>([]);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [modalAberto, setModalAberto] = useState(false);
  const [modeloEmEdicao, setModeloEmEdicao] = useState<Modelo | undefined>();
  const [modeloParaExcluir, setModeloParaExcluir] = useState<Modelo | undefined>();
  const [aviso, setAviso] = useState<Aviso | undefined>();

  const colunas: TableColumn<Modelo>[] = [
    { key: "nome", title: "Modelo" },
    { key: "ano", title: "Ano" },
    {
      key: "marcaId",
      title: "Marca",
      render: (modelo) => marcas.find((marca) => marca.id === modelo.marcaId)?.nome ?? "Não encontrada",
    },
    {
      key: "categoriaId",
      title: "Categoria",
      render: (modelo) => categorias.find((categoria) => categoria.id === modelo.categoriaId)?.nome ?? "Não encontrada",
    },
    {
      key: "categoriaId",
      title: "Diária",
      render: (modelo) => {
        const categoria = categorias.find((item) => item.id === modelo.categoriaId);
        return categoria ? formatadorMoeda.format(categoria.valorLocacao) : "Não definida";
      },
    },
  ];

  async function carregarDados() {
    setCarregando(true);
    try {
      const [listaModelos, listaMarcas, listaCategorias] = await Promise.all([
        modeloService.listar(),
        marcaService.listar(),
        categoriaService.listar(),
      ]);
      setModelos(listaModelos);
      setMarcas(listaMarcas);
      setCategorias(listaCategorias);
    } catch {
      setAviso({
        tipo: "danger",
        texto: "Não foi possível carregar os modelos e seus cadastros relacionados. Confira se o JSON Server está iniciado.",
      });
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    void carregarDados();
  }, []);

  function abrirNovoCadastro() {
    setModeloEmEdicao(undefined);
    setModalAberto(true);
  }

  function abrirEdicao(modelo: Modelo) {
    setModeloEmEdicao(modelo);
    setModalAberto(true);
  }

  async function salvarModelo(dados: DadosModelo) {
    try {
      if (modeloEmEdicao?.id) {
        await modeloService.atualizar(modeloEmEdicao.id, dados);
        setAviso({ tipo: "success", texto: "Modelo atualizado." });
      } else {
        await modeloService.criar(dados);
        setAviso({ tipo: "success", texto: "Modelo cadastrado." });
      }
      await carregarDados();
    } catch {
      setAviso({ tipo: "danger", texto: "Não foi possível salvar o modelo. Tente novamente." });
      throw new Error("Falha ao salvar modelo");
    }
  }

  async function excluirModelo() {
    const modelo = modeloParaExcluir;
    if (!modelo?.id) return;

    try {
      const veiculos: Veiculo[] = await veiculoService.listar();
      const possuiVeiculos = existeRegistroVinculado(veiculos, (veiculo) => veiculo.modeloId === modelo.id);

      if (possuiVeiculos) {
        setAviso({
          tipo: "warning",
          texto: "Este modelo tem veículos vinculados e não pode ser excluído.",
        });
        setModeloParaExcluir(undefined);
        return;
      }

      await modeloService.excluir(modelo.id);
      setAviso({ tipo: "success", texto: "Modelo excluído." });
      setModeloParaExcluir(undefined);
      await carregarDados();
    } catch {
      setAviso({ tipo: "danger", texto: "Não foi possível excluir o modelo. Tente novamente." });
    }
  }

  return (
    <div className="container py-5">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
        <div>
          <p className="text-primary text-uppercase small fw-semibold mb-1">Cadastro básico</p>
          <h1 className="h2 mb-0">Modelos</h1>
        </div>
        <Button label="Novo modelo" onClick={abrirNovoCadastro} />
      </div>

      {aviso && (
        <AlertMessage
          type={aviso.tipo}
          message={aviso.texto}
          onClose={() => setAviso(undefined)}
        />
      )}

      <section className="card shadow-sm">
        <div className="card-body p-0">
          {carregando ? (
            <p className="text-secondary text-center py-5 mb-0">Carregando modelos...</p>
          ) : (
            <Table
              columns={colunas}
              data={modelos}
              getRowKey={(modelo) => modelo.id ?? `${modelo.nome}-${modelo.ano}`}
              onEdit={abrirEdicao}
              onDelete={setModeloParaExcluir}
            />
          )}
        </div>
      </section>

      <Modal
        show={modalAberto}
        title={modeloEmEdicao ? "Editar modelo" : "Novo modelo"}
        onClose={() => setModalAberto(false)}
      >
        <ModeloForm
          modelo={modeloEmEdicao}
          marcas={marcas}
          categorias={categorias}
          onSubmit={salvarModelo}
          onCancel={() => setModalAberto(false)}
        />
      </Modal>

      <Modal
        show={Boolean(modeloParaExcluir)}
        title="Excluir modelo"
        confirmLabel="Excluir"
        onClose={() => setModeloParaExcluir(undefined)}
        onConfirm={excluirModelo}
      >
        <p className="mb-0">
          Quer mesmo excluir <strong>{modeloParaExcluir?.nome}</strong>?
        </p>
      </Modal>
    </div>
  );
}
