import { useRef, useState, useEffect } from "react";
import { levels, tower } from "./levels";
import {
  schema,
  piece,
  fruit,
  shapes,
  materials,
  bugs,
  size,
  type Level,
} from "./catalog";
import { block, face, ground } from "./art";
import { check } from "./physics";
import { useProfile } from "./store";
export default function Editor({ test }: { test: (l: Level) => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [l, L] = useState(useProfile.getState().custom || levels[0]),
    [sel, S] = useState<number[]>([]),
    [k, K] = useState(0),
    [m, M] = useState(0),
    [multi, T] = useState(false),
    [msg, B] = useState("");
  const undo = useRef<Level[]>([]),
    redo = useRef<Level[]>([]),
    drag = useRef<number[] | null>(null);
  function save(next: Level) {
    undo.current.push(l);
    redo.current = [];
    L(next);
    B("");
  }
  function group(items: Level["items"]) {
    S(items.map((_, i) => l.items.length + i));
    save({ ...l, items: [...l.items, ...items] });
  }
  function validate(fn: () => void) {
    try {
      schema.parse(l);
      if (!l.goal && !l.items.some((p) => p.k === 13))
        throw Error("Falta un insecto");
      check(l);
      B("Estable durante 10 s");
      fn();
    } catch (e) {
      B(String(e).slice(0, 100));
    }
  }
  useEffect(() => {
    const c = ref.current!.getContext("2d")!;
    c.clearRect(0, 0, 1200, 675);
    ground(c);
    c.fillStyle = "#fff9";
    for (let x = 0; x < 1200; x += 10)
      for (let y = 0; y < 570; y += 10) c.fillRect(x, y, 1, 1);
    face(c, l.x, l.y, 22, l.ammo[0] || 0);
    l.items.forEach((p, i) => {
      block(c, p);
      if (sel.includes(i)) {
        const [w, h] = size(p);
        c.strokeStyle = "red";
        c.lineWidth = 3;
        c.strokeRect(p.x - w / 2, p.y - h / 2, w, h);
      }
    });
  }, [l, sel]);
  function point(e: React.PointerEvent) {
    const r = ref.current!.getBoundingClientRect();
    return [
      Math.round(((e.clientX - r.left) * 1200) / r.width),
      Math.round(((e.clientY - r.top) * 675) / r.height),
    ];
  }
  return (
    <div className="work">
      <div>
        <select
          value={k}
          onChange={(e) => {
            K(+e.target.value);
            M(0);
          }}
        >
          {shapes.map((v, i) => (
            <option key={v} value={i}>
              {v}
            </option>
          ))}
        </select>
        <select value={m} onChange={(e) => M(+e.target.value)}>
          {(k === 13 ? bugs : materials.map((v) => v[0])).map((v, i) => (
            <option key={v} value={i}>
              {v}
            </option>
          ))}
        </select>
        <button
          onClick={() =>
            group([piece(500, 570 - size(piece(0, 0, k))[1] / 2, k, m)])
          }
        >
          Añadir
        </button>
        <select value="" onChange={(e) => group(tower(e.target.value, 640, 0))}>
          <option disabled value="">
            + Estructura
          </option>
          {["A", "B", "c", "D", "E", "G", "J", "L"].map((v, i) => (
            <option key={v} value={v}>
              {
                [
                  "Torre",
                  "Cajas",
                  "Refugio",
                  "Cristal",
                  "Puerta",
                  "Carro",
                  "Acueducto",
                  "Fortín",
                ][i]
              }
            </option>
          ))}
        </select>
        <button
          onClick={() =>
            save({
              ...l,
              items: l.items.map((p, i) =>
                sel.includes(i)
                  ? {
                      ...p,
                      x: Math.round(p.x / 10) * 10,
                      y: Math.round(p.y / 10) * 10,
                    }
                  : p,
              ),
            })
          }
        >
          Alinear
        </button>
        <button onClick={() => T(!multi)}>
          Múltiple {multi ? "sí" : "no"}
        </button>
        <button
          onClick={() =>
            save({
              ...l,
              items: l.items.map((p, i) =>
                sel.includes(i) ? { ...p, a: (p.a + 15) % 360 } : p,
              ),
            })
          }
        >
          Girar
        </button>
        <button
          onClick={() =>
            group(
              l.items
                .filter((_, i) => sel.includes(i))
                .map((p) => ({ ...p, x: p.x - 100 })),
            )
          }
        >
          Duplicar
        </button>
        <button
          onClick={() => {
            save({ ...l, items: l.items.filter((_, i) => !sel.includes(i)) });
            S([]);
          }}
        >
          Borrar
        </button>
        {[0, 1].map((i) => (
          <button
            key={i}
            onClick={() => {
              const a = (i ? redo : undo).current.pop();
              if (a) {
                (i ? undo : redo).current.push(l);
                L(a);
                S([]);
              }
            }}
          >
            {i ? "Rehacer" : "Deshacer"}
          </button>
        ))}
      </div>
      <canvas
        ref={ref}
        width={1200}
        height={675}
        style={{
          width: "min(100%,95vh)",
          background: "url(/valley.webp) center/cover",
          touchAction: "none",
        }}
        onPointerDown={(e) => {
          const [x, y] = point(e);
          const n = l.items.findLastIndex(
            (p) =>
              Math.abs(p.x - x) <= size(p)[0] / 2 + 3 &&
              Math.abs(p.y - y) <= size(p)[1] / 2 + 3,
          );
          const sling = Math.hypot(x - l.x, y - l.y) < 35;
          S(n < 0 ? [] : multi ? [...new Set([...sel, n])] : [n]);
          if (n >= 0 || sling) {
            drag.current = [x, y, +sling];
            save(l);
            e.currentTarget.setPointerCapture(e.pointerId);
          }
        }}
        onPointerMove={(e) => {
          if (!drag.current) return;
          const [x, y] = point(e),
            [a, b, s] = drag.current,
            dx = Math.round((x - a) / 5) * 5,
            dy = Math.round((y - b) / 5) * 5;
          const old = undo.current.at(-1)!;
          L(
            s
              ? { ...old, x: old.x + dx, y: old.y + dy }
              : {
                  ...old,
                  items: old.items.map((p, i) =>
                    sel.includes(i) ? { ...p, x: p.x + dx, y: p.y + dy } : p,
                  ),
                },
          );
        }}
        onPointerCancel={() => (drag.current = null)}
        onPointerUp={() => (drag.current = null)}
      />
      <div>
        Meta en puntos (0 = insectos)
        <input
          type="number"
          value={l.goal}
          onChange={(e) => save({ ...l, goal: +e.target.value })}
        />
        {l.ammo.map((a, i) => (
          <button
            key={i}
            onClick={() =>
              save({ ...l, ammo: l.ammo.filter((_, j) => j !== i) })
            }
          >
            {fruit[a][0]} ×
          </button>
        ))}
        <select
          value=""
          onChange={(e) => save({ ...l, ammo: [...l.ammo, +e.target.value] })}
        >
          <option disabled value="">
            + Cereza
          </option>
          {fruit.map(([v], i) => (
            <option key={v} value={i}>
              {v}
            </option>
          ))}
        </select>
        <button
          onClick={() =>
            validate(() => {
              useProfile.setState({ custom: l });
              B("Estable y guardado");
            })
          }
        >
          Validar y guardar
        </button>
        <button
          onClick={() =>
            validate(() => {
              useProfile.setState({ custom: l });
              test(l);
            })
          }
        >
          Probar
        </button>
        <button
          onClick={() =>
            validate(() => {
              const a = document.createElement("a");
              a.href =
                "data:application/json," +
                encodeURIComponent(JSON.stringify(l));
              a.download = "nivel.json";
              a.click();
            })
          }
        >
          Exportar
        </button>
        <input
          type="file"
          accept=".json"
          onChange={async (e) => {
            try {
              save(schema.parse(JSON.parse(await e.target.files![0].text())));
              S([]);
            } catch {
              B("Archivo inválido");
            }
          }}
        />
      </div>
      {msg}
    </div>
  );
}
