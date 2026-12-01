import { useEffect, useState } from "react";
import { AlertMessage } from "../../components/AlertMessage";
import { Button } from "../../components/Button";
import { Modal } from "../../components/Modal";
import { Table, type TableColumn } from "../../components/Table";
import type { Marca } from "../../models/Marca";
import type { Modelo } from "../../models/Modelo";
import { marcaService } from "../../service/marcaService";
import { modeloService } from "../../service/modeloService";
import { existeRegistroVinculado } from "../../utils/regrasCadastro";
import { MarcaForm, type DadosMarca } from "./MarcaForm";

type Aviso = { tipo: "success" | "danger" | "warning" | "info"; texto: string };

const colunas: TableColumn<Marca>[] = [{ key: "nome", title: "Nome" }];

export function MarcaList() {
  const [marcas, setMarcas] = useState<Marca[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [modalAberto, setModalAberto] = useState(false);
  const [marcaEmEdicao, setMarcaEmEdicao] = useState<Marca | undefined>();
  const [marcaParaExcluir, setMarcaParaExcluir] = useState<Marca | undefined>();
  const [aviso, setAviso] = useState<Aviso | undefined>();

  async function carregarMarcas() {
    setCarregando(true);
    try {
      const registros = await marcaService.listar();
      setMarcas(registros);
    } catch {
      setAviso({ tipo: "danger", texto: "Não foi possível carregar as marcas. Confira se o JSON Server está iniciado." });
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    void carregarMarcas();
  }, []);

  function abrirNovoCadastro() {
    setMarcaEmEdicao(undefined);
    setModalAberto(true);
  }

  function abrirEdicao(marca: Marca) {
    setMarcaEmEdicao(marca);
    setModalAberto(true);
  }

  async function salvarMarca(dados: DadosMarca) {
    try {
      if (marcaEmEdicao?.id) {
        await marcaService.atualizar(marcaEmEdicao.id, dados);
        setAviso({ tipo: "success", texto: "Marca atualizada." });
      } else {
        await marcaService.criar(dados);
        setAviso({ tipo: "success", texto: "Marca cadastrada." });
      }
      await carregarMarcas();
    } catch {
      setAviso({ tipo: "danger", texto: "Não foi possível salvar a marca. Tente novamente." });
      throw new Error("Falha ao salvar marca");
    }
  }

  async function excluirMarca() {
    const marca = marcaParaExcluir;
    if (!marca?.id) return;

    try {
      const modelos: Modelo[] = await modeloService.listar();
      const possuiModelos = existeRegistroVinculado(modelos, (modelo) => modelo.marcaId === marca.id);

      if (possuiModelos) {
        setAviso({
          tipo: "warning",
          texto: "Esta marca tem modelos vinculados e não pode ser excluída.",
        });
        setMarcaParaExcluir(undefined);
        return;
      }

      await marcaService.excluir(marca.id);
      setAviso({ tipo: "success", texto: "Marca excluída." });
      setMarcaParaExcluir(undefined);
      await carregarMarcas();
    } catch {
      setAviso({ tipo: "danger", texto: "Não foi possível excluir a marca. Tente novamente." });
    }
  }

  return (
    <div className="container py-5">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
        <div>
          <p className="text-primary text-uppercase small fw-semibold mb-1">Cadastro básico</p>
          <h1 className="h2 mb-0">Marcas</h1>
        </div>
        <Button label="Nova marca" onClick={abrirNovoCadastro} />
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
            <p className="text-secondary text-center py-5 mb-0">Carregando marcas...</p>
          ) : (
            <Table
              columns={colunas}
              data={marcas}
              getRowKey={(marca) => marca.id ?? marca.nome}
              onEdit={abrirEdicao}
              onDelete={setMarcaParaExcluir}
            />
          )}
        </div>
      </section>

      <Modal
        show={modalAberto}
        title={marcaEmEdicao ? "Editar marca" : "Nova marca"}
        onClose={() => setModalAberto(false)}
      >
        <MarcaForm
          marca={marcaEmEdicao}
          onSubmit={salvarMarca}
          onCancel={() => setModalAberto(false)}
        />
      </Modal>

      <Modal
        show={Boolean(marcaParaExcluir)}
        title="Excluir marca"
        confirmLabel="Excluir"
        onClose={() => setMarcaParaExcluir(undefined)}
        onConfirm={excluirMarca}
      >
        <p className="mb-0">
          Quer mesmo excluir <strong>{marcaParaExcluir?.nome}</strong>?
        </p>
      </Modal>
    </div>
  );
}
