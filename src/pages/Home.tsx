import { Link } from "react-router-dom";
import { Card } from "../components/Card";

const etapas = [
  {
    titulo: "Cadastros básicos",
    descricao: "Marcas, categorias, modelos, veículos e clientes.",
    rota: "/marcas",
  },
  {
    titulo: "Frota e manutenção",
    descricao: "Disponibilidade dos veículos e histórico de serviços.",
    rota: "/veiculos",
  },
  {
    titulo: "Ciclo da locação",
    descricao: "Retirada, contrato, vistorias, pagamentos e devolução.",
    rota: "/locacoes",
  },
];

export function Home() {
  return (
    <div className="container py-5">
      <section className="home-hero p-4 p-lg-5 mb-5">
        <p className="text-uppercase small fw-semibold mb-2 hero-kicker">Painel da locadora</p>
        <h1 className="display-6 fw-bold mb-3">Locação de veículos, organizada.</h1>
        <p className="lead mb-4 hero-description">
          Um lugar para acompanhar a frota, os clientes e cada etapa da locação.
        </p>
        <Link className="btn btn-light btn-lg" to="/marcas">
          Começar pelos cadastros
        </Link>
      </section>

      <div className="d-flex flex-wrap align-items-end justify-content-between gap-2 mb-3">
        <div>
          <p className="text-primary text-uppercase small fw-semibold mb-1">Projeto em etapas</p>
          <h2 className="h3 mb-0">O que vamos construir</h2>
        </div>
        <span className="badge text-bg-light border">Cadastros básicos em andamento</span>
      </div>

      <div className="row g-3">
        {etapas.map((etapa) => (
          <div className="col-12 col-md-6 col-xl-4" key={etapa.titulo}>
            <Card title={etapa.titulo}>
              <p className="text-secondary mb-3">{etapa.descricao}</p>
              <Link className="link-primary text-decoration-none fw-semibold" to={etapa.rota}>
                Ver módulo <span aria-hidden="true">→</span>
              </Link>
            </Card>
          </div>
        ))}
      </div>
    </div>
  );
}
