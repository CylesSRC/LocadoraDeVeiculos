import { NavLink } from "react-router-dom";

const links = [
  { label: "Início", path: "/" },
  { label: "Marcas", path: "/marcas" },
  { label: "Categorias", path: "/categorias" },
  { label: "Modelos", path: "/modelos" },
  { label: "Veículos", path: "/veiculos" },
  { label: "Manutenções", path: "/manutencoes" },
  { label: "Clientes", path: "/clientes" },
  { label: "Locações", path: "/locacoes" },
  { label: "Pagamentos", path: "/pagamentos" },
];

export function Navbar() {
  return (
    <nav className="navbar navbar-expand-lg navbar-dark app-navbar">
      <div className="container">
        <NavLink className="navbar-brand fw-semibold" to="/">
          ViaLivre
        </NavLink>
        <div className="navbar-nav flex-row flex-wrap gap-1">
          {links.map((link) => (
            <NavLink
              key={link.path}
              className={({ isActive }) => `nav-link px-3${isActive ? " active" : ""}`}
              to={link.path}
              end={link.path === "/"}
            >
              {link.label}
            </NavLink>
          ))}
        </div>
      </div>
    </nav>
  );
}
