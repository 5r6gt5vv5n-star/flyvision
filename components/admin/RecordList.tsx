"use client";
import { useState, type ReactNode } from "react";
import { MagnifyingGlass, X } from "@phosphor-icons/react";

type Row = { id: string; text: string; group?: string; content: ReactNode };
const clean = (value: string) => value.toLowerCase().replaceAll("ё", "е").trim();

export default function RecordList({
  rows,
  placeholder,
  tableHead,
  limit,
  empty = "Записей пока нет",
}: {
  rows: Row[];
  placeholder: string;
  tableHead?: ReactNode;
  limit?: number;
  empty?: string;
}) {
  const [query, search] = useState("");
  const [group, select] = useState("");
  const [expanded, expand] = useState(false);
  const groups = [...new Set(rows.map((r) => r.group).filter((g): g is string => !!g))];
  const current = groups.includes(group) ? group : "";
  const words = clean(query).split(/\s+/);
  const matches = rows.filter(
    (r) => (!current || r.group === current) && words.every((word) => clean(r.text).includes(word)),
  );
  if (!rows.length) return <p className="work-empty">{empty}</p>;
  // Keep forms mounted so a filter never discards edits or file selections.
  const visible = new Set(limit && !expanded ? matches.slice(0, limit) : matches);
  const list = rows.map((row) => {
    const hidden = !visible.has(row);
    return tableHead ? (
      <tr key={row.id} hidden={hidden}>
        {row.content}
      </tr>
    ) : (
      <div key={row.id} hidden={hidden}>
        {row.content}
      </div>
    );
  });
  return (
    <div className="work-list">
      <div className="work-filters">
        <label className="work-query">
          <MagnifyingGlass />
          <input
            type="search"
            aria-label={placeholder}
            placeholder={placeholder}
            value={query}
            onChange={(e) => search(e.target.value)}
          />
          {query && (
            <button type="button" aria-label="Очистить поиск" onClick={() => search("")}>
              <X />
            </button>
          )}
        </label>
        {groups.length > 1 && (
          <div className="work-chips" role="group" aria-label="Фильтр">
            {["", ...groups].map((g) => (
              <button type="button" key={g} aria-pressed={g === current} onClick={() => select(g)}>
                {g || "Все"} <small>{g ? rows.filter((r) => r.group === g).length : rows.length}</small>
              </button>
            ))}
          </div>
        )}
      </div>
      <span role="status" className="work-sr">
        Найдено записей · {matches.length}
      </span>
      {!matches.length && (
        <div className="work-empty">
          Ничего не найдено.{" "}
          <button
            onClick={() => {
              search("");
              select("");
            }}
          >
            Сбросить фильтры
          </button>
        </div>
      )}
      {tableHead ? (
        <div hidden={!matches.length} className="backstage-table-scroll">
          <table className="backstage-data-table page-visibility-table">
            <thead>{tableHead}</thead>
            <tbody>{list}</tbody>
          </table>
        </div>
      ) : (
        list
      )}
      {visible.size < matches.length && (
        <button type="button" className="admin-secondary-button" onClick={() => expand(true)}>
          Показать ещё · {matches.length - visible.size}
        </button>
      )}
    </div>
  );
}
