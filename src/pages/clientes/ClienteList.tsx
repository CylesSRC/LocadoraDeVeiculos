import { useEffect, useState } from "react";
import { AlertMessage } from "../../components/AlertMessage";
import { Button } from "../../components/Button";
import { Modal } from "../../components/Modal";
import { Table, type TableColumn } from "../../components/Table";
import type { Cliente } from "../../models/Cliente";
import type { Locacao } from "../../models/Locacao";
import { clienteService } from "../../service/clienteService";
import { locacaoService } from "../../service/locacaoService";
import {
  existeIdentificadorDuplicado,
  existeRegistroVinculado,
  normalizarCnh,
  normalizarCpf,
} from "../../utils/regrasCadastro";
import { ClienteForm, type DadosCliente } from "./ClienteForm";

type Aviso = { tipo: "success" | "danger" | "warning" | "info"; texto: string };

function cpfFormatado(cpf: string) {
  const numeros = cpf.replace(/\D/g, "");
  if (numeros.length !== 11) return cpf;
  return `${numeros.slice(0, 3)}.${numeros.slice(3, 6)}.${numeros.slice(6, 9)}-${numeros.slice(9)}`;
}

function dataHojeIso() {
  const hoje = new Date();
  const ano = hoje.getFullYear();
  const mes = String(hoje.getMonth() + 1).padStart(2, "0");
  const dia = String(hoje.getDate()).padStart(2, "0");
  return `${ano}-${mes}-${dia}`;
}

function dataBr(data: string) {
  const [ano, mes, dia] = data.split("-");
  return ano && mes && dia ? `${dia}/${mes}/${ano}` : data;
}

export function ClienteList() {
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [modalAberto, setModalAberto] = useState(false);
  const [clienteEmEdicao, setClienteEmEdicao] = useState<Cliente | undefined>();
  const [clienteParaExcluir, setClienteParaExcluir] = useState<Cliente | undefined>();
  const [aviso, setAviso] = useState<Aviso | undefined>();

  const colunas: TableColumn<Cliente>[] = [
    { key: "nome", title: "Cliente" },
    { key: "cpf", title: "CPF", render: (cliente) => cpfFormatado(cliente.cpf) },
    { key: "cnh", title: "CNH" },
    {
      key: "validadeCnh",
      title: "Validade da CNH",
      render: (cliente) => {
        const vencida = cliente.validadeCnh < dataHojeIso();
        const texto = vencida ? "Vencida" : "Válida";
        const classe = vencida ? "text-bg-danger" : "text-bg-success";
        return (
          <span>
            {dataBr(cliente.validadeCnh)} <span className={`badge ${classe}`}>{texto}</span>
          </span>
        );
      },
    },
    { key: "telefone", title: "Telefone" },
    { key: "email", title: "E-mail" },
  ];

  async function carregarDados() {
    setCarregando(true);
    try {
      const listaClientes = await clienteService.listar();
      setClientes(listaClientes);
    } catch {
      setAviso({
        tipo: "danger",
        texto: "Não foi possível carregar os clientes. Confira se o JSON Server está iniciado.",
      });
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    void carregarDados();
  }, []);

  function abrirNovoCadastro() {
    setClienteEmEdicao(undefined);
    setModalAberto(true);
  }

  function abrirEdicao(cliente: Cliente) {
    setClienteEmEdicao(cliente);
    setModalAberto(true);
  }

  async function salvarCliente(dados: DadosCliente) {
    if (existeIdentificadorDuplicado(
      clientes,
      clienteEmEdicao?.id,
      dados.cpf,
      (cliente) => cliente.cpf,
      normalizarCpf,
    )) {
      setAviso({ tipo: "warning", texto: "Já existe um cliente cadastrado com este CPF." });
      throw new Error("CPF já cadastrado");
    }
    if (existeIdentificadorDuplicado(
      clientes,
      clienteEmEdicao?.id,
      dados.cnh,
      (cliente) => cliente.cnh,
      normalizarCnh,
    )) {
      setAviso({ tipo: "warning", texto: "Já existe um cliente cadastrado com esta CNH." });
      throw new Error("CNH já cadastrada");
    }

    try {
      if (clienteEmEdicao?.id) {
        await clienteService.atualizar(clienteEmEdicao.id, dados);
        setAviso({ tipo: "success", texto: "Cliente atualizado." });
      } else {
        await clienteService.criar(dados);
        setAviso({ tipo: "success", texto: "Cliente cadastrado." });
      }
      await carregarDados();
    } catch {
      setAviso({ tipo: "danger", texto: "Não foi possível salvar o cliente. Tente novamente." });
      throw new Error("Falha ao salvar cliente");
    }
  }

  async function excluirCliente() {
    const cliente = clienteParaExcluir;
    if (!cliente?.id) return;

    try {
      const todasLocacoes: Locacao[] = await locacaoService.listar();
      const possuiLocacoes = existeRegistroVinculado(
        todasLocacoes,
        (locacao) => locacao.clienteId === cliente.id,
      );

      if (possuiLocacoes) {
        setAviso({
          tipo: "warning",
          texto: "Este cliente tem locações vinculadas e não pode ser excluído.",
        });
        setClienteParaExcluir(undefined);
        return;
      }

      await clienteService.excluir(cliente.id);
      setAviso({ tipo: "success", texto: "Cliente excluído." });
      setClienteParaExcluir(undefined);
      await carregarDados();
    } catch {
      setAviso({ tipo: "danger", texto: "Não foi possível excluir o cliente. Tente novamente." });
    }
  }

  return (
    <div className="container py-5">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
        <div>
          <p className="text-primary text-uppercase small fw-semibold mb-1">Cadastro básico</p>
          <h1 className="h2 mb-0">Clientes</h1>
        </div>
        <Button label="Novo cliente" onClick={abrirNovoCadastro} />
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
            <p className="text-secondary text-center py-5 mb-0">Carregando clientes...</p>
          ) : (
            <Table
              columns={colunas}
              data={clientes}
              getRowKey={(cliente) => cliente.id ?? cliente.cpf}
              onEdit={abrirEdicao}
              onDelete={setClienteParaExcluir}
            />
          )}
        </div>
      </section>

      <Modal
        show={modalAberto}
        title={clienteEmEdicao ? "Editar cliente" : "Novo cliente"}
        onClose={() => setModalAberto(false)}
      >
        <ClienteForm
          cliente={clienteEmEdicao}
          onSubmit={salvarCliente}
          onCancel={() => setModalAberto(false)}
        />
      </Modal>

      <Modal
        show={Boolean(clienteParaExcluir)}
        title="Excluir cliente"
        confirmLabel="Excluir"
        onClose={() => setClienteParaExcluir(undefined)}
        onConfirm={excluirCliente}
      >
        <p className="mb-0">
          Quer mesmo excluir <strong>{clienteParaExcluir?.nome}</strong>?
        </p>
      </Modal>
    </div>
  );
}
