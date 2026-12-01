import { useEffect, useState } from "react";
import { AlertMessage } from "../../components/AlertMessage";
import { Button } from "../../components/Button";
import { Modal } from "../../components/Modal";
import { Table, type TableColumn } from "../../components/Table";
import type { Categoria } from "../../models/Categoria";
import type { Modelo } from "../../models/Modelo";
import { categoriaService } from "../../service/categoriaService";
import { modeloService } from "../../service/modeloService";
import { existeRegistroVinculado } from "../../utils/regrasCadastro";
import { CategoriaForm, type DadosCategoria } from "./CategoriaForm";

type Aviso = { tipo: "success" | "danger" | "warning" | "info"; texto: string };

const formatadorMoeda = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

const colunas: TableColumn<Categoria>[] = [
  { key: "nome", title: "Categoria" },
  {
    key: "valorLocacao",
    title: "Valor da diária",
    render: (categoria) => formatadorMoeda.format(categoria.valorLocacao),
  },
];

export function CategoriaList() {
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [modalAberto, setModalAberto] = useState(false);
  const [categoriaEmEdicao, setCategoriaEmEdicao] = useState<Categoria | undefined>();
  const [categoriaParaExcluir, setCategoriaParaExcluir] = useState<Categoria | undefined>();
  const [aviso, setAviso] = useState<Aviso | undefined>();

  async function carregarCategorias() {
    setCarregando(true);
    try {
      const registros = await categoriaService.listar();
      setCategorias(registros);
    } catch {
      setAviso({
        tipo: "danger",
        texto: "Não foi possível carregar as categorias. Confira se o JSON Server está iniciado.",
      });
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    void carregarCategorias();
  }, []);

  function abrirNovoCadastro() {
    setCategoriaEmEdicao(undefined);
    setModalAberto(true);
  }

  function abrirEdicao(categoria: Categoria) {
    setCategoriaEmEdicao(categoria);
    setModalAberto(true);
  }

  async function salvarCategoria(dados: DadosCategoria) {
    try {
      if (categoriaEmEdicao?.id) {
        await categoriaService.atualizar(categoriaEmEdicao.id, dados);
        setAviso({ tipo: "success", texto: "Categoria atualizada." });
      } else {
        await categoriaService.criar(dados);
        setAviso({ tipo: "success", texto: "Categoria cadastrada." });
      }
      await carregarCategorias();
    } catch {
      setAviso({ tipo: "danger", texto: "Não foi possível salvar a categoria. Tente novamente." });
      throw new Error("Falha ao salvar categoria");
    }
  }

  async function excluirCategoria() {
    const categoria = categoriaParaExcluir;
    if (!categoria?.id) return;

    try {
      const modelos: Modelo[] = await modeloService.listar();
      const possuiModelos = existeRegistroVinculado(modelos, (modelo) => modelo.categoriaId === categoria.id);

      if (possuiModelos) {
        setAviso({
          tipo: "warning",
          texto: "Esta categoria tem modelos vinculados e não pode ser excluída.",
        });
        setCategoriaParaExcluir(undefined);
        return;
      }

      await categoriaService.excluir(categoria.id);
      setAviso({ tipo: "success", texto: "Categoria excluída." });
      setCategoriaParaExcluir(undefined);
      await carregarCategorias();
    } catch {
      setAviso({
        tipo: "danger",
        texto: "Não foi possível excluir a categoria. Tente novamente.",
      });
    }
  }

  return (
    <div className="container py-5">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
        <div>
          <p className="text-primary text-uppercase small fw-semibold mb-1">Cadastro básico</p>
          <h1 className="h2 mb-0">Categorias</h1>
        </div>
        <Button label="Nova categoria" onClick={abrirNovoCadastro} />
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
            <p className="text-secondary text-center py-5 mb-0">Carregando categorias...</p>
          ) : (
            <Table
              columns={colunas}
              data={categorias}
              getRowKey={(categoria) => categoria.id ?? categoria.nome}
              onEdit={abrirEdicao}
              onDelete={setCategoriaParaExcluir}
            />
          )}
        </div>
      </section>

      <Modal
        show={modalAberto}
        title={categoriaEmEdicao ? "Editar categoria" : "Nova categoria"}
        onClose={() => setModalAberto(false)}
      >
        <CategoriaForm
          categoria={categoriaEmEdicao}
          onSubmit={salvarCategoria}
          onCancel={() => setModalAberto(false)}
        />
      </Modal>

      <Modal
        show={Boolean(categoriaParaExcluir)}
        title="Excluir categoria"
        confirmLabel="Excluir"
        onClose={() => setCategoriaParaExcluir(undefined)}
        onConfirm={excluirCategoria}
      >
        <p className="mb-0">
          Quer mesmo excluir <strong>{categoriaParaExcluir?.nome}</strong>?
        </p>
      </Modal>
    </div>
  );
}
