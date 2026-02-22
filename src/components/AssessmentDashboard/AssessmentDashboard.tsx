import { useEffect, useState, useRef } from 'react';
import { supabase } from '../../lib/supabaseClient.js';
import { generateCareerReport } from '../../utils/scoring.js';
import { generateInsights, type DashboardInsights } from './insightEngine';

/* ═══ CONFIG ═══ */

const HEX_FULL: Record<string, string> = {
  honesty_humility: 'Honesty-Humility', emotionality: 'Emotionality',
  extraversion: 'Extraversion', agreeableness: 'Agreeableness',
  conscientiousness: 'Conscientiousness', openness: 'Openness',
};
const HEX_DIMS = ['honesty_humility', 'emotionality', 'extraversion', 'agreeableness', 'conscientiousness', 'openness'] as const;
const HEX_COLOR: Record<string, string> = {
  honesty_humility: '#a78bfa', emotionality: '#f472b6', extraversion: '#fb923c',
  agreeableness: '#34d399', conscientiousness: '#60a5fa', openness: '#fbbf24',
};
const DT_LABEL: Record<string, string> = {
  machiavellianism: 'Machiavellianism', narcissism: 'Narcissism', psychopathy: 'Psychopathy',
};

const ACCENT = '#00f0ff';

interface RawRow { test_type: string; raw_scores: any; percentile_scores: any; report: any; }

/* ═══ COLLAPSIBLE SECTION ═══ */

function Section({ id, label, headline, accentBorder, children, defaultOpen = false }: {
  id: string; label: string; headline: string; accentBorder?: boolean;
  children: React.ReactNode; defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const bodyRef = useRef<HTMLDivElement>(null);

  return (
    <section
      className="ad-section"
      style={accentBorder ? { borderLeft: `2px solid ${ACCENT}` } : undefined}
    >
      <button
        className="ad-section-toggle"
        onClick={() => setOpen(o => !o)}
        aria-expanded={open}
        aria-controls={`section-${id}`}
      >
        <div>
          <span className="ad-label">{label}</span>
          <h2 className="ad-h2">{headline}</h2>
        </div>
        <svg
          width="20" height="20" viewBox="0 0 20 20" fill="none"
          style={{ transform: open ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform .25s ease', flexShrink: 0 }}
        >
          <path d="M5 8l5 5 5-5" stroke="rgba(255,255,255,.3)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      <div
        id={`section-${id}`}
        ref={bodyRef}
        className="ad-section-body"
        style={{
          maxHeight: open ? (bodyRef.current?.scrollHeight ?? 2000) + 'px' : '0px',
          opacity: open ? 1 : 0,
          overflow: 'hidden',
          transition: 'max-height .4s ease, opacity .3s ease',
        }}
      >
        <div style={{ paddingTop: 16, paddingBottom: 8 }}>
          {children}
        </div>
      </div>
    </section>
  );
}

/* ═══ MINI RADAR (Section 7 only) ═══ */

function MiniRadar({ data }: { data: { k: string; pct: number }[] }) {
  const cx = 150, cy = 150, r = 110;
  const n = data.length;
  const angles = data.map((_, i) => ((i * 360 / n) - 90) * (Math.PI / 180));
  const toXY = (angle: number, radius: number) => ({
    x: cx + radius * Math.cos(angle), y: cy + radius * Math.sin(angle),
  });
  const pts = data.map((d, i) => toXY(angles[i], (d.pct / 100) * r));
  const polyPts = pts.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

  return (
    <svg viewBox="0 0 300 300" style={{ width: '100%', maxWidth: 320, opacity: 0.7 }}>
      {[25, 50, 75, 100].map(l => (
        <polygon key={l}
          points={data.map((_, i) => { const p = toXY(angles[i], (l / 100) * r); return `${p.x.toFixed(1)},${p.y.toFixed(1)}`; }).join(' ')}
          fill="none" stroke="rgba(255,255,255,.06)" strokeWidth="1" />
      ))}
      {data.map((_, i) => {
        const e = toXY(angles[i], r);
        return <line key={i} x1={cx} y1={cy} x2={e.x.toFixed(1)} y2={e.y.toFixed(1)} stroke="rgba(255,255,255,.04)" strokeWidth="1" />;
      })}
      <polygon points={polyPts} fill="rgba(0,240,255,.06)" stroke={ACCENT} strokeWidth="1.2" strokeLinejoin="round" opacity="0.6" />
      {pts.map((p, i) => (
        <circle key={i} cx={p.x.toFixed(1)} cy={p.y.toFixed(1)} r="3" fill={ACCENT} opacity="0.5" />
      ))}
      {data.map((d, i) => {
        const lp = toXY(angles[i], r + 20);
        return (
          <text key={i} x={lp.x.toFixed(1)} y={lp.y.toFixed(1)} textAnchor="middle" dominantBaseline="middle"
            fill="rgba(255,255,255,.35)" fontSize="10" fontFamily="Inter,sans-serif" fontWeight="500">
            {HEX_FULL[d.k]?.slice(0, 4)}
          </text>
        );
      })}
    </svg>
  );
}

/* ═══ DATA BAR (Section 7 only) ═══ */

function DataBar({ label, value, color, max = 100 }: { label: string; value: number; color: string; max?: number }) {
  const pct = Math.min(100, Math.max(0, (value / max) * 100));
  return (
    <div style={{ marginBottom: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
        <span className="ad-body-sm" style={{ color: 'rgba(255,255,255,.5)' }}>{label}</span>
        <span className="ad-mono" style={{ color: 'rgba(255,255,255,.35)' }}>{Math.round(value)}{max === 100 ? 'th %ile' : ''}</span>
      </div>
      <div style={{ height: 4, background: 'rgba(255,255,255,.06)', borderRadius: 2 }}>
        <div style={{ height: '100%', width: `${pct}%`, background: color, borderRadius: 2, opacity: 0.5, transition: 'width 1s ease' }} />
      </div>
    </div>
  );
}

/* ═══ STYLES ═══ */

const STYLES = `
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Space+Grotesk:wght@500;600;700;800&family=Share+Tech+Mono&display=swap');

.ad-wrap {
  font-family: 'Inter', system-ui, sans-serif;
  background: #030014;
  background-image: radial-gradient(ellipse at 50% -20%, rgba(15,7,40,.8) 0%, transparent 70%);
  background-attachment: fixed;
  min-height: 100vh;
  color: #e2e8f0;
  -webkit-font-smoothing: antialiased;
}

.ad-container {
  max-width: 760px;
  margin: 0 auto;
  padding: 48px 24px 96px;
}

@media (max-width: 640px) {
  .ad-container { padding: 32px 16px 64px; }
}

/* ── Nav ── */
.ad-nav {
  position: sticky;
  top: 0;
  z-index: 50;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 24px;
  background: rgba(3,0,20,.88);
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
  border-bottom: 1px solid rgba(255,255,255,.06);
}

.ad-nav-brand {
  font-family: 'Space Grotesk', sans-serif;
  font-weight: 700;
  font-size: 15px;
  color: rgba(255,255,255,.7);
  letter-spacing: 1px;
  text-decoration: none;
}

.ad-nav-links {
  display: flex;
  align-items: center;
  gap: 16px;
}

.ad-nav-link {
  font-size: 12px;
  font-weight: 500;
  color: rgba(255,255,255,.35);
  text-decoration: none;
  transition: color .2s;
  cursor: pointer;
  background: none;
  border: none;
  padding: 0;
  font-family: inherit;
}
.ad-nav-link:hover { color: rgba(255,255,255,.7); }

/* ── Typography ── */
.ad-h1 {
  font-family: 'Space Grotesk', sans-serif;
  font-size: clamp(1.75rem, 4vw, 2.5rem);
  font-weight: 800;
  line-height: 1.15;
  color: #fff;
  letter-spacing: -0.03em;
  margin-bottom: 20px;
}

.ad-h2 {
  font-family: 'Space Grotesk', sans-serif;
  font-size: 1.25rem;
  font-weight: 700;
  color: #fff;
  letter-spacing: -0.02em;
  line-height: 1.3;
}

.ad-label {
  display: block;
  font-family: 'Share Tech Mono', monospace;
  font-size: 10px;
  letter-spacing: 3px;
  text-transform: uppercase;
  color: rgba(0,240,255,.4);
  margin-bottom: 6px;
}

.ad-body {
  font-size: 15px;
  line-height: 1.75;
  color: rgba(255,255,255,.6);
}

.ad-body-lg {
  font-size: 16px;
  line-height: 1.7;
  color: rgba(255,255,255,.65);
}

.ad-body-sm {
  font-size: 13px;
  line-height: 1.6;
  color: rgba(255,255,255,.45);
}

.ad-mono {
  font-family: 'Share Tech Mono', monospace;
  font-size: 11px;
  letter-spacing: 1px;
}

.ad-accent {
  color: ${ACCENT};
}

/* ── Sections ── */
.ad-section {
  margin-bottom: 4px;
  padding-left: 16px;
  border-left: 2px solid rgba(255,255,255,.04);
  transition: border-color .3s;
}
.ad-section:hover {
  border-left-color: rgba(255,255,255,.08);
}

.ad-section-toggle {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  width: 100%;
  padding: 20px 0 8px;
  background: none;
  border: none;
  cursor: pointer;
  text-align: left;
  color: inherit;
  font-family: inherit;
  gap: 12px;
}
.ad-section-toggle:focus-visible {
  outline: 1px solid ${ACCENT};
  outline-offset: 4px;
  border-radius: 2px;
}

.ad-section-body {
  will-change: max-height, opacity;
}

/* ── Bullet ── */
.ad-bullet {
  display: flex;
  gap: 12px;
  align-items: flex-start;
  margin-bottom: 10px;
}
.ad-bullet-dot {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: ${ACCENT};
  opacity: .5;
  flex-shrink: 0;
  margin-top: 8px;
}
.ad-bullet-dot-warn {
  background: #ff005c;
}

/* ── Columns ── */
.ad-cols {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 32px;
}
@media (max-width: 560px) {
  .ad-cols { grid-template-columns: 1fr; gap: 24px; }
}

.ad-col-header {
  font-family: 'Space Grotesk', sans-serif;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 2px;
  text-transform: uppercase;
  margin-bottom: 14px;
}

/* ── Dividers ── */
.ad-divider {
  height: 1px;
  background: linear-gradient(90deg, transparent, rgba(255,255,255,.06), transparent);
  margin: 40px 0;
}

/* ── Protocol item ── */
.ad-rule {
  padding: 12px 16px;
  background: rgba(255,255,255,.02);
  border: 1px solid rgba(255,255,255,.05);
  border-radius: 6px;
  margin-bottom: 8px;
  transition: border-color .2s, background .2s;
}
.ad-rule:hover {
  border-color: rgba(0,240,255,.12);
  background: rgba(0,240,255,.02);
}

.ad-if-then {
  padding: 12px 16px;
  background: rgba(0,240,255,.02);
  border-left: 2px solid rgba(0,240,255,.2);
  border-radius: 0 6px 6px 0;
  margin-bottom: 8px;
  font-size: 14px;
  line-height: 1.6;
  color: rgba(255,255,255,.55);
}

/* ── Completeness ── */
.ad-progress {
  display: flex;
  gap: 6px;
  margin-bottom: 32px;
}
.ad-progress-dot {
  width: 32px;
  height: 3px;
  border-radius: 2px;
  background: rgba(255,255,255,.06);
  transition: background .3s;
}
.ad-progress-dot-filled {
  background: ${ACCENT};
  opacity: .5;
}

/* ── Empty state ── */
.ad-empty {
  padding: 32px 0;
  text-align: center;
}
.ad-empty-text {
  font-size: 14px;
  color: rgba(255,255,255,.25);
  margin-bottom: 12px;
}
.ad-cta {
  display: inline-block;
  padding: 8px 20px;
  border-radius: 6px;
  border: 1px solid rgba(0,240,255,.2);
  background: rgba(0,240,255,.04);
  color: ${ACCENT};
  font-size: 13px;
  font-weight: 600;
  text-decoration: none;
  transition: background .2s, border-color .2s;
}
.ad-cta:hover {
  background: rgba(0,240,255,.08);
  border-color: rgba(0,240,255,.4);
}

/* ── Loading ── */
.ad-loading {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #030014;
}
.ad-spinner {
  width: 32px;
  height: 32px;
  border: 2px solid rgba(0,240,255,.1);
  border-top-color: ${ACCENT};
  border-radius: 50%;
  animation: ad-spin .7s linear infinite;
}
@keyframes ad-spin { to { transform: rotate(360deg); } }

/* ── Hero stat ── */
.ad-hero-stat {
  padding: 12px 0;
  border-bottom: 1px solid rgba(255,255,255,.04);
}
.ad-hero-stat:last-child { border-bottom: none; }
.ad-hero-stat-label {
  font-family: 'Share Tech Mono', monospace;
  font-size: 9px;
  letter-spacing: 2px;
  text-transform: uppercase;
  color: rgba(255,255,255,.25);
  margin-bottom: 4px;
}
.ad-hero-stat-value {
  font-size: 15px;
  color: rgba(255,255,255,.75);
  line-height: 1.5;
}
`;

/* ═══ MAIN COMPONENT ═══ */

export default function AssessmentDashboard() {
  const [loading, setLoading] = useState(true);
  const [authUser, setAuthUser] = useState<any>(null);
  const [raw, setRaw] = useState<Record<string, RawRow | null>>({
    HEXACO: null, ENNEAGRAM: null, STRENGTHS: null, CAREER: null, DARK_TRIAD: null, VALUES: null,
  });

  useEffect(() => {
    (async () => {
      const { data: { user: u } } = await supabase.auth.getUser();
      if (!u) { window.location.href = '/auth'; return; }
      setAuthUser(u);
      const { data: rows } = await supabase
        .from('user_psychometrics')
        .select('test_type,raw_scores,percentile_scores,report')
        .eq('user_id', u.id)
        .order('created_at', { ascending: false });
      if (rows?.length) {
        const m: Record<string, RawRow | null> = {
          HEXACO: null, ENNEAGRAM: null, STRENGTHS: null, CAREER: null, DARK_TRIAD: null, VALUES: null,
        };
        for (const r of rows) if (m[r.test_type] === null) m[r.test_type] = r;
        setRaw(m);
      }
      setLoading(false);
    })();
  }, []);

  /* ── Derived data ── */
  const done = Object.values(raw).filter(Boolean).length;

  const hexPct: Record<string, number> = raw.HEXACO?.percentile_scores ?? {};
  const hexBars = HEX_DIMS.map(k => ({
    k, label: HEX_FULL[k],
    pct: Math.round(hexPct[k] ?? 0),
  }));

  const ennR = raw.ENNEAGRAM?.report;
  const ennN: number | null = ennR?.primary_type?.id ?? ennR?.primary_type?.type ?? null;

  const top5: any[] = raw.STRENGTHS?.raw_scores?.top_5 ?? [];

  const careerRep = raw.CAREER ? (raw.CAREER.report ?? generateCareerReport(raw.CAREER.raw_scores)) : null;
  const holland: string = careerRep?.holland_code ?? '';

  const topVals: any[] = (raw.VALUES?.raw_scores?.top_values ?? raw.VALUES?.report?.top_values ?? raw.VALUES?.raw_scores?.sorted_values ?? []).slice(0, 5);

  const dtDims = raw.DARK_TRIAD?.raw_scores?.dimensions ?? {};
  const dtTraits = ['machiavellianism', 'narcissism', 'psychopathy'].map(k => {
    const v = dtDims[k]?.raw_score ?? 0;
    const pct = v <= 5 ? Math.round(((v - 1) / 4) * 100) : Math.round(v);
    return { k, label: DT_LABEL[k], pct: Math.max(0, Math.min(100, pct)) };
  }).sort((a, b) => b.pct - a.pct);

  /* ── Insight generation ── */
  const insights: DashboardInsights = generateInsights({
    ennType: ennN,
    hexBars: raw.HEXACO ? hexBars : [],
    top5,
    dtTraits: raw.DARK_TRIAD ? dtTraits : [],
    topVals,
    holland,
    done,
  });

  const hasData = done > 0;

  /* ── Loading ── */
  if (loading) return (
    <div className="ad-loading">
      <style dangerouslySetInnerHTML={{ __html: STYLES }} />
      <div style={{ textAlign: 'center' }}>
        <div className="ad-spinner" style={{ margin: '0 auto 16px' }} />
        <div className="ad-mono" style={{ color: 'rgba(0,240,255,.3)' }}>LOADING PROFILE</div>
      </div>
    </div>
  );

  /* ── Render ── */
  return (
    <div className="ad-wrap">
      <style dangerouslySetInnerHTML={{ __html: STYLES }} />

      {/* NAV */}
      <nav className="ad-nav">
        <a href="/" className="ad-nav-brand">PSYCHER</a>
        <div className="ad-nav-links">
          <a href="/user-profile-tests.html" className="ad-nav-link">Tests</a>
          <a href="/character" className="ad-nav-link">Character</a>
          <button
            className="ad-nav-link"
            onClick={async () => { await supabase.auth.signOut(); window.location.href = '/'; }}
          >
            Sign out
          </button>
        </div>
      </nav>

      <div className="ad-container">

        {/* COMPLETENESS INDICATOR */}
        <div className="ad-progress">
          {[...Array(6)].map((_, i) => (
            <div key={i} className={`ad-progress-dot ${i < done ? 'ad-progress-dot-filled' : ''}`} />
          ))}
        </div>

        {/* ════════════════════════════════════════════════════════════ */}
        {/* SECTION 1 — IDENTITY (Hero) */}
        {/* ════════════════════════════════════════════════════════════ */}
        <div style={{ marginBottom: 56 }}>
          <span className="ad-label">Section 01 — Identity</span>
          {hasData ? (
            <>
              <h1 className="ad-h1">{insights.identity.headline}</h1>

              <div className="ad-hero-stat">
                <div className="ad-hero-stat-label">Core Advantage</div>
                <div className="ad-hero-stat-value">{insights.identity.advantage}</div>
              </div>
              <div className="ad-hero-stat">
                <div className="ad-hero-stat-label">Core Risk</div>
                <div className="ad-hero-stat-value" style={{ color: 'rgba(255,100,100,.7)' }}>
                  {insights.identity.risk}
                </div>
              </div>
              <div className="ad-hero-stat">
                <div className="ad-hero-stat-label">Highest Leverage for Growth</div>
                <div className="ad-hero-stat-value" style={{ color: `rgba(0,240,255,.65)` }}>
                  {insights.identity.leverage}
                </div>
              </div>
            </>
          ) : (
            <div className="ad-empty">
              <h1 className="ad-h1" style={{ color: 'rgba(255,255,255,.15)' }}>Your identity profile is empty.</h1>
              <div className="ad-empty-text">Complete at least one assessment to reveal who you are.</div>
              <a href="/user-profile-tests.html" className="ad-cta">Begin assessment</a>
            </div>
          )}
        </div>

        {!hasData && (
          <div style={{ textAlign: 'center', padding: '60px 0' }}>
            <div className="ad-body-sm">All sections below unlock as you complete assessments.</div>
          </div>
        )}

        {hasData && (
          <>
            <div className="ad-divider" />

            {/* ════════════════════════════════════════════════════════════ */}
            {/* SECTION 2 — DRIVERS */}
            {/* ════════════════════════════════════════════════════════════ */}
            <Section id="drivers" label="Section 02 — Motivation" headline="What drives you" defaultOpen>
              <p className="ad-body-lg" style={{ marginBottom: 20 }}>{insights.drivers.narrative}</p>

              {insights.drivers.gives.length > 0 && (
                <div style={{ marginBottom: 20 }}>
                  <span className="ad-mono" style={{ color: 'rgba(52,211,153,.6)', display: 'block', marginBottom: 10 }}>WHAT GIVES ENERGY</span>
                  {insights.drivers.gives.map((g, i) => (
                    <div key={i} className="ad-bullet">
                      <div className="ad-bullet-dot" style={{ background: '#34d399' }} />
                      <span className="ad-body">{g}</span>
                    </div>
                  ))}
                </div>
              )}

              {insights.drivers.drains.length > 0 && (
                <div>
                  <span className="ad-mono" style={{ color: 'rgba(239,68,68,.5)', display: 'block', marginBottom: 10 }}>WHAT DRAINS ENERGY</span>
                  {insights.drivers.drains.map((d, i) => (
                    <div key={i} className="ad-bullet">
                      <div className="ad-bullet-dot ad-bullet-dot-warn" />
                      <span className="ad-body">{d}</span>
                    </div>
                  ))}
                </div>
              )}
            </Section>

            <div className="ad-divider" />

            {/* ════════════════════════════════════════════════════════════ */}
            {/* SECTION 3 — RISK ZONE */}
            {/* ════════════════════════════════════════════════════════════ */}
            <Section id="risk" label="Section 03 — Risk" headline="Where you are dangerous" accentBorder>
              {insights.riskZone.patterns.length > 0 && (
                <div style={{ marginBottom: 24 }}>
                  <span className="ad-mono" style={{ color: 'rgba(255,0,92,.5)', display: 'block', marginBottom: 12 }}>BEHAVIORAL FAILURE PATTERNS</span>
                  {insights.riskZone.patterns.map((p, i) => (
                    <div key={i} className="ad-bullet" style={{ marginBottom: 12 }}>
                      <div className="ad-bullet-dot ad-bullet-dot-warn" />
                      <span className="ad-body">{p}</span>
                    </div>
                  ))}
                </div>
              )}

              {insights.riskZone.sabotage.length > 0 && (
                <div style={{ marginBottom: 24 }}>
                  <span className="ad-mono" style={{ color: 'rgba(255,0,92,.4)', display: 'block', marginBottom: 12 }}>HOW YOU SABOTAGE YOURSELF</span>
                  {insights.riskZone.sabotage.map((s, i) => (
                    <div key={i} className="ad-bullet" style={{ marginBottom: 12 }}>
                      <div className="ad-bullet-dot ad-bullet-dot-warn" />
                      <span className="ad-body">{s}</span>
                    </div>
                  ))}
                </div>
              )}

              <div style={{ marginTop: 20 }}>
                <span className="ad-mono" style={{ color: 'rgba(255,0,92,.4)', display: 'block', marginBottom: 10 }}>HOW OTHERS EXPERIENCE YOU UNDER PRESSURE</span>
                <p className="ad-body" style={{ color: 'rgba(255,255,255,.55)' }}>{insights.riskZone.underPressure}</p>
              </div>
            </Section>

            <div className="ad-divider" />

            {/* ════════════════════════════════════════════════════════════ */}
            {/* SECTION 4 — WIN CONDITIONS */}
            {/* ════════════════════════════════════════════════════════════ */}
            <Section id="win" label="Section 04 — Advantage" headline="Where you win">
              {insights.winConditions.environments.length > 0 && (
                <div style={{ marginBottom: 20 }}>
                  <span className="ad-mono" style={{ color: 'rgba(0,240,255,.4)', display: 'block', marginBottom: 10 }}>OPTIMAL ENVIRONMENTS</span>
                  {insights.winConditions.environments.map((e, i) => (
                    <div key={i} className="ad-bullet">
                      <div className="ad-bullet-dot" />
                      <span className="ad-body">{e}</span>
                    </div>
                  ))}
                </div>
              )}

              {insights.winConditions.problemTypes.length > 0 && (
                <div style={{ marginBottom: 20 }}>
                  <span className="ad-mono" style={{ color: 'rgba(0,240,255,.4)', display: 'block', marginBottom: 10 }}>PROBLEMS YOU SOLVE BEST</span>
                  {insights.winConditions.problemTypes.map((p, i) => (
                    <div key={i} className="ad-bullet">
                      <div className="ad-bullet-dot" />
                      <span className="ad-body">{p}</span>
                    </div>
                  ))}
                </div>
              )}

              {insights.winConditions.dominance.length > 0 && (
                <div>
                  <span className="ad-mono" style={{ color: 'rgba(0,240,255,.4)', display: 'block', marginBottom: 10 }}>STRATEGIC DOMINANCE</span>
                  {insights.winConditions.dominance.map((d, i) => (
                    <div key={i} className="ad-bullet">
                      <div className="ad-bullet-dot" />
                      <span className="ad-body">{d}</span>
                    </div>
                  ))}
                </div>
              )}

              {insights.winConditions.environments.length === 0 && insights.winConditions.problemTypes.length === 0 && (
                <div className="ad-empty">
                  <div className="ad-empty-text">Complete the Enneagram or Strengths assessment to reveal win conditions.</div>
                  <a href="/user-profile-tests.html" className="ad-cta">Take assessment</a>
                </div>
              )}
            </Section>

            <div className="ad-divider" />

            {/* ════════════════════════════════════════════════════════════ */}
            {/* SECTION 5 — DECISION PROTOCOL */}
            {/* ════════════════════════════════════════════════════════════ */}
            <Section id="protocol" label="Section 05 — Protocol" headline="How you should make decisions">
              {insights.decisionProtocol.rules.length > 0 && (
                <div style={{ marginBottom: 24 }}>
                  <span className="ad-mono" style={{ color: 'rgba(0,240,255,.4)', display: 'block', marginBottom: 12 }}>BEHAVIORAL RULES</span>
                  {insights.decisionProtocol.rules.map((r, i) => (
                    <div key={i} className="ad-rule">
                      <span className="ad-body" style={{ color: 'rgba(255,255,255,.6)' }}>
                        <span className="ad-mono" style={{ color: 'rgba(0,240,255,.3)', marginRight: 8 }}>{String(i + 1).padStart(2, '0')}</span>
                        {r}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {insights.decisionProtocol.antiPatterns.length > 0 && (
                <div style={{ marginBottom: 24 }}>
                  <span className="ad-mono" style={{ color: 'rgba(255,0,92,.4)', display: 'block', marginBottom: 12 }}>ANTI-PATTERNS TO AVOID</span>
                  {insights.decisionProtocol.antiPatterns.map((a, i) => (
                    <div key={i} className="ad-bullet" style={{ marginBottom: 10 }}>
                      <div className="ad-bullet-dot ad-bullet-dot-warn" />
                      <span className="ad-body" style={{ color: 'rgba(255,255,255,.5)' }}>{a}</span>
                    </div>
                  ))}
                </div>
              )}

              {insights.decisionProtocol.ifThen.length > 0 && (
                <div>
                  <span className="ad-mono" style={{ color: 'rgba(0,240,255,.4)', display: 'block', marginBottom: 12 }}>IF–THEN LOGIC</span>
                  {insights.decisionProtocol.ifThen.map((it, i) => (
                    <div key={i} className="ad-if-then">{it}</div>
                  ))}
                </div>
              )}

              {insights.decisionProtocol.rules.length === 0 && (
                <div className="ad-empty">
                  <div className="ad-empty-text">Complete assessments to generate your decision protocol.</div>
                  <a href="/user-profile-tests.html" className="ad-cta">Take assessment</a>
                </div>
              )}
            </Section>

            <div className="ad-divider" />

            {/* ════════════════════════════════════════════════════════════ */}
            {/* SECTION 6 — WORK ENVIRONMENT FIT */}
            {/* ════════════════════════════════════════════════════════════ */}
            <Section id="workfit" label="Section 06 — Environment" headline="Where you should and should not work">
              {(insights.workFit.good.teams.length > 0 || insights.workFit.bad.cultures.length > 0) ? (
                <div className="ad-cols">
                  <div>
                    <div className="ad-col-header" style={{ color: 'rgba(52,211,153,.6)' }}>Good fit</div>

                    {insights.workFit.good.teams.length > 0 && (
                      <div style={{ marginBottom: 16 }}>
                        <span className="ad-mono" style={{ color: 'rgba(255,255,255,.2)', display: 'block', marginBottom: 8 }}>TEAM TYPES</span>
                        {insights.workFit.good.teams.map((t, i) => (
                          <div key={i} className="ad-bullet">
                            <div className="ad-bullet-dot" style={{ background: '#34d399' }} />
                            <span className="ad-body-sm">{t}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    {insights.workFit.good.orgs.length > 0 && (
                      <div style={{ marginBottom: 16 }}>
                        <span className="ad-mono" style={{ color: 'rgba(255,255,255,.2)', display: 'block', marginBottom: 8 }}>ORGANIZATIONS</span>
                        {insights.workFit.good.orgs.map((o, i) => (
                          <div key={i} className="ad-bullet">
                            <div className="ad-bullet-dot" style={{ background: '#34d399' }} />
                            <span className="ad-body-sm">{o}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    {insights.workFit.good.roles.length > 0 && (
                      <div>
                        <span className="ad-mono" style={{ color: 'rgba(255,255,255,.2)', display: 'block', marginBottom: 8 }}>ROLES</span>
                        {insights.workFit.good.roles.map((r, i) => (
                          <div key={i} className="ad-bullet">
                            <div className="ad-bullet-dot" style={{ background: '#34d399' }} />
                            <span className="ad-body-sm">{r}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div>
                    <div className="ad-col-header" style={{ color: 'rgba(255,0,92,.5)' }}>Bad fit</div>

                    {insights.workFit.bad.cultures.length > 0 && (
                      <div style={{ marginBottom: 16 }}>
                        <span className="ad-mono" style={{ color: 'rgba(255,255,255,.2)', display: 'block', marginBottom: 8 }}>CULTURES</span>
                        {insights.workFit.bad.cultures.map((c, i) => (
                          <div key={i} className="ad-bullet">
                            <div className="ad-bullet-dot ad-bullet-dot-warn" />
                            <span className="ad-body-sm">{c}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    {insights.workFit.bad.mgmt.length > 0 && (
                      <div style={{ marginBottom: 16 }}>
                        <span className="ad-mono" style={{ color: 'rgba(255,255,255,.2)', display: 'block', marginBottom: 8 }}>MANAGEMENT STYLES</span>
                        {insights.workFit.bad.mgmt.map((m, i) => (
                          <div key={i} className="ad-bullet">
                            <div className="ad-bullet-dot ad-bullet-dot-warn" />
                            <span className="ad-body-sm">{m}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    {insights.workFit.bad.roles.length > 0 && (
                      <div>
                        <span className="ad-mono" style={{ color: 'rgba(255,255,255,.2)', display: 'block', marginBottom: 8 }}>ROLE ARCHETYPES</span>
                        {insights.workFit.bad.roles.map((r, i) => (
                          <div key={i} className="ad-bullet">
                            <div className="ad-bullet-dot ad-bullet-dot-warn" />
                            <span className="ad-body-sm">{r}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="ad-empty">
                  <div className="ad-empty-text">Complete the Enneagram or Career assessment for environment fit analysis.</div>
                  <a href="/user-profile-tests.html" className="ad-cta">Take assessment</a>
                </div>
              )}
            </Section>

            <div className="ad-divider" />

            {/* ════════════════════════════════════════════════════════════ */}
            {/* SECTION 7 — DATA & EXPLANATION */}
            {/* ════════════════════════════════════════════════════════════ */}
            <Section id="data" label="Section 07 — Data" headline="Why this assessment concluded this">
              <p className="ad-body-sm" style={{ marginBottom: 24, color: 'rgba(255,255,255,.3)' }}>
                The conclusions above are derived from the following psychometric data.
                Charts and scores are secondary — they support the narrative, they do not lead it.
              </p>

              {/* HEXACO */}
              {raw.HEXACO && (
                <div style={{ marginBottom: 40 }}>
                  <span className="ad-mono" style={{ color: 'rgba(255,255,255,.2)', display: 'block', marginBottom: 16 }}>HEXACO-60 PERSONALITY DIMENSIONS</span>
                  <div style={{ display: 'flex', gap: 32, alignItems: 'flex-start', flexWrap: 'wrap' }}>
                    <div style={{ flex: '0 0 auto' }}>
                      <MiniRadar data={hexBars.map(h => ({ k: h.k, pct: h.pct }))} />
                    </div>
                    <div style={{ flex: 1, minWidth: 220 }}>
                      {hexBars.map(h => (
                        <DataBar key={h.k} label={h.label} value={h.pct} color={HEX_COLOR[h.k]} />
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* ENNEAGRAM */}
              {ennN && (
                <div style={{ marginBottom: 40 }}>
                  <span className="ad-mono" style={{ color: 'rgba(255,255,255,.2)', display: 'block', marginBottom: 12 }}>ENNEAGRAM</span>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, marginBottom: 8 }}>
                    <span style={{ fontFamily: 'Space Grotesk, sans-serif', fontSize: 32, fontWeight: 800, color: 'rgba(176,143,255,.5)' }}>
                      {ennN}
                    </span>
                    <span className="ad-body-sm" style={{ color: 'rgba(255,255,255,.4)' }}>
                      {ennR?.primary_type?.name ?? `Type ${ennN}`}
                      {ennR?.wing ? ` w${ennR.wing}` : ''}
                    </span>
                  </div>
                  {ennR?.primary_type?.core_motivation && (
                    <p className="ad-body-sm" style={{ color: 'rgba(255,255,255,.3)' }}>
                      Core motivation: {ennR.primary_type.core_motivation}
                    </p>
                  )}
                </div>
              )}

              {/* DARK TRIAD */}
              {raw.DARK_TRIAD && (
                <div style={{ marginBottom: 40 }}>
                  <span className="ad-mono" style={{ color: 'rgba(255,255,255,.2)', display: 'block', marginBottom: 12 }}>DARK TRIAD SD3</span>
                  {dtTraits.map(t => (
                    <DataBar key={t.k} label={t.label} value={t.pct} color={
                      t.k === 'machiavellianism' ? '#f97316' : t.k === 'narcissism' ? '#fbbf24' : '#ef4444'
                    } />
                  ))}
                </div>
              )}

              {/* STRENGTHS */}
              {top5.length > 0 && (
                <div style={{ marginBottom: 40 }}>
                  <span className="ad-mono" style={{ color: 'rgba(255,255,255,.2)', display: 'block', marginBottom: 12 }}>TOP 5 STRENGTHS</span>
                  {top5.map((t: any, i: number) => (
                    <div key={i} style={{ display: 'flex', gap: 10, alignItems: 'baseline', marginBottom: 8 }}>
                      <span className="ad-mono" style={{ color: 'rgba(255,255,255,.15)', width: 20, textAlign: 'right', flexShrink: 0 }}>
                        {i + 1}
                      </span>
                      <span className="ad-body-sm" style={{ color: 'rgba(255,255,255,.5)' }}>
                        {t.name ?? t.name_en}
                      </span>
                      <span className="ad-mono" style={{ color: 'rgba(255,255,255,.2)', marginLeft: 'auto' }}>
                        {t.category ?? t.domain ?? ''}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {/* CAREER / HOLLAND */}
              {holland && (
                <div style={{ marginBottom: 40 }}>
                  <span className="ad-mono" style={{ color: 'rgba(255,255,255,.2)', display: 'block', marginBottom: 12 }}>CAREER — HOLLAND CODE</span>
                  <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
                    {holland.split('').map((c, i) => (
                      <span key={i} style={{
                        fontFamily: 'Space Grotesk, sans-serif', fontSize: 20, fontWeight: 700,
                        width: 36, height: 36, display: 'flex', alignItems: 'center', justifyContent: 'center',
                        borderRadius: 4, background: 'rgba(0,240,255,.04)', border: '1px solid rgba(0,240,255,.12)',
                        color: 'rgba(0,240,255,.5)',
                      }}>
                        {c}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* VALUES */}
              {topVals.length > 0 && (
                <div style={{ marginBottom: 20 }}>
                  <span className="ad-mono" style={{ color: 'rgba(255,255,255,.2)', display: 'block', marginBottom: 12 }}>TOP VALUES</span>
                  {topVals.map((v: any, i: number) => (
                    <div key={i} style={{ display: 'flex', gap: 10, alignItems: 'baseline', marginBottom: 8 }}>
                      <span className="ad-mono" style={{ color: 'rgba(255,255,255,.15)', width: 20, textAlign: 'right', flexShrink: 0 }}>
                        {i + 1}
                      </span>
                      <span className="ad-body-sm" style={{ color: 'rgba(255,255,255,.5)' }}>
                        {v.name ?? v.value_name ?? String(v)}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {/* ASSESSMENT COMPLETENESS */}
              <div style={{ marginTop: 32, paddingTop: 20, borderTop: '1px solid rgba(255,255,255,.04)' }}>
                <span className="ad-mono" style={{ color: 'rgba(255,255,255,.15)', display: 'block', marginBottom: 8 }}>ASSESSMENT COMPLETENESS</span>
                <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
                  {(['HEXACO', 'ENNEAGRAM', 'STRENGTHS', 'CAREER', 'DARK_TRIAD', 'VALUES'] as const).map(k => (
                    <span key={k} className="ad-mono" style={{
                      color: raw[k] ? 'rgba(52,211,153,.4)' : 'rgba(255,255,255,.12)',
                      fontSize: 10,
                    }}>
                      {raw[k] ? '■' : '□'} {k.replace('_', ' ')}
                    </span>
                  ))}
                </div>
              </div>
            </Section>

            {/* FOOTER */}
            <div style={{ marginTop: 64, textAlign: 'center' }}>
              <span className="ad-mono" style={{ color: 'rgba(255,255,255,.08)' }}>
                PSYCHER · Assessment Dashboard · {done}/6 tests completed
              </span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
