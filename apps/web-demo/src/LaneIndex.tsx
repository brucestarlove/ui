// The page's index: one link to every lane in the gallery, in page order, so
// 43 lanes on a 10,000 px page (19,000 on a phone) are one click away. It reads
// the lanes after they mount and gives each one without an id a stable one from
// its title, so a lane added to App.tsx joins the index by itself and no lane's
// own markup changes.
import { useEffect, useState } from 'react';

type Entry = { id: string; label: string };

const slug = (text: string) =>
  text
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

export function LaneIndex() {
  const [entries, setEntries] = useState<Entry[]>([]);

  useEffect(() => {
    const lanes = document.querySelectorAll<HTMLElement>('.lane-grid > .lane, .lane-grid > .epic-accordion');
    const seen = new Set<string>();
    const found: Entry[] = [];
    lanes.forEach((lane) => {
      const title = lane.querySelector('.lane-title, .epic-accordion-title');
      const label = (title?.textContent ?? '').replace(/\s+/g, ' ').trim();
      if (!label) return;
      if (!lane.id) {
        let id = `lane-${slug(label)}`;
        for (let n = 2; seen.has(id) || document.getElementById(id); n += 1) id = `lane-${slug(label)}-${n}`;
        lane.id = id;
      }
      seen.add(lane.id);
      found.push({ id: lane.id, label });
    });
    setEntries(found);
  }, []);

  return (
    <nav className="lane-index" id="lane-index" aria-labelledby="lane-index-title">
      <h2 className="lane-index-title" id="lane-index-title">
        Components <span className="lane-index-count">{entries.length || ''}</span>
      </h2>
      <ol>
        {entries.map((e) => (
          <li key={e.id}>
            <a href={`#${e.id}`}>{e.label}</a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
