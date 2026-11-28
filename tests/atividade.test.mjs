import assert from "node:assert/strict";
import { access, readFile, readdir } from "node:fs/promises";
import { join } from "node:path";
import test from "node:test";

const raiz = process.cwd();

async function existe(caminho) {
  try {
    await access(join(raiz, caminho));
    return true;
  } catch {
    return false;
  }
}

async function arquivosEm(pasta) {
  const entradas = await readdir(join(raiz, pasta), { withFileTypes: true });
  const arquivos = await Promise.all(entradas.map((entrada) => {
    const caminho = join(pasta, entrada.name);
    return entrada.isDirectory() ? arquivosEm(caminho) : [caminho];
  }));
  return arquivos.flat();
}

test("db.json tem todas as coleções e pelo menos três cadastros básicos", async () => {
  const db = JSON.parse(await readFile(join(raiz, "db.json"), "utf8"));
  const colecoes = [
    "marcas", "categorias", "modelos", "veiculos", "manutencoes", "clientes",
    "locacoes", "contratos", "vistorias", "pagamentos", "notasFiscais",
  ];

  for (const colecao of colecoes) assert.ok(Array.isArray(db[colecao]), `Coleção ausente: ${colecao}`);
  for (const colecao of ["marcas", "categorias", "modelos", "veiculos", "clientes"]) {
    assert.ok(db[colecao].length >= 3, `${colecao} precisa ter pelo menos três registros`);
  }
});

test("a estrutura obrigatória do projeto e os modelos das entidades existem", async () => {
  const caminhos = [
    "src/components/Button.tsx", "src/components/Input.tsx", "src/components/Select.tsx",
    "src/components/TextArea.tsx", "src/components/Table.tsx", "src/components/Modal.tsx",
    "src/components/AlertMessage.tsx", "src/components/Navbar.tsx", "src/components/Card.tsx",
    "src/service/api.ts", "src/App.tsx", "src/main.tsx",
    ...["Marca", "Categoria", "Modelo", "Veiculo", "Manutencao", "Cliente", "Locacao", "Contrato", "Vistoria", "Pagamento", "NotaFiscal"]
      .map((nome) => `src/models/${nome}.ts`),
    "src/pages/locacoes/LocacaoDetalhe.tsx", "src/pages/locacoes/DevolucaoForm.tsx",
    "src/pages/pagamentos/PagamentoList.tsx",
  ];

  for (const caminho of caminhos) assert.equal(await existe(caminho), true, `Arquivo ausente: ${caminho}`);
});

test("src não contém arquivos JavaScript nem uso explícito do tipo any", async () => {
  const arquivos = await arquivosEm("src");
  assert.equal(arquivos.some((arquivo) => /\.jsx?$/.test(arquivo)), false);

  const fontes = await Promise.all(arquivos.filter((arquivo) => /\.(ts|tsx)$/.test(arquivo))
    .map((arquivo) => readFile(join(raiz, arquivo), "utf8")));
  assert.equal(fontes.some((fonte) => /:\s*any\b|\bas\s+any\b|<any>/.test(fonte)), false);
});

test("package.json e README têm os comandos e a autoria da entrega", async () => {
  const pacote = JSON.parse(await readFile(join(raiz, "package.json"), "utf8"));
  const readme = await readFile(join(raiz, "README.md"), "utf8");

  assert.equal(typeof pacote.scripts.dev, "string");
  assert.equal(typeof pacote.scripts.server, "string");
  assert.match(readme, /Samuel Ribeiro Cyles/);
  assert.match(readme, /npm install/);
  assert.match(readme, /npm run server/);
  assert.match(readme, /npm run dev/);
});
