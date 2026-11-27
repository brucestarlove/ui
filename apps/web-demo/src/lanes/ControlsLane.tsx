import { useRef, useState, type KeyboardEvent } from 'react';
import { Button, Label, Select } from '@starlove/ui-react';
import { toast } from 'sonner';
import './controls-lane.css';

const PRIORITIES = [
  { id: 'maybe', label: 'Maybe' },
  { id: 'low', label: 'Low' },
  { id: 'med', label: 'Med' },
  { id: 'high', label: 'High' },
  { id: 'urgent', label: 'Urgent' },
] as const;

const TYPES = [
  { id: 'epic', label: 'Epic' },
  { id: 'feature', label: 'Feature' },
  { id: 'task', label: 'Task' },
  { id: 'bug', label: 'Bug' },
] as const;

const BOARDS = [
  { id: 'launch', title: 'Launch', slug: 'orbit-launch' },
  { id: 'docs', title: 'Docs', slug: 'orbit-docs' },
  { id: 'site', title: 'Site', slug: 'orbit-site' },
] as const;

const CLOSE_GLYPH = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
    <path d="M6 6l12 12M18 6 6 18" />
  </svg>
);

/** Arrow keys, Home and End move between a menu's rows (the roving a role="menu" promises). */
function walkRows(event: KeyboardEvent<HTMLElement>) {
  const keys = ['ArrowDown', 'ArrowUp', 'Home', 'End'];
  if (!keys.includes(event.key)) return;
  const rows = Array.from(
    event.currentTarget.querySelectorAll<HTMLElement>('[role^="menuitem"]:not([aria-disabled="true"])'),
  );
  if (!rows.length) return;
  const at = rows.indexOf(document.activeElement as HTMLElement);
  const next =
    event.key === 'Home' ? 0
    : event.key === 'End' ? rows.length - 1
    : event.key === 'ArrowDown' ? (at + 1) % rows.length
    : (at - 1 + rows.length) % rows.length;
  event.preventDefault();
  rows[next].focus();
}

/**
 * Controls at their default (3.4.1): the native select with its styled open list, the one list-item
 * look with a list's current row in the always-on ring, a card menu whose Priority and Type items
 * carry their pills and mark the chosen one with its check, a toast with its close button, and the
 * round icon button. Nothing here opts in to anything: a bare `<select>` and a bare `<button>` are
 * right as they are. The menus sit in the
 * page's flow (their positioning shells are the app's), so each can be looked at and used.
 */
export function ControlsLane() {
  const [priority, setPriority] = useState<(typeof PRIORITIES)[number]['id']>('med');
  const [type, setType] = useState<(typeof TYPES)[number]['id']>('feature');
  const [board, setBoard] = useState<(typeof BOARDS)[number]['id']>('launch');
  const priorityField = useRef<HTMLSelectElement>(null);
  const [fieldPriority, setFieldPriority] = useState('high');

  return (
    <section className="lane lane-span-2">
      <header className="lane-head">
        <h3 className="lane-title">Controls at their default</h3>
        <span className="lane-subtitle">select · list items and the ring · pill menu · toast · icon button</span>
      </header>
      <div className="lane-body controls-demo">
        <div className="controls-demo-card" data-demo="select">
          <p className="controls-demo-note">A native select: one chevron, and an open list in the menus' look</p>
          <div className="controls-demo-fields">
            <div>
              <Label htmlFor="controls-lane">Lane</Label>
              <Select id="controls-lane" defaultValue="doing">
                <option value="todo">To do</option>
                <option value="doing">Doing</option>
                <option value="review">In review</option>
                <option value="done">Done</option>
              </Select>
            </div>
            <div>
              <Label htmlFor="controls-priority">Priority, each option its pill</Label>
              <Select
                id="controls-priority"
                ref={priorityField}
                value={fieldPriority}
                onChange={(event) => setFieldPriority(event.target.value)}
              >
                {PRIORITIES.map((p) => (
                  <option key={p.id} value={p.id}>
                    <span className="priority-pill" data-variant={p.id}>{p.label}</span>
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="controls-box">A list box (no chevron)</Label>
              <Select id="controls-box" multiple size={3} defaultValue={['task']}>
                <option value="epic">Epic</option>
                <option value="task">Task</option>
                <option value="bug">Bug</option>
              </Select>
            </div>
          </div>
          <div className="controls-demo-actions">
            <Button
              variant="secondary"
              onClick={() => {
                const field = priorityField.current;
                if (field && 'showPicker' in field) {
                  field.focus();
                  try { field.showPicker(); } catch { /* not allowed here: the select still opens with a click */ }
                }
              }}
            >
              Open the list
            </Button>
            <span className="controls-demo-hint">
              Chrome 135+ and Safari 27+ draw the open list with these styles; Firefox keeps its own.
            </span>
          </div>
        </div>

        <div className="controls-demo-card" data-demo="ring">
          <p className="controls-demo-note">A list: the chosen row wears the sweeping ring, never a left border</p>
          <div className="menu-flyout" role="menu" aria-label="Board" onKeyDown={walkRows}>
            <div className="menu-flyout-head">Board</div>
            <div className="menu-flyout-list">
              {BOARDS.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  role="menuitem"
                  aria-current={board === b.id ? 'true' : undefined}
                  className="menu-flyout-item"
                  onClick={() => setBoard(b.id)}
                >
                  <span className="menu-flyout-item-title">{b.title}</span>
                  <span className="menu-flyout-item-meta">{b.slug}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="controls-demo-card" data-demo="pill-menu">
          <p className="controls-demo-note">A card's menu: Priority and Type show their pills, as the card does</p>
          <div className="controls-demo-card-face">
            <span className="priority-pill" data-variant={priority}>{PRIORITIES.find((p) => p.id === priority)?.label}</span>
            <span className="type-pill" data-variant={type}>{TYPES.find((t) => t.id === type)?.label}</span>
          </div>
          <div className="context-menu" role="menu" aria-label="Card" onKeyDown={walkRows}>
            <div className="flyout-section-label">Priority</div>
            {PRIORITIES.map((p) => (
              <button
                key={p.id}
                type="button"
                className="flyout-item"
                role="menuitemradio"
                aria-checked={priority === p.id}
                aria-current={priority === p.id ? 'true' : undefined}
                onClick={() => setPriority(p.id)}
              >
                <span className="priority-pill" data-variant={p.id}>{p.label}</span>
              </button>
            ))}
            <div className="flyout-separator" role="separator" />
            <div className="flyout-section-label">Type</div>
            {TYPES.map((t) => (
              <button
                key={t.id}
                type="button"
                className="flyout-item"
                role="menuitemradio"
                aria-checked={type === t.id}
                aria-current={type === t.id ? 'true' : undefined}
                onClick={() => setType(t.id)}
              >
                <span className="type-pill" data-variant={t.id}>{t.label}</span>
              </button>
            ))}
            <div className="flyout-separator" role="separator" />
            <button type="button" className="flyout-item" role="menuitem" data-danger onClick={() => toast.error('Card deleted')}>
              Delete
            </button>
          </div>
        </div>

        <div className="controls-demo-card" data-demo="toast">
          <p className="controls-demo-note">A toast: the message clear of a small round close button</p>
          <div className="controls-demo-actions">
            <Button
              variant="secondary"
              onClick={() =>
                toast.success('Saved', {
                  description: 'Your changes are saved. This description runs long enough to reach the close button.',
                  duration: 12000,
                  closeButton: true,
                })
              }
            >
              Show a toast
            </Button>
            <Button variant="icon" aria-label="Remove label" onClick={() => toast('Label removed')}>
              {CLOSE_GLYPH}
            </Button>
            <span className="controls-demo-hint">The round one is <code>data-variant="icon"</code>.</span>
          </div>
        </div>
      </div>
    </section>
  );
}
