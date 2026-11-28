import { Link } from "react-router-dom";
import { Card } from "../components/Card";

interface ModuloEmConstrucaoProps {
  titulo: string;
}

export function ModuloEmConstrucao({ titulo }: ModuloEmConstrucaoProps) {
  return (
    <div className="container py-5">
      <p className="text-primary text-uppercase small fw-semibold mb-1">Módulo</p>
      <h1 className="h2 mb-4">{titulo}</h1>
      <Card title="Vamos montar esta parte por etapas">
        <p className="text-secondary">
          A estrutura e os tipos do sistema já estão preparados. Este módulo será ligado à API
          conforme avançarmos nos cadastros e nas regras do enunciado.
        </p>
        <Link className="btn btn-outline-primary" to="/">
          Voltar ao início
        </Link>
      </Card>
    </div>
  );
}
