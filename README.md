# Sistema de Locação de Veículos

Aplicação web desenvolvida para organizar uma locadora de veículos. O sistema reúne os cadastros da frota e dos clientes, acompanha as locações do início à devolução e registra os pagamentos.

## Tecnologias

- React e TypeScript
- Vite
- Bootstrap
- React Router
- JSON Server

## Requisitos

- Node.js instalado
- npm

## Como executar

Na pasta do projeto, instale as dependências:

```bash
npm install
```

Abra um terminal e inicie a API local:

```bash
npm run server
```

Em outro terminal, inicie a aplicação:

```bash
npm run dev
```

Abra no navegador o endereço informado pelo Vite, normalmente `http://localhost:5173`. O JSON Server fica disponível em `http://localhost:3001` e usa os dados do arquivo `db.json`.

Para executar os testes automatizados:

```bash
npm test
```

Para gerar a versão de produção:

```bash
npm run build
```

## Funcionalidades

- Cadastro, edição e exclusão de marcas, categorias, modelos, veículos, clientes e manutenções
- Consulta da frota e do histórico de manutenção dos veículos
- Abertura e acompanhamento de locações, com filtros por situação e cliente
- Registro do contrato e da vistoria de retirada
- Registro da devolução, vistoria, quilometragem e valor final
- Lançamento e consulta de pagamentos
- Emissão de nota fiscal após a finalização da locação

## Organização do projeto

- `src/components`: componentes reutilizados nas telas
- `src/models`: tipos e modelos das entidades
- `src/pages`: telas organizadas por funcionalidade
- `src/service`: comunicação com a API do JSON Server
- `src/utils`: regras e funções auxiliares
- `db.json`: dados locais usados pelo JSON Server
- `tests`: testes das regras de locação e dos requisitos do projeto

## Telas do sistema

### Início

![Painel inicial da locadora](docs/screenshots/inicio.png)

### Marcas

![Cadastro de marcas](docs/screenshots/marcas.png)

### Categorias

![Cadastro de categorias](docs/screenshots/categorias.png)

### Modelos

![Cadastro de modelos](docs/screenshots/modelos.png)

### Veículos

![Cadastro e consulta de veículos](docs/screenshots/veiculos.png)

### Manutenções

![Histórico de manutenções](docs/screenshots/manutencoes.png)

### Clientes

![Cadastro de clientes](docs/screenshots/clientes.png)

### Locações

![Consulta de locações](docs/screenshots/locacoes.png)

### Pagamentos

![Consulta de pagamentos](docs/screenshots/pagamentos.png)

## Autoria

Samuel Ribeiro Cyles
