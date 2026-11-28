# Sistema de Locação de Veículos

Aplicação web de laboratório feita com React, TypeScript, Bootstrap e JSON Server.

O sistema organiza os cadastros da frota e dos clientes, registra o ciclo das locações, controla pagamentos e emite nota fiscal após a devolução do veículo.

## Requisitos

- Node.js e npm instalados

## Como executar

No terminal, dentro desta pasta:

```bash
npm install
```

Em um terminal, inicie a API simulada:

```bash
npm run server
```

Em outro terminal, inicie a aplicação:

```bash
npm run dev
```

O Vite informa o endereço local no terminal. A API fica em `http://localhost:3001`.

## Organização

- `src/components`: componentes reutilizáveis da interface
- `src/models`: interfaces e tipos das entidades
- `src/pages`: páginas por funcionalidade
- `src/service`: comunicação tipada com a API
- `db.json`: dados usados pelo JSON Server

## Funcionalidades

- Cadastros de marcas, categorias, modelos, veículos, manutenções e clientes
- Início de locações com contrato e vistoria de retirada
- Registro de devolução com vistoria, atualização da quilometragem e valor final
- Consulta dos detalhes da locação, incluindo contrato, vistorias e pagamentos
- Registro de pagamentos e emissão de nota fiscal para locações finalizadas

## Autoria

Samuel Ribeiro Cyles
