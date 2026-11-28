import { Route, Routes } from "react-router-dom";
import { Navbar } from "./components/Navbar";
import { Home } from "./pages/Home";
import { ModuloEmConstrucao } from "./pages/ModuloEmConstrucao";
import { MarcaList } from "./pages/marcas/MarcaList";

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
          {modulos.filter((modulo) => modulo.rota !== "/marcas").map((modulo) => (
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
