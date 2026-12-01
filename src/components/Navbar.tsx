import { NavLink } from "react-router-dom";

const links = [
  { label: "Início", path: "/" },
  { label: "Locações", path: "/locacoes" },
  { label: "Veículos", path: "/veiculos" },
  { label: "Clientes", path: "/clientes" },
  { label: "Pagamentos", path: "/pagamentos" },
  { label: "Manutenções", path: "/manutencoes" },
  { label: "Marcas", path: "/marcas" },
  { label: "Categorias", path: "/categorias" },
  { label: "Modelos", path: "/modelos" },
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
