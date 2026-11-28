import { Route, Routes } from "react-router-dom";
import { Navbar } from "./components/Navbar";
import { Home } from "./pages/Home";
import { ModuloEmConstrucao } from "./pages/ModuloEmConstrucao";
import { MarcaList } from "./pages/marcas/MarcaList";
import { CategoriaList } from "./pages/categorias/CategoriaList";
import { ModeloList } from "./pages/modelos/ModeloList";
import { VeiculoList } from "./pages/veiculos/VeiculoList";
import { ManutencaoList } from "./pages/manutencoes/ManutencaoList";
import { ClienteList } from "./pages/clientes/ClienteList";

const modulos = [
  { rota: "/marcas", titulo: "Marcas" },
  { rota: "/categorias", titulo: "Categorias" },
  { rota: "/modelos", titulo: "Modelos" },
  { rota: "/veiculos", titulo: "Veículos" },
  { rota: "/manutencoes", titulo: "Manutenções" },
  { rota: "/clientes", titulo: "Clientes" },
  { rota: "/locacoes", titulo: "Locações" },
];

export default function App() {
  return (
    <>
      <Navbar />
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/marcas" element={<MarcaList />} />
          <Route path="/categorias" element={<CategoriaList />} />
          <Route path="/modelos" element={<ModeloList />} />
          <Route path="/veiculos" element={<VeiculoList />} />
          <Route path="/manutencoes" element={<ManutencaoList />} />
          <Route path="/clientes" element={<ClienteList />} />
          {modulos
            .filter((modulo) => !["/marcas", "/categorias", "/modelos", "/veiculos", "/manutencoes", "/clientes"].includes(modulo.rota))
            .map((modulo) => (
              <Route
                key={modulo.rota}
                path={modulo.rota}
                element={<ModuloEmConstrucao titulo={modulo.titulo} />}
              />
            ))}
          <Route path="*" element={<ModuloEmConstrucao titulo="Página não encontrada" />} />
        </Routes>
      </main>
    </>
  );
}
