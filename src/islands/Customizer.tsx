import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { effect } from '@preact/signals';
import { beadTypes, getBead, getColor, letterInks, type Category, type ShapeId } from '../data/beads';
import { presets, presetIds, type PresetId } from '../data/presets';
import { site, waLink } from '../data/site';
import { customizerStrings } from '../i18n/customizer';
import type { Locale } from '../i18n/ui';
import { decodeDesign, encodeDesign } from '../design/codec';
import { beadsLengthMm, cordLengthMm, formatRupiah, summarize } from '../design/price';
import { BEAD_GAP, MAX_WRIST, MIN_WRIST, type Design } from '../design/types';
import { waMessage } from '../design/wa-message';
import * as S from '../design/store';
import { BeadIcon } from './BeadIcon';
import type { EditorHandle } from '../three/editor';
import '../styles/customizer.css';

type Tab = 'add' | 'edit' | 'name';
type View3D = 'loading' | 'ready' | 'none' | 'lost';

const STORAGE = 'loopa:lastDesign';
const categories: Category[] = ['paper', 'crystal', 'charm', 'letter', 'spacer'];

function initialDesign(): Design {
  const hash = new URLSearchParams(location.hash.slice(1));
  const d = hash.get('d');
  if (d) {
    const decoded = decodeDesign(d);
    if (decoded) return decoded;
  }
  const preset = hash.get('preset') as PresetId | null;
  if (preset && presets[preset]) return structuredClone(presets[preset]);
  const saved = sessionStorage.getItem(STORAGE);
  if (saved) {
    const decoded = decodeDesign(saved);
    if (decoded) return decoded;
  }
  return { v: 1, seed: Math.floor(Math.random() * 9000) + 1000, wrist: 16, beads: [] };
}

export default function Customizer({ locale, presetNames }: { locale: Locale; presetNames: Record<PresetId, string> }) {
  const t = customizerStrings[locale];
  const d = S.design.value;
  const sel = S.selected.value;
  const fit = S.fit.value;
  const [tab, setTab] = useState<Tab>('add');
  const [view, setView] = useState<View3D>('loading');
  const [toast, setToast] = useState('');
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const editorRef = useRef<EditorHandle | null>(null);
  const toastTimer = useRef<number>();

  const say = (msg: string) => {
    setToast(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(''), 3200);
  };

  // ---- load the starting design once ----
  useEffect(() => {
    S.load(initialDesign());
    // a pasted design/preset link on an open page (our own URL updates use replaceState, no event)
    const onHash = () => S.load(initialDesign());
    addEventListener('hashchange', onHash);
    return () => removeEventListener('hashchange', onHash);
  }, []);

  // ---- keep the URL and session in sync (reload / share keeps the design) ----
  useEffect(
    () =>
      effect(() => {
        const code = encodeDesign(S.design.value);
        history.replaceState(null, '', `#d=${code}`);
        sessionStorage.setItem(STORAGE, code);
      }),
    [],
  );

  // ---- 3D: load lazily, fall back to the 2D ring ----
  useEffect(() => {
    let disposed = false;
    let stop: (() => void) | undefined;
    (async () => {
      const { detectTier, qualityFor } = await import('../three/quality');
      const tier = detectTier();
      if (tier === 'none') return setView('none');
      try {
        const { mountEditor } = await import('../three/editor');
        if (disposed || !canvasRef.current) return;
        const ed = await mountEditor(
          canvasRef.current,
          qualityFor(tier),
          (i) => {
            S.selected.value = i;
            if (i !== null) setTab('edit');
          },
          () => setView('lost'),
        );
        editorRef.current = ed;
        stop = effect(() => {
          const dd = S.design.value;
          ed.update(dd, S.selected.value, cordLengthMm(dd.wrist));
        });
        setView('ready');
      } catch (err) {
        console.warn('3D editor unavailable', err);
        setView('none');
      }
    })();
    return () => {
      disposed = true;
      stop?.();
      editorRef.current?.dispose();
    };
  }, []);

  // ---- keyboard shortcuts ----
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target.matches('input, textarea')) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        e.shiftKey ? S.redo() : S.undo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        S.redo();
      }
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, []);

  const total = formatRupiah(S.price.value, locale);
  const shareUrl = typeof location !== 'undefined' ? `${location.origin}${location.pathname}#d=${encodeDesign(d)}` : '';
  const wa = waLink(waMessage(d, { locale, link: shareUrl }));
  const lines = summarize(d, locale);
  const word = S.wordOnBracelet.value;

  const fitLabel = fit.state === 'short' ? t.fitShort(fit.moreBeads) : fit.state === 'ok' ? t.fitOk : t.fitLong;

  return (
    <div class="cz">
      {/* ---------- stage ---------- */}
      <section class="cz-stage" aria-label={t.title}>
        <div class="cz-view">
          <canvas ref={canvasRef} class={`cz-canvas ${view === 'ready' ? 'is-on' : ''}`} aria-hidden="true" />
          {view !== 'ready' && <Ring2D design={d} selected={sel} />}
          <p class={`cz-view-note small ${view === 'ready' ? 'is-hint' : ''}`} role="status">
            {view === 'loading' ? t.loading3d : view === 'none' ? t.no3d : view === 'lost' ? t.lost3d : t.canvasHint}
          </p>
          <div class="cz-view-tools">
            <button type="button" class="cz-icon" onClick={S.undo} disabled={!S.canUndo.value} aria-label={t.undo} title={t.undo}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 7 4 12l5 5M5 12h9a6 6 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" transform="translate(0 -3)" /></svg>
            </button>
            <button type="button" class="cz-icon" onClick={S.redo} disabled={!S.canRedo.value} aria-label={t.redo} title={t.redo}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 7 5 5-5 5M19 12h-9a6 6 0 0 0 0 12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" transform="translate(0 -3)" /></svg>
            </button>
            {view === 'ready' && (
              <button type="button" class="cz-icon" onClick={() => editorRef.current?.resetView()} aria-label={t.resetView} title={t.resetView}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="7" fill="none" stroke="currentColor" stroke-width="2.2" /><circle cx="12" cy="12" r="2" fill="currentColor" /></svg>
              </button>
            )}
          </div>
        </div>

        {/* start from */}
        <div class="cz-start" role="group" aria-label={t.start}>
          <span class="hand">{t.start}</span>
          {presetIds.map((p) => (
            <button type="button" class="cz-chip" onClick={() => S.replaceDesign(structuredClone({ ...presets[p], wrist: d.wrist }))}>
              {presetNames[p]}
            </button>
          ))}
          <button type="button" class="cz-chip" onClick={() => d.beads.length && confirm(t.confirmClear) && S.clearAll()}>
            {t.empty}
          </button>
        </div>
      </section>

      {/* ---------- size + fit + strip ---------- */}
      <section class="cz-size">
        <div class="cz-wrist">
          <label for="cz-wrist">{t.wrist}</label>
          <div class="cz-stepper">
            <button type="button" onClick={() => S.setWrist(d.wrist - 0.5)} disabled={d.wrist <= MIN_WRIST} aria-label={t.smaller}>
              −
            </button>
            <input
              id="cz-wrist"
              type="number"
              inputMode="decimal"
              min={MIN_WRIST}
              max={MAX_WRIST}
              step="0.5"
              value={d.wrist}
              onChange={(e) => S.setWrist(parseFloat((e.target as HTMLInputElement).value.replace(',', '.')) || d.wrist)}
              aria-describedby="cz-wrist-hint"
            />
            <span class="cz-unit">cm</span>
            <button type="button" onClick={() => S.setWrist(d.wrist + 0.5)} disabled={d.wrist >= MAX_WRIST} aria-label={t.bigger}>
              +
            </button>
          </div>
          <p id="cz-wrist-hint" class="small muted">{t.wristHint}</p>
        </div>

        <div class={`cz-fit cz-fit--${fit.state}`}>
          <div class="cz-fit-bar" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(fit.ratio * 100)} aria-label={t.fill}>
            <span style={{ width: `${Math.min(100, fit.ratio * 100)}%` }} />
          </div>
          <p class="cz-fit-text">
            <strong>
              {t.fill} {Math.round(fit.ratio * 100)}%
            </strong>{' '}
            · <span>{fitLabel}</span>
          </p>
          {fit.state === 'long' && (
            <button type="button" class="cz-link" onClick={S.trimToFit}>
              {t.trim}
            </button>
          )}
        </div>
      </section>

      <section class="cz-strip-wrap" aria-label={t.strip}>
        <h2 class="cz-h">{t.strip}</h2>
        {d.beads.length === 0 ? (
          <p class="muted small">{t.stripEmpty}</p>
        ) : (
          <BeadStrip design={d} selected={sel} locale={locale} />
        )}
      </section>

      {/* ---------- tools ---------- */}
      <section class="cz-tools">
        <div class="cz-tabs" role="tablist">
          {(['add', 'edit', 'name'] as Tab[]).map((k) => (
            <button
              type="button"
              role="tab"
              id={`cz-tab-${k}`}
              aria-selected={tab === k}
              aria-controls={`cz-panel-${k}`}
              onClick={() => setTab(k)}
            >
              {k === 'add' ? t.tabAdd : k === 'edit' ? t.tabEdit : t.tabName}
            </button>
          ))}
        </div>
        <div class="cz-panel" role="tabpanel" id={`cz-panel-${tab}`} aria-labelledby={`cz-tab-${tab}`}>
          {tab === 'add' && <AddPanel locale={locale} onFull={() => say(t.full)} />}
          {tab === 'edit' && <EditPanel locale={locale} />}
          {tab === 'name' && <NamePanel locale={locale} onSay={say} />}
        </div>
      </section>

      {/* ---------- summary ---------- */}
      <aside class="cz-summary" aria-label={t.summary}>
        <h2 class="cz-h">{t.summary}</h2>
        <ul class="cz-lines">
          {lines.map((l) => (
            <li>
              <strong>{l.count}×</strong> {l.label}
            </li>
          ))}
          {word && (
            <li>
              <strong>{t.letter}:</strong> {word}
            </li>
          )}
        </ul>
        <p class="small muted">
          {d.beads.length} {t.beads} · {(beadsLengthMm(d.beads) / 10).toFixed(1)} cm · {t.wrist.toLowerCase()} {d.wrist} cm
        </p>
        <button
          type="button"
          class="cz-link"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(shareUrl);
              say(t.copied);
            } catch {
              prompt(t.copy, shareUrl);
            }
          }}
        >
          {t.copy}
        </button>
      </aside>

      <div class="cz-order">
        <p class="cz-total">
          <span class="small">{t.total}</span>
          <strong>{total}</strong>
          {site.pricesArePlaceholders && <span class="small muted">({t.samplePrice})</span>}
        </p>
        {d.beads.length ? (
          <a class="btn btn--big" href={wa} rel="noopener">
            {t.order}
          </a>
        ) : (
          <button type="button" class="btn btn--big" disabled>
            {t.order}
          </button>
        )}
      </div>

      <p class="cz-toast" role="status" aria-live="polite">
        {toast}
      </p>
    </div>
  );
}

// ---------------------------------------------------------------- strip

function BeadStrip({ design: d, selected, locale }: { design: Design; selected: number | null; locale: Locale }) {
  const listRef = useRef<HTMLUListElement>(null);
  useEffect(() => {
    if (selected === null) return;
    listRef.current?.querySelector<HTMLElement>(`[data-i="${selected}"]`)?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [selected]);

  const onKey = (e: KeyboardEvent, i: number) => {
    const n = d.beads.length;
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      const dir = e.key === 'ArrowRight' ? 1 : -1;
      if (e.altKey) S.move(i, dir);
      else S.selected.value = (i + dir + n) % n;
      requestAnimationFrame(() => listRef.current?.querySelector<HTMLElement>(`[data-i="${S.selected.value}"]`)?.focus());
    } else if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault();
      S.removeAt(i);
    }
  };

  return (
    <ul class="cz-strip" ref={listRef}>
      {d.beads.map((b, i) => {
        const label = `${i + 1}: ${getBead(b.b).name[locale]} ${getColor(b.b, b.c).name[locale]}${b.ch ? ` "${b.ch}"` : ''}`;
        return (
          <li>
            <button
              type="button"
              data-i={i}
              class={selected === i ? 'is-sel' : ''}
              aria-pressed={selected === i}
              aria-label={label}
              title={label}
              onClick={() => (S.selected.value = selected === i ? null : i)}
              onKeyDown={(e) => onKey(e, i)}
            >
              <BeadIcon shape={b.b} color={b.c} char={b.ch} ink={b.ink} size={38} />
            </button>
          </li>
        );
      })}
    </ul>
  );
}

// ---------------------------------------------------------------- 2D ring (loading / no WebGL)

function Ring2D({ design: d, selected }: { design: Design; selected: number | null }) {
  const cord = cordLengthMm(d.wrist);
  const total = Math.max(cord, beadsLengthMm(d.beads));
  const R = 38;
  let s = 0;
  return (
    <svg class="cz-ring" viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="50" cy="50" r={R} fill="none" stroke="#C9BFB4" stroke-width="0.8" />
      {d.beads.map((b, i) => {
        const len = getBead(b.b).length + BEAD_GAP;
        const mid = s + len / 2;
        s += len;
        const a = -Math.PI / 2 + (mid / total) * Math.PI * 2;
        const x = 50 + Math.cos(a) * R;
        const y = 50 + Math.sin(a) * R;
        const size = Math.max(5, (getBead(b.b).width / total) * 2 * Math.PI * R * 1.05);
        return (
          <g transform={`translate(${x} ${y}) rotate(${(a * 180) / Math.PI + 90}) translate(${-size / 2} ${-size / 2})`} opacity={selected === null || selected === i ? 1 : 0.85}>
            <BeadIcon shape={b.b} color={b.c} char={b.ch} ink={b.ink} size={size} />
          </g>
        );
      })}
    </svg>
  );
}

// ---------------------------------------------------------------- add

function AddPanel({ locale, onFull }: { locale: Locale; onFull: () => void }) {
  const t = customizerStrings[locale];
  const [type, setType] = useState<ShapeId>('barrel');
  const def = getBead(type);
  const [colors, setColors] = useState<Record<string, string>>({});
  const color = colors[type] ?? def.colors[0]!.id;
  const hasSel = S.selected.value !== null;
  const room = S.roomFor(type) >= 0;

  const add = () => {
    const ok = S.addBead(type === 'letter' ? { b: 'letter', c: color, ch: 'A', ink: 'ink' } : { b: type, c: color });
    if (!ok) onFull();
  };

  return (
    <div class="cz-add">
      {categories.map((cat) => (
        <fieldset class="cz-types">
          <legend>{t.groups[cat]}</legend>
          {beadTypes
            .filter((b) => b.category === cat)
            .map((b) => (
              <button type="button" class={`cz-type ${type === b.id ? 'is-sel' : ''}`} aria-pressed={type === b.id} onClick={() => setType(b.id)}>
                <img src={`/beads/${b.id}.webp`} alt="" width="56" height="56" loading="lazy" decoding="async" />
                <span>{b.name[locale]}</span>
              </button>
            ))}
        </fieldset>
      ))}
      <Swatches label={t.color} type={type} value={color} onPick={(c) => setColors({ ...colors, [type]: c })} locale={locale} />
      <div class="cz-add-go">
        <button type="button" class="btn btn--leaf" onClick={add} aria-disabled={room ? undefined : 'true'}>
          + {t.addBead}
        </button>
        <span class="small muted">{hasSel ? t.addAfter : t.addEnd}</span>
      </div>
    </div>
  );
}

function Swatches({ label, type, value, onPick, locale }: { label: string; type: ShapeId; value: string; onPick: (c: string) => void; locale: Locale }) {
  const def = getBead(type);
  return (
    <fieldset class="cz-swatches">
      <legend>{label}</legend>
      {def.colors.map((c) => (
        <button type="button" class={`cz-sw ${value === c.id ? 'is-sel' : ''}`} aria-pressed={value === c.id} onClick={() => onPick(c.id)}>
          <BeadIcon shape={type} color={c.id} char={type === 'letter' ? 'A' : undefined} size={26} />
          <span>{c.name[locale]}</span>
        </button>
      ))}
    </fieldset>
  );
}

// ---------------------------------------------------------------- edit

function EditPanel({ locale }: { locale: Locale }) {
  const t = customizerStrings[locale];
  const i = S.selected.value;
  const b = i === null ? null : S.design.value.beads[i];
  const typeOptions = useMemo(() => beadTypes, []);
  if (i === null || !b) return <p class="muted">{t.selectFirst}</p>;
  const def = getBead(b.b);

  return (
    <div class="cz-edit">
      <div class="cz-edit-head">
        <BeadIcon shape={b.b} color={b.c} char={b.ch} ink={b.ink} size={40} />
        <div>
          <p class="small muted">
            {t.selectedBead} #{i + 1}
          </p>
          <p class="cz-edit-name">
            {def.name[locale]} · {getColor(b.b, b.c).name[locale]}
          </p>
        </div>
      </div>

      <div class="cz-edit-actions">
        <button type="button" class="cz-btn" onClick={() => S.move(i, -1)}>
          ◀ {t.moveLeft}
        </button>
        <button type="button" class="cz-btn" onClick={() => S.move(i, 1)}>
          {t.moveRight} ▶
        </button>
        <button type="button" class="cz-btn cz-btn--danger" onClick={() => S.removeAt(i)}>
          {t.remove}
        </button>
      </div>

      {b.b === 'letter' && (
        <div class="cz-letter">
          <label>
            {t.letter}
            <input
              type="text"
              maxLength={1}
              value={b.ch ?? ''}
              onInput={(e) => {
                const { word } = S.normalizeWord((e.target as HTMLInputElement).value);
                if (word) S.patchLetter(i, { ch: [...word].pop() });
              }}
            />
          </label>
          <fieldset class="cz-swatches">
            <legend>{t.ink}</legend>
            {letterInks.map((k) => (
              <button type="button" class={`cz-sw ${b.ink === k.id ? 'is-sel' : ''}`} aria-pressed={b.ink === k.id} onClick={() => S.patchLetter(i, { ink: k.id })}>
                <span class="cz-dot" style={{ background: k.base }} />
                <span>{k.name[locale]}</span>
              </button>
            ))}
          </fieldset>
        </div>
      )}

      <Swatches label={b.b === 'letter' ? t.cube : t.color} type={b.b} value={b.c} onPick={(c) => S.setColor(i, c)} locale={locale} />
      <button type="button" class="cz-link" onClick={() => S.colorAllOfType(b.b, b.c)}>
        {t.colorAll(def.name[locale])}
      </button>

      <fieldset class="cz-types cz-types--compact">
        <legend>{t.changeType}</legend>
        {typeOptions.map((o) => (
          <button type="button" class={`cz-type ${b.b === o.id ? 'is-sel' : ''}`} aria-pressed={b.b === o.id} onClick={() => S.setType(i, o.id)}>
            <img src={`/beads/${o.id}.webp`} alt="" width="40" height="40" loading="lazy" decoding="async" />
            <span>{o.name[locale]}</span>
          </button>
        ))}
      </fieldset>
    </div>
  );
}

// ---------------------------------------------------------------- name

function NamePanel({ locale, onSay }: { locale: Locale; onSay: (s: string) => void }) {
  const t = customizerStrings[locale];
  const [text, setText] = useState(S.wordOnBracelet.value);
  const [spacers, setSpacers] = useState(true);
  const [cube, setCube] = useState('white');
  const [ink, setInk] = useState('ink');
  const { word, dropped } = S.normalizeWord(text);
  const max = S.maxLetters(spacers);
  const tooLong = word.length > max;

  return (
    <div class="cz-name">
      <div class={`field ${dropped.length || tooLong ? 'field--error' : ''}`}>
        <label for="cz-word">{t.word}</label>
        <input
          id="cz-word"
          type="text"
          autocomplete="off"
          autocapitalize="characters"
          value={text}
          maxLength={20}
          onInput={(e) => setText((e.target as HTMLInputElement).value)}
          aria-describedby="cz-word-hint cz-word-err"
        />
        <span class="hint" id="cz-word-hint">
          {t.wordHint(max)}
        </span>
        <span class="error" id="cz-word-err">
          {dropped.length ? t.wordDropped(dropped.join(' ')) : tooLong ? t.wordHint(max) : ''}
        </span>
      </div>
      {word && (
        <div class="cz-word-preview" aria-hidden="true">
          {spacers && <BeadIcon shape="spacer" color="gold" size={30} />}
          {[...word].map((ch) => (
            <BeadIcon shape="letter" color={cube} char={ch} ink={ink} size={30} />
          ))}
          {spacers && <BeadIcon shape="spacer" color="gold" size={30} />}
        </div>
      )}
      <label class="cz-check">
        <input type="checkbox" checked={spacers} onChange={(e) => setSpacers((e.target as HTMLInputElement).checked)} />
        {t.spacers}
      </label>
      <Swatches label={t.cube} type="letter" value={cube} onPick={setCube} locale={locale} />
      <fieldset class="cz-swatches">
        <legend>{t.ink}</legend>
        {letterInks.map((k) => (
          <button type="button" class={`cz-sw ${ink === k.id ? 'is-sel' : ''}`} aria-pressed={ink === k.id} onClick={() => setInk(k.id)}>
            <span class="cz-dot" style={{ background: k.base }} />
            <span>{k.name[locale]}</span>
          </button>
        ))}
      </fieldset>
      <div class="cz-add-go">
        <button
          type="button"
          class="btn"
          disabled={!word || tooLong}
          onClick={() => {
            S.setWord(word, { cube, ink, spacers });
            onSay(t.wordPlaced);
          }}
        >
          {t.putWord}
        </button>
        {S.wordOnBracelet.value && (
          <button
            type="button"
            class="cz-link"
            onClick={() => {
              S.setWord('', { cube, ink, spacers });
              setText('');
            }}
          >
            {t.removeWord}
          </button>
        )}
      </div>
    </div>
  );
}
