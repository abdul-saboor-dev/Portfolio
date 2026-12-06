import { useCallback, useEffect, useMemo, useState } from 'react';
import { useClient, useCurrentUser } from 'sanity';
import { IntentLink } from 'sanity/router';
import './insights.css';

const PREVIEW_ORIGIN = new URL(
  process.env.SANITY_STUDIO_PREVIEW_URL || 'http://localhost:4174',
).origin;
const API = `${PREVIEW_ORIGIN}/api/insights`;
const VIEWS = [
  'Overview',
  'Visitor analytics',
  'Project engagement',
  'Visitor feedback',
  'Settings',
];
const RANGES = [
  ['today', 'Today'],
  ['7', 'Last 7 days'],
  ['30', 'Last 30 days'],
  ['90', 'Last 90 days'],
  ['all', 'All available time'],
];
const SECTIONS = [
  'home',
  'about',
  'education',
  'skills',
  'development',
  'creative',
  'contact',
];

function number(value) {
  return Number(value || 0).toLocaleString();
}
function percentage(part, total) {
  return total ? `${Math.round((part / total) * 100)}%` : '0%';
}
function time(seconds) {
  return seconds ? `${Math.round(seconds / 60)} min` : '0 min';
}

function Stat({ label, value, note }) {
  return (
    <div className="insights__stat">
      <span>{label}</span>
      <strong>{value}</strong>
      {note ? <small>{note}</small> : null}
    </div>
  );
}

function Bars({ rows, max }) {
  const width = Math.max(max || 0, ...rows.map((row) => row.value), 1);
  return (
    <div className="insights__bars">
      {rows.map((row) => (
        <div className="insights__bar" key={row.label}>
          <span>{row.label}</span>
          <div aria-hidden="true">
            <i style={{ width: `${Math.max(0, (row.value / width) * 100)}%` }} />
          </div>
          <strong>{number(row.value)}</strong>
        </div>
      ))}
    </div>
  );
}

export default function InsightsTool() {
  const client = useClient({ apiVersion: '2026-11-16' });
  const user = useCurrentUser();
  const [view, setView] = useState('Overview');
  const [range, setRange] = useState('7');
  const [report, setReport] = useState(null);
  const [feedback, setFeedback] = useState([]);
  const [titles, setTitles] = useState({});
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [ratingFilter, setRatingFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const token = client.config().token;

  const request = useCallback(
    async (path, init = {}) => {
      if (!token)
        throw new Error(
          'Your Studio session cannot provide an Insights access token. Sign in again.',
        );
      const response = await fetch(`${API}${path}`, {
        ...init,
        headers: {
          Authorization: `Bearer ${token}`,
          ...(init.body ? { 'Content-Type': 'application/json' } : {}),
        },
        cache: 'no-store',
      });
      if (!response.ok)
        throw new Error(
          response.status === 401
            ? 'This Studio account is not authorized for private Insights.'
            : 'Insights could not be loaded. Try again.',
        );
      return response;
    },
    [token],
  );

  const refresh = useCallback(async () => {
    if (!user) return;
    setStatus('loading');
    setError('');
    try {
      const [summaryResponse, feedbackResponse, records] = await Promise.all([
        request(`?view=overview&range=${range}`),
        request(`?view=feedback&range=${range}`),
        client.fetch(
          '*[_type in ["project", "creativeWork"] && !(_id in path("drafts.**"))]{_id,title}',
        ),
      ]);
      const [summary, inbox] = await Promise.all([
        summaryResponse.json(),
        feedbackResponse.json(),
      ]);
      setReport(summary);
      setFeedback(inbox.items || []);
      setTitles(
        Object.fromEntries((records || []).map((record) => [record._id, record.title])),
      );
      setStatus('ready');
    } catch (failure) {
      setError(failure.message);
      setStatus('error');
    }
  }, [client, range, request, user]);

  useEffect(() => {
    const timer = setTimeout(() => void refresh(), 0);
    return () => clearTimeout(timer);
  }, [refresh]);

  const totals = useMemo(() => report?.totals || {}, [report]);
  const feedbackCount = feedback.length;
  const ratingSum = [1, 2, 3, 4, 5].reduce(
    (sum, rating) => sum + rating * (totals[`rating_${rating}`] || 0),
    0,
  );
  const ratingCount = [1, 2, 3, 4, 5].reduce(
    (sum, rating) => sum + (totals[`rating_${rating}`] || 0),
    0,
  );
  const projects = useMemo(() => {
    const records = new Map();
    for (const [key, value] of Object.entries(totals)) {
      const match = /^project:(development|creative):([^:]+):([^:]+)$/.exec(key);
      if (!match) continue;
      const id = `${match[1]}:${match[2]}`;
      const row = records.get(id) || { discipline: match[1], id: match[2], total: 0 };
      row[match[3]] = value;
      row.total += value;
      records.set(id, row);
    }
    return [...records.values()].sort((a, b) => b.total - a.total);
  }, [totals]);
  const filteredFeedback = feedback.filter(
    (item) =>
      (ratingFilter === 'all' || item.rating === Number(ratingFilter)) &&
      (statusFilter === 'all' || item.status === statusFilter) &&
      (!search || item.comment?.toLowerCase().includes(search.toLowerCase())),
  );

  const updateFeedback = async (item, nextStatus) => {
    try {
      await request('', {
        method: 'PATCH',
        body: JSON.stringify({ id: item.id, status: nextStatus }),
      });
      setFeedback((current) =>
        current.map((entry) =>
          entry.id === item.id ? { ...entry, status: nextStatus } : entry,
        ),
      );
    } catch (failure) {
      setError(failure.message);
    }
  };
  const deleteFeedback = async (item) => {
    if (
      !window.confirm(
        'Permanently delete this feedback? Its rating will be removed from totals.',
      )
    )
      return;
    try {
      await request('', { method: 'DELETE', body: JSON.stringify({ id: item.id }) });
      await refresh();
    } catch (failure) {
      setError(failure.message);
    }
  };
  const exportCsv = async (kind) => {
    try {
      const response = await request(`?view=export-${kind}&range=${range}`);
      const blob = await response.blob();
      const href = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = href;
      link.download =
        kind === 'feedback' ? 'portfolio-feedback.csv' : 'portfolio-insights.csv';
      link.click();
      setTimeout(() => URL.revokeObjectURL(href), 1000);
    } catch (failure) {
      setError(failure.message);
    }
  };

  return (
    <main className="insights">
      <header className="insights__header">
        <div>
          <p>PRIVATE PORTFOLIO INSIGHTS</p>
          <h1>Insights</h1>
          <span>Anonymous aggregates and visitor feedback · UTC reporting</span>
        </div>
        <button onClick={refresh} type="button">
          Refresh
        </button>
      </header>
      <nav className="insights__tabs" aria-label="Insights views">
        {VIEWS.map((name) => (
          <button
            type="button"
            key={name}
            aria-current={view === name ? 'page' : undefined}
            onClick={() => setView(name)}
          >
            {name}
          </button>
        ))}
      </nav>
      <div className="insights__toolbar">
        <label>
          Reporting period{' '}
          <select value={range} onChange={(event) => setRange(event.target.value)}>
            {RANGES.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        {view !== 'Settings' ? (
          <button
            type="button"
            onClick={() =>
              exportCsv(view === 'Visitor feedback' ? 'feedback' : 'analytics')
            }
          >
            Export CSV
          </button>
        ) : null}
      </div>
      {error ? (
        <p role="alert" className="insights__error">
          {error}
        </p>
      ) : null}
      {status === 'loading' ? (
        <p role="status" className="insights__empty">
          Loading private insights…
        </p>
      ) : null}
      {status === 'ready' && view === 'Overview' ? (
        <>
          <div className="insights__stats">
            <Stat label="Page opens" value={number(totals.page_opens)} />
            <Stat
              label="Visits"
              value={number(totals.visits)}
              note="Anonymous browsing sessions"
            />
            <Stat
              label="Engaged visits"
              value={number(totals.engaged_visits)}
              note={percentage(totals.engaged_visits, totals.visits)}
            />
            <Stat label="Active viewing time" value={time(totals.active_seconds)} />
            <Stat label="Contact reach" value={number(totals['section:contact'])} />
            <Stat
              label="Feedback"
              value={number(totals.feedback)}
              note={
                ratingCount
                  ? `${(ratingSum / ratingCount).toFixed(1)} / 5 average`
                  : 'No ratings yet'
              }
            />
          </div>
          <section className="insights__panel">
            <h2>Traffic over time</h2>
            {report.daily.some((day) => day.page_opens || day.visits) ? (
              <Bars
                rows={report.daily
                  .filter((day) => day.page_opens || day.visits)
                  .map((day) => ({ label: day.day, value: day.page_opens || 0 }))
                  .slice(-30)}
              />
            ) : (
              <p>No visits in this period.</p>
            )}
          </section>
        </>
      ) : null}
      {status === 'ready' && view === 'Visitor analytics' ? (
        <div className="insights__columns">
          <section className="insights__panel">
            <h2>Section reach</h2>
            <p>Sessions reaching each section; navigation may skip sections.</p>
            <Bars
              rows={SECTIONS.map((name) => ({
                label: name,
                value: totals[`section:${name}`] || 0,
              }))}
              max={totals.visits}
            />
          </section>
          <section className="insights__panel">
            <h2>Devices and viewing</h2>
            <Bars
              rows={['desktop', 'tablet', 'mobile'].map((name) => ({
                label: name,
                value: totals[`device:${name}`] || 0,
              }))}
            />
            <p>
              Theme selections: light {number(totals['interaction:theme_light'])} · dark{' '}
              {number(totals['interaction:theme_dark'])}
            </p>
            <p>Fullscreen activations: {number(totals['interaction:fullscreen'])}</p>
            <p>Active foreground viewing: {time(totals.active_seconds)}</p>
          </section>
        </div>
      ) : null}
      {status === 'ready' && view === 'Project engagement' ? (
        <>
          <section className="insights__panel">
            <h2>Projects</h2>
            {projects.length ? (
              <div className="insights__project-list">
                {projects.map((row) => (
                  <div key={`${row.discipline}:${row.id}`}>
                    <strong>{titles[row.id] || row.id}</strong>
                    <small>{row.discipline}</small>
                    <span>
                      Views {number(row.view)} · Case studies {number(row.case_open)} ·
                      Details {number(row.details_open)} · Live clicks{' '}
                      {number(row.live_click)} · GitHub clicks {number(row.github_click)}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p>No project interactions in this period.</p>
            )}
          </section>
          <section className="insights__panel">
            <h2>CV</h2>
            <p>
              Opens: {number(totals['interaction:cv_open'])} · Download initiations:{' '}
              {number(totals['interaction:cv_download'])}
            </p>
          </section>
        </>
      ) : null}
      {status === 'ready' && view === 'Visitor feedback' ? (
        <>
          <div className="insights__stats">
            <Stat
              label="Average rating"
              value={ratingCount ? `${(ratingSum / ratingCount).toFixed(1)} / 5` : '—'}
            />
            <Stat label="Ratings" value={number(ratingCount)} />
            <Stat
              label="New"
              value={number(feedback.filter((item) => item.status === 'new').length)}
            />
            <Stat
              label="Reviewed"
              value={number(feedback.filter((item) => item.status === 'reviewed').length)}
            />
          </div>
          <section className="insights__panel">
            <h2>Rating distribution</h2>
            <Bars
              rows={[5, 4, 3, 2, 1].map((rating) => ({
                label: `${rating} stars`,
                value: totals[`rating_${rating}`] || 0,
              }))}
            />
          </section>
          <section className="insights__panel">
            <h2>Private feedback inbox</h2>
            <div className="insights__filters">
              <label>
                Rating
                <select
                  value={ratingFilter}
                  onChange={(event) => setRatingFilter(event.target.value)}
                >
                  <option value="all">All</option>
                  {[5, 4, 3, 2, 1].map((rating) => (
                    <option key={rating} value={rating}>
                      {rating} stars
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Status
                <select
                  value={statusFilter}
                  onChange={(event) => setStatusFilter(event.target.value)}
                >
                  <option value="all">All</option>
                  {['new', 'reviewed', 'archived'].map((state) => (
                    <option key={state}>{state}</option>
                  ))}
                </select>
              </label>
              <label>
                Search comments
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </label>
            </div>
            {filteredFeedback.length ? (
              <div className="insights__inbox">
                {filteredFeedback.map((item) => (
                  <article key={item.id}>
                    <div>
                      <strong aria-label={`${item.rating} out of 5 stars`}>
                        {'★'.repeat(item.rating)}
                        {'☆'.repeat(5 - item.rating)}
                      </strong>
                      <span>
                        {new Date(item.createdAt).toLocaleString()} · {item.device} ·{' '}
                        {item.theme} · {item.status}
                      </span>
                    </div>
                    {item.comment ? (
                      <p>{item.comment}</p>
                    ) : (
                      <p className="insights__muted">Rating only</p>
                    )}
                    <div className="insights__actions">
                      <button
                        type="button"
                        onClick={() => updateFeedback(item, 'reviewed')}
                      >
                        Mark reviewed
                      </button>
                      <button
                        type="button"
                        onClick={() => updateFeedback(item, 'archived')}
                      >
                        Archive
                      </button>
                      <button type="button" onClick={() => deleteFeedback(item)}>
                        Delete
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <p>No matching feedback in this period.</p>
            )}
            {feedbackCount >= 250 ? (
              <p>
                Showing the 250 most recent submissions. Use CSV export for a larger set.
              </p>
            ) : null}
          </section>
        </>
      ) : null}
      {view === 'Settings' ? (
        <section className="insights__panel">
          <h2>Collection settings</h2>
          <p>
            Visitors must opt in before anonymous analytics are collected. Feedback
            invitations are controlled independently.
          </p>
          <p>
            <IntentLink intent="edit" params={{ id: 'siteSettings', type: 'siteSettings' }}>
              Edit analytics setting in Site settings →
            </IntentLink>
          </p>
          <p>
            <IntentLink intent="edit" params={{ id: 'contact', type: 'contact' }}>Edit feedback invitation in Contact →</IntentLink>
          </p>
          <p>
            Archived feedback remains in rating totals. Deleting feedback removes its
            rating from totals.
          </p>
        </section>
      ) : null}
    </main>
  );
}
