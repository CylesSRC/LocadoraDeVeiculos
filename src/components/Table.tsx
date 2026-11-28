import type { ReactNode } from "react";
import { Button } from "./Button";

export interface TableColumn<T> {
  key: keyof T;
  title: string;
  render?: (row: T) => ReactNode;
}

interface TableProps<T> {
  columns: TableColumn<T>[];
  data: T[];
  getRowKey: (row: T) => string;
  renderActions?: (row: T) => ReactNode;
  onEdit?: (row: T) => void;
  onDelete?: (row: T) => void;
}

export function Table<T>({
  columns,
  data,
  getRowKey,
  renderActions,
  onEdit,
  onDelete,
}: TableProps<T>) {
  const hasActions = Boolean(renderActions || onEdit || onDelete);

  return (
    <div className="table-responsive">
      <table className="table table-hover align-middle mb-0">
        <thead className="table-light">
          <tr>
            {columns.map((column) => (
              <th scope="col" key={String(column.key)}>
                {column.title}
              </th>
            ))}
            {hasActions && <th scope="col" className="text-end">Ações</th>}
          </tr>
        </thead>
        <tbody>
          {data.map((row) => (
            <tr key={getRowKey(row)}>
              {columns.map((column) => (
                <td key={String(column.key)}>
                  {column.render ? column.render(row) : String(row[column.key] ?? "")}
                </td>
              ))}
              {hasActions && (
                <td className="text-end text-nowrap">
                  {renderActions?.(row)}
                  {onEdit && (
                    <span className={renderActions ? "ms-2" : ""}>
                      <Button label="Editar" variant="outline-primary" onClick={() => onEdit(row)} />
                    </span>
                  )}
                  {onDelete && (
                    <span className="ms-2">
                      <Button label="Excluir" variant="danger" onClick={() => onDelete(row)} />
                    </span>
                  )}
                </td>
              )}
            </tr>
          ))}
          {data.length === 0 && (
            <tr>
              <td className="text-center text-secondary py-4" colSpan={columns.length + Number(hasActions)}>
                Nenhum registro encontrado.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
