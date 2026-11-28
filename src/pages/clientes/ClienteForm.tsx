import { useState, type FormEvent } from "react";
import { Button } from "../../components/Button";
import { Input } from "../../components/Input";
import { TextArea } from "../../components/TextArea";
import type { Cliente } from "../../models/Cliente";

export type DadosCliente = Omit<Cliente, "id">;

interface ClienteFormProps {
  cliente?: Cliente;
  onSubmit: (dados: DadosCliente) => Promise<void>;
  onCancel: () => void;
}

export function ClienteForm({ cliente, onSubmit, onCancel }: ClienteFormProps) {
  const [nome, setNome] = useState(cliente?.nome ?? "");
  const [cpf, setCpf] = useState(cliente?.cpf ?? "");
  const [cnh, setCnh] = useState(cliente?.cnh ?? "");
  const [validadeCnh, setValidadeCnh] = useState(cliente?.validadeCnh ?? "");
  const [telefone, setTelefone] = useState(cliente?.telefone ?? "");
  const [email, setEmail] = useState(cliente?.email ?? "");
  const [endereco, setEndereco] = useState(cliente?.endereco ?? "");
  const [erros, setErros] = useState<Record<string, string>>({});
  const [salvando, setSalvando] = useState(false);

  async function enviarFormulario(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const nomeLimpo = nome.trim();
    const cpfNormalizado = cpf.replace(/\D/g, "");
    const cnhNormalizada = cnh.trim().toUpperCase().replace(/\s+/g, "");
    const telefoneNormalizado = telefone.replace(/\D/g, "");
    const emailNormalizado = email.trim().toLowerCase();
    const enderecoLimpo = endereco.trim();
    const novosErros: Record<string, string> = {};

    if (!nomeLimpo) novosErros.nome = "Informe o nome do cliente.";
    if (cpfNormalizado.length !== 11) novosErros.cpf = "Informe um CPF com 11 números.";
    if (!cnhNormalizada) novosErros.cnh = "Informe o número da CNH.";
    if (!validadeCnh) novosErros.validadeCnh = "Informe a validade da CNH.";
    if (telefoneNormalizado.length < 10) novosErros.telefone = "Informe um telefone válido.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailNormalizado)) {
      novosErros.email = "Informe um e-mail válido.";
    }
    if (!enderecoLimpo) novosErros.endereco = "Informe o endereço do cliente.";

    setErros(novosErros);
    if (Object.keys(novosErros).length > 0) return;

    setSalvando(true);
    try {
      await onSubmit({
        nome: nomeLimpo,
        cpf: cpfNormalizado,
        cnh: cnhNormalizada,
        validadeCnh,
        telefone: telefoneNormalizado,
        email: emailNormalizado,
        endereco: enderecoLimpo,
      });
      onCancel();
    } catch {
      // A página exibe a mensagem de erro da API ou de duplicidade.
    } finally {
      setSalvando(false);
    }
  }

  return (
    <form onSubmit={enviarFormulario}>
      <Input
        label="Nome completo"
        name="nome"
        value={nome}
        placeholder="Nome do cliente"
        required
        error={erros.nome}
        onChange={setNome}
      />
      <div className="row">
        <div className="col-12 col-md-6">
          <Input
            label="CPF"
            name="cpf"
            value={cpf}
            placeholder="Somente números"
            required
            error={erros.cpf}
            onChange={setCpf}
          />
        </div>
        <div className="col-12 col-md-6">
          <Input
            label="CNH"
            name="cnh"
            value={cnh}
            placeholder="Número da habilitação"
            required
            error={erros.cnh}
            onChange={setCnh}
          />
        </div>
        <div className="col-12 col-md-6">
          <Input
            label="Validade da CNH"
            name="validadeCnh"
            type="date"
            value={validadeCnh}
            required
            error={erros.validadeCnh}
            onChange={setValidadeCnh}
          />
        </div>
        <div className="col-12 col-md-6">
          <Input
            label="Telefone"
            name="telefone"
            type="tel"
            value={telefone}
            placeholder="DDD e número"
            required
            error={erros.telefone}
            onChange={setTelefone}
          />
        </div>
        <div className="col-12">
          <Input
            label="E-mail"
            name="email"
            type="email"
            value={email}
            placeholder="cliente@exemplo.com"
            required
            error={erros.email}
            onChange={setEmail}
          />
        </div>
      </div>
      <TextArea
        label="Endereço"
        name="endereco"
        value={endereco}
        rows={2}
        placeholder="Rua, número, bairro e cidade"
        error={erros.endereco}
        onChange={setEndereco}
      />
      <div className="d-flex justify-content-end gap-2">
        <Button label="Cancelar" variant="secondary" onClick={onCancel} />
        <Button
          label={salvando ? "Salvando..." : "Salvar"}
          type="submit"
          disabled={salvando}
        />
      </div>
    </form>
  );
}
