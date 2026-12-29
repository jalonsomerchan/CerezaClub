import { menuPad } from "./controls";
import { useEffect, useRef, useState } from "react";
import {
  BookOpen,
  Settings,
  ChartNoAxesColumn,
  Volume2,
  VolumeX,
  Gamepad2,
  Play,
  ArrowLeft,
  Lock,
  RotateCcw,
  Pause,
  House,
  Star,
  Hammer,
  ChevronRight,
  Bug,
  Trophy,
  Check,
} from "lucide-react";
import { motion } from "motion/react";
import confetti from "canvas-confetti";
import { levels, worlds } from "./levels";
import { fruit, type Level } from "./catalog";
import { useProfile, sound } from "./store";
import { bg, block, sprite } from "./art";
import { modes, tips, arcade } from "./modes";
import { play, type HUD } from "./game";
import Editor from "./Editor";
import "./App.css";
const diff = ["Fácil", "Normal", "Difícil"];
function Stars({ n }: { n: number }) {
  return (
    <span className="stars">
      {[1, 2, 3].map((i) => (
        <motion.span
          key={i}
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: i * 0.14 }}
        >
          <Star fill={i <= n ? "#ffcd21" : "#c6af96"} />
        </motion.span>
      ))}
    </span>
  );
}
function Portrait({ id }: { id: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    sprite(ref.current!.getContext("2d")!, 66, 77, 46, id);
  }, [id]);
  return <canvas ref={ref} width={142} height={132} />;
}
function Preview({ l }: { l: Level }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!.getContext("2d")!;
    c.clearRect(0, 0, 800, 470);
    c.save();
    c.translate(-400, -110);
    l.items.forEach((p) => block(c, p));
    c.restore();
  }, [l]);
  return <canvas width="800" height="470" ref={ref} />;
}
export default function App() {
  useEffect(menuPad, []);
  const [lesson, U] = useState(false);
  const [page, go] = useState("home"),
    [world, W] = useState(0),
    [index, I] = useState(0),
    [mode, M] = useState(-1),
    [difficulty, D] = useState(0),
    [custom, C] = useState<Level | null>(null);
  const [run, R] = useState(0),
    [pause, P] = useState(false),
    [result, F] = useState<{
      win: boolean;
      score: number;
      stars: number;
      hits: number;
    } | null>(null);
  const [hud, H] = useState<HUD>();
  const root = useRef<HTMLDivElement>(null),
    engine = useRef<ReturnType<typeof play> | null>(null);
  const profile = useProfile(),
    { records, volume } = profile;
  const unlocked = levels.findIndex((_, i) => !records["l" + i]?.wins);
  const max = unlocked < 0 ? 100 : unlocked;
  const recordKey = mode < 0 ? "l" + index : "m" + mode + "-" + difficulty;
  function start() {
    F(null);
    P(false);
    H(undefined);
    R((v) => v + 1);
    go("play");
  }
  function back() {
    go(
      page === "play"
        ? custom
          ? lesson
            ? "tutorial"
            : "editor"
          : mode < 0
            ? "levels"
            : "difficulty"
        : page === "levels"
          ? "map"
          : page === "difficulty"
            ? "arcade"
            : "home",
    );
  }
  function toggle() {
    engine.current?.pause(!pause);
    P(!pause);
  }
  useEffect(() => {
    if (page !== "play") return;
    const l = custom ?? (mode < 0 ? levels[index] : arcade(mode, difficulty));
    const g = play(
      root.current!,
      structuredClone(l),
      mode < 0 ? world : mode,
      mode,
      difficulty,
      H,
      (win, score, shots, hits) => {
        const stars = win
          ? Math.min(3, 1 + Math.min(2, l.ammo.length - shots))
          : 0;
        if (!custom) {
          const old = useProfile.getState().records[recordKey];
          useProfile.setState({
            records: {
              ...useProfile.getState().records,
              [recordKey]: {
                score: Math.max(score, old?.score || 0),
                stars: Math.max(mode < 0 ? stars : 0, old?.stars || 0),
                plays: (old?.plays || 0) + 1,
                wins: (old?.wins || 0) + Number(win),
                shots: (old?.shots || 0) + shots,
                hits: (old?.hits || 0) + hits,
                bestShots: win
                  ? Math.min(shots, old?.bestShots ?? Infinity)
                  : old?.bestShots,
              },
            },
          });
        }
        F({ win, score, stars, hits });
        if (win) {
          sound(1050);
          if (useProfile.getState().effects)
            confetti({ particleCount: 95, spread: 95 });
        } else sound(170);
      },
    );
    engine.current = g;
    return () => g.destroy();
  }, [page, run, mode, difficulty, world, index, recordKey, custom]);
  useEffect(() => {
    function handle(e: KeyboardEvent) {
      if (e.code === "Escape") {
        if (page === "play" && !result) toggle();
        else if (page !== "home") back();
      }
    }
    window.addEventListener("keydown", handle);
    return () => window.removeEventListener("keydown", handle);
  });
  const titles: Record<string, string> = {
    map: "Campaña",
    arcade: "Minijuegos",
    difficulty: modes[mode],
    stats: "Estadísticas",
    settings: "Ajustes",
    tutorial: "Cómo jugar",
    editor: "Editor de niveles",
    levels: worlds[world],
  };
  const all = Object.values(records);
  const setVolume = () => useProfile.setState({ volume: volume ? 0 : 0.55 });
  return (
    <main
      onClickCapture={(e) => {
        if ((e.target as Element).closest("button")) sound();
      }}
      className={page + (profile.effects ? "" : " reduced")}
      style={{
        backgroundImage:
          "url(" +
          (page === "home"
            ? "/cover.webp"
            : bg(page === "play" && mode >= 0 ? mode : world)) +
          ")",
      }}
    >
      {page === "home" ? (
        <>
          <nav>
            <button title="Cómo jugar" onClick={() => go("tutorial")}>
              <BookOpen />
            </button>
            <button title="Estadísticas" onClick={() => go("stats")}>
              <ChartNoAxesColumn />
            </button>
            <button title="Sonido" onClick={setVolume}>
              {volume ? <Volume2 /> : <VolumeX />}
            </button>
            <button title="Ajustes" onClick={() => go("settings")}>
              <Settings />
            </button>
          </nav>
          <div className="center">
            <h1 aria-label="Cereza Club">
              <span data-text="Cereza">Cereza</span>
              <span data-text="Club">Club</span>
              <i />
              <b />
            </h1>
            <button className="cta green" onClick={() => go("map")}>
              <Play fill="white" />
              Campaña
            </button>
            <button className="cta" onClick={() => go("arcade")}>
              <Gamepad2 />
              Minijuegos
            </button>
          </div>
          <button className="edit" onClick={() => go("editor")}>
            <Hammer />
            Editor
          </button>
          <div className="petals">
            {Array.from({ length: 14 }, (_, i) => (
              <i
                key={i}
                style={{ left: i * 7 + "%", animationDelay: -i * 2.35 + "s" }}
              />
            ))}
          </div>
        </>
      ) : page === "play" ? (
        <>
          <div ref={root} className="field" />
          <header>
            <button title="Pausa" onClick={toggle}>
              <Pause fill="currentColor" />
            </button>
            <button title="Reiniciar" onClick={start}>
              <RotateCcw />
            </button>
            <strong>
              {mode < 0
                ? custom
                  ? lesson
                    ? "Práctica"
                    : "Prueba"
                  : "Nivel " + (index + 1)
                : modes[mode]}
            </strong>
            {hud && (
              <>
                <strong>
                  <img src="/cherry.svg" />
                  {hud.left > 100 ? "∞" : hud.left}
                </strong>
                <strong>
                  {hud.msg || (
                    <>
                      <Bug />
                      {hud.enemy}
                    </>
                  )}
                </strong>
                <strong>
                  <Star fill="#ffcc18" />
                  {hud.score}
                </strong>
              </>
            )}
          </header>
          {hud && (
            <div className="hint" data-flight={hud.flight}>
              {fruit[hud.f][0]} · {fruit[hud.f][5]}
              {mode >= 0
                ? " · " + tips[mode]
                : custom?.goal
                  ? " · Meta " + custom.goal
                  : ""}
            </div>
          )}
          {(pause || result) && (
            <div className="shade">
              <div className="panel">
                <h2>
                  {result
                    ? mode >= 0
                      ? "Fin de partida"
                      : result.win
                        ? "¡Victoria!"
                        : "¡Casi!"
                    : "Pausa"}
                </h2>
                {result ? (
                  <>
                    {mode < 0 && <Stars n={result.stars} />}
                    <h3>{result.score} puntos</h3>
                    {mode >= 0 && (
                      <p>
                        {result.hits} aciertos · Récord{" "}
                        {records[recordKey]?.score}
                      </p>
                    )}
                  </>
                ) : (
                  <button className="green" onClick={toggle}>
                    Continuar
                  </button>
                )}
                {result?.win && mode < 0 && !custom && index < 99 && (
                  <button
                    className="green"
                    onClick={() => {
                      I(index + 1);
                      W(Math.floor((index + 1) / 10));
                      start();
                    }}
                  >
                    Siguiente <ChevronRight />
                  </button>
                )}
                <button onClick={start}>
                  <RotateCcw />
                  Reintentar
                </button>
                <button
                  onClick={() =>
                    go(
                      custom
                        ? lesson
                          ? "tutorial"
                          : "editor"
                        : mode < 0
                          ? "levels"
                          : "arcade",
                    )
                  }
                >
                  <House />
                  Salir
                </button>
              </div>
            </div>
          )}
        </>
      ) : (
        <motion.section
          key={page}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div className="bar">
            <button title="Atrás" onClick={back}>
              <ArrowLeft />
            </button>
            <h2>{titles[page]}</h2>
          </div>
          {page === "map" || page === "levels" ? (
            <div className="grid">
              {worlds.map((name, i) => {
                const map = page === "map",
                  n = (map ? i : world) * 10 + (map ? 0 : i),
                  locked = max < n;
                return (
                  <button
                    key={i}
                    disabled={locked}
                    onClick={() => {
                      if (map) {
                        W(i);
                        go("levels");
                      } else {
                        M(-1);
                        C(null);
                        I(n);
                        start();
                      }
                    }}
                  >
                    <div
                      className="preview"
                      style={{
                        backgroundImage: "url(" + bg(map ? i : world) + ")",
                      }}
                    >
                      {!map && <Preview l={levels[n]} />}
                      {locked && <Lock />}
                    </div>
                    {map ? (
                      <>
                        {i + 1}. {name}
                        <small>
                          <Star fill="#ffca22" />
                          {levels
                            .slice(n, n + 10)
                            .reduce(
                              (a, _, j) =>
                                a + (records["l" + (n + j)]?.stars || 0),
                              0,
                            )}{" "}
                          / 30
                        </small>
                      </>
                    ) : (
                      <>
                        Nivel {n + 1}
                        <Stars n={records["l" + n]?.stars || 0} />
                      </>
                    )}
                  </button>
                );
              })}
            </div>
          ) : page === "arcade" ? (
            <div className="grid games">
              {modes.map((m, i) => {
                return (
                  <button
                    key={m}
                    onClick={() => {
                      M(i);
                      go("difficulty");
                    }}
                  >
                    <div
                      className="preview"
                      style={{
                        backgroundImage: "url(" + "/card" + i + ".webp)",
                      }}
                    ></div>
                    {m}
                  </button>
                );
              })}
            </div>
          ) : page === "tutorial" ? (
            <>
              <p className="teach">
                Arrastra la cereza hacia atrás y suelta para lanzar. Elige una
                para practicar.
              </p>
              <div className="grid games">
                {fruit.map(([name, , , , , tip], i) => (
                  <button
                    key={i}
                    onClick={() => {
                      U(true);
                      C({ ...levels[2], ammo: [i, i, i, i] });
                      M(-1);
                      W(0);
                      start();
                    }}
                  >
                    <Portrait id={i} />
                    {name}
                    <small>{tip}</small>
                  </button>
                ))}
              </div>
            </>
          ) : page === "editor" ? (
            <Editor
              test={(l) => {
                U(false);
                C(l);
                M(-1);
                start();
              }}
            />
          ) : (
            <div className="panel">
              {page === "difficulty" ? (
                <>
                  <p>{tips[mode]}</p>
                  {diff.map((v, i) => (
                    <button
                      key={v}
                      onClick={() => {
                        C(null);
                        D(i);
                        start();
                      }}
                    >
                      {v}
                      <Trophy />
                      {records["m" + mode + "-" + i]?.score || 0}
                    </button>
                  ))}
                </>
              ) : page === "stats" ? (
                <>
                  <h3>
                    {max} / 100 niveles · {all.reduce((a, b) => a + b.shots, 0)}{" "}
                    tiros
                  </h3>
                  {modes.map((m, i) => {
                    const rows = diff.map((_, j) => records["m" + i + "-" + j]);
                    return (
                      <p key={m}>
                        {m} · {rows.reduce((a, r) => a + (r?.plays || 0), 0)}{" "}
                        partidas · {Math.max(...rows.map((r) => r?.score || 0))}{" "}
                        pts · {rows.reduce((a, r) => a + (r?.hits || 0), 0)}{" "}
                        aciertos
                        {i === 4 && rows.some((r) => r?.wins)
                          ? " · Mejor en " +
                            Math.min(
                              ...rows.map((r) => r?.bestShots ?? Infinity),
                            ) +
                            " tiros"
                          : ""}
                      </p>
                    );
                  })}
                </>
              ) : (
                <>
                  <label>
                    Volumen{" "}
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step=".05"
                      value={volume}
                      onChange={(e) =>
                        useProfile.setState({ volume: +e.target.value })
                      }
                    />
                  </label>
                  {(["effects", "vibrate", "quality"] as const).map((k, i) => (
                    <button
                      key={k}
                      onClick={() => useProfile.setState({ [k]: !profile[k] })}
                    >
                      {["Animaciones y cámara", "Vibración", "Calidad alta"][i]}
                      {profile[k] ? <Check /> : "No"}
                    </button>
                  ))}
                  <p>
                    Apunta con las flechas o el stick. Espacio o A para lanzar y
                    activar la habilidad. Esc para pausar.
                  </p>
                </>
              )}
            </div>
          )}
        </motion.section>
      )}
    </main>
  );
}
