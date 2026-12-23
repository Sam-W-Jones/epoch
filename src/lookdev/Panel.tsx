import { useStore } from 'zustand';
import { HOUSE_MAX_LEVEL } from '../kit/two-rivers/house';
import { WALL_MAX_TIER } from '../kit/two-rivers/wall';
import { ZIGGURAT_MAX_LEVEL } from '../kit/two-rivers/ziggurat';
import type { LookdevScene } from './scene';
import { store } from './store';

const HOUSE_NAMES = ['', 'Reed house', 'Reed house, settled', 'Mudbrick house', 'Mudbrick house, extended', 'Courtyard house'];
const ZIGGURAT_NAMES = ['', 'First terrace', 'Second terrace', 'High shrine'];
const WALL_NAMES = ['', 'Timber palisade', 'Mudbrick wall'];

function clock(hour: number): string {
  const h = Math.floor(hour) % 24;
  const m = Math.floor((hour - Math.floor(hour)) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function Card(props: { title: string; state: string; pips: number; filled: number; action: string; busy: boolean; onClick: () => void }) {
  return (
    <section className="card">
      <header>
        <h2>{props.title}</h2>
        <div className="pips" aria-label={`Level ${props.filled} of ${props.pips}`}>
          {Array.from({ length: props.pips }, (_, i) => (
            <span key={i} className={i < props.filled ? 'pip on' : 'pip'} />
          ))}
        </div>
      </header>
      <p>{props.state}</p>
      <button type="button" onClick={props.onClick} disabled={props.busy}>
        {props.busy ? 'Building…' : props.action}
      </button>
    </section>
  );
}

export function Panel({ scene }: { scene: LookdevScene }) {
  const s = useStore(store);
  const isNight = s.hour < 5.7 || s.hour >= 19.7;
  return (
    <>
      <div className="title">
        <h1>EPOCH</h1>
        <span>look-dev · milestone 0</span>
      </div>

      <div className="hint">
        Drag to pan · right-drag to turn · scroll to zoom
        <span className="fps">{s.fps} fps</span>
      </div>

      <div className="dock">
        <Card
          title="Dwelling"
          state={HOUSE_NAMES[s.houseLevel] ?? ''}
          pips={HOUSE_MAX_LEVEL}
          filled={s.houseLevel}
          action={s.houseLevel >= HOUSE_MAX_LEVEL ? 'Start over' : 'Upgrade'}
          busy={s.houseBusy}
          onClick={() => scene.upgradeHouse()}
        />
        <Card
          title="Ziggurat"
          state={ZIGGURAT_NAMES[s.zigguratLevel] ?? ''}
          pips={ZIGGURAT_MAX_LEVEL}
          filled={s.zigguratLevel}
          action={s.zigguratLevel >= ZIGGURAT_MAX_LEVEL ? 'Start over' : 'Raise a terrace'}
          busy={s.zigguratBusy}
          onClick={() => scene.raiseZiggurat()}
        />
        <Card
          title="City wall"
          state={WALL_NAMES[s.wallTier] ?? ''}
          pips={WALL_MAX_TIER}
          filled={s.wallTier}
          action={s.wallTier >= WALL_MAX_TIER ? 'Start over' : 'Upgrade'}
          busy={s.wallBusy}
          onClick={() => scene.upgradeWall()}
        />
        <section className="card">
          <header>
            <h2>Town</h2>
          </header>
          <p>Four neighbouring houses</p>
          <button type="button" onClick={() => scene.growTown()} disabled={s.townBusy}>
            {s.townBusy ? 'Building…' : 'Grow them all'}
          </button>
        </section>
        <section className="card">
          <header>
            <h2>Spearmen</h2>
          </header>
          <p>Two squads at drill</p>
          <button type="button" onClick={() => scene.setDrill(!s.drill)}>
            {s.drill ? 'Stand down' : 'Begin drill'}
          </button>
        </section>

        <section className="card time">
          <header>
            <h2>{isNight ? 'Night' : 'Day'}</h2>
            <span className="clock">{clock(s.hour)}</span>
          </header>
          <input
            type="range"
            min={0}
            max={24}
            step={0.05}
            value={s.hour}
            aria-label="Time of day"
            onChange={(e) => scene.setHour(Number(e.target.value))}
          />
          <button type="button" onClick={() => scene.setPlaying(!s.playing)}>
            {s.playing ? 'Pause the sun' : 'Let the day run'}
          </button>
        </section>
      </div>
    </>
  );
}
