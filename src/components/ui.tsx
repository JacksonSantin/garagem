import { useEffect, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { novoId } from '../lib/store';
import { isoDia } from '../lib/calc';

export interface Campo {
  name: string;
  label: string;
  type?: 'text' | 'number' | 'date' | 'tel' | 'textarea';
  options?: readonly (string | readonly [valor: string, rotulo: string])[];
  required?: boolean;
}

type Valores = Record<string, string | number>;

/** Bottom sheet com formulário; usa <dialog> para foco preso e botão voltar/Esc. */
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!ref.current?.open) ref.current?.showModal();
  }, []);
  return (
    <dialog ref={ref} className="sheet" onClose={onClose} aria-label={title}>
      <div className="row between">
        <h2>{title}</h2>
        <button type="button" className="icon" onClick={onClose} aria-label="Fechar">
          <X size={18} />
        </button>
      </div>
      {children}
    </dialog>
  );
}

export function Form<T extends { id: string }>(props: {
  title: string;
  campos: Campo[];
  item: Partial<T>;
  onSave: (item: T) => void;
  onDelete?: (id: string) => void;
  aviso?: string;
  onClose: () => void;
}) {
  const { campos, item } = props;
  return (
    <Sheet title={props.title} onClose={props.onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          const valores: Valores = {};
          for (const c of campos) {
            const v = String(fd.get(c.name) ?? '').trim();
            valores[c.name] = c.type === 'number' ? Number(v) || 0 : v;
          }
          props.onSave({ ...item, ...valores, id: item.id ?? novoId() } as unknown as T);
          props.onClose();
        }}
      >
        {campos.map((c) => {
          const atual = (item as Valores)[c.name];
          const def = atual === 0 ? '' : (atual ?? (c.type === 'date' && c.required ? isoDia(new Date()) : ''));
          return (
            <label key={c.name}>
              {c.label}
              {c.options ? (
                <select name={c.name} defaultValue={def || undefined}>
                  {c.options.map((o) => {
                    const [valor, rotulo] = typeof o === 'string' ? [o, o] : o;
                    return (
                      <option key={valor} value={valor}>
                        {rotulo}
                      </option>
                    );
                  })}
                </select>
              ) : c.type === 'textarea' ? (
                <textarea name={c.name} defaultValue={def} rows={3} />
              ) : (
                <input
                  name={c.name}
                  type={c.type ?? 'text'}
                  defaultValue={def}
                  required={c.required}
                  min={c.type === 'number' ? 0 : undefined}
                  step={c.type === 'number' ? 'any' : undefined}
                  inputMode={c.type === 'number' ? 'decimal' : undefined}
                />
              )}
            </label>
          );
        })}
        <button className="btn btn-primary">Salvar</button>
        {props.onDelete && item.id && (
          <button
            type="button"
            className="btn btn-danger"
            onClick={() => {
              if (confirm(props.aviso ?? 'Excluir este registro?')) {
                props.onDelete!(item.id!);
                props.onClose();
              }
            }}
          >
            Excluir
          </button>
        )}
      </form>
    </Sheet>
  );
}

export function Tabs<T extends string>({ items, value, onChange }: { items: readonly T[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="tabs" role="tablist">
      {items.map((t) => (
        <button key={t} role="tab" aria-selected={t === value} onClick={() => onChange(t)}>
          {t}
        </button>
      ))}
    </div>
  );
}
