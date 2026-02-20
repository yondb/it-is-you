import React, { useState, useEffect } from 'react';
import { ArrowLeft } from 'lucide-react';
import { supabase } from '../../lib/supabaseClient.js';
import { generateCareerReport } from '../../utils/scoring.js';

const RIASEC = {
  realistic:     { color:'#ef4444', glow:'rgba(239,68,68,.5)',  bar:'linear-gradient(90deg,#7f1d1d,#ef4444)',  badge:'linear-gradient(135deg,#7f1d1d,#ef4444)' },
  investigative: { color:'#0ea5e9', glow:'rgba(14,165,233,.5)', bar:'linear-gradient(90deg,#0c4a6e,#0ea5e9)', badge:'linear-gradient(135deg,#0c4a6e,#0ea5e9)' },
  artistic:      { color:'#d946ef', glow:'rgba(217,70,239,.5)', bar:'linear-gradient(90deg,#701a75,#d946ef)', badge:'linear-gradient(135deg,#701a75,#d946ef)' },
  social:        { color:'#10b981', glow:'rgba(16,185,129,.5)', bar:'linear-gradient(90deg,#064e3b,#10b981)', badge:'linear-gradient(135deg,#064e3b,#10b981)' },
  enterprising:  { color:'#f59e0b', glow:'rgba(245,158,11,.5)', bar:'linear-gradient(90deg,#78350f,#f59e0b)', badge:'linear-gradient(135deg,#78350f,#f59e0b)' },
  conventional:  { color:'#94a3b8', glow:'rgba(148,163,184,.4)',bar:'linear-gradient(90deg,#1e293b,#94a3b8)', badge:'linear-gradient(135deg,#1e293b,#94a3b8)' },
};
const getR = id => RIASEC[id] || RIASEC.conventional;

const RIASEC_ORDER = ['realistic','investigative','artistic','social','enterprising','conventional'];
const RIASEC_EMOJI = { realistic:'🔧', investigative:'🔬', artistic:'🎨', social:'🤝', enterprising:'📢', conventional:'📋' };
const RIASEC_PL    = { realistic:'Praktyczny', investigative:'Badawczy', artistic:'Twórczy', social:'Społeczny', enterprising:'Przedsiębiorczy', conventional:'Konwencjonalny' };

const R_CX = 210, R_CY = 210, R_MAX = 155;
function radarPt(i, pct) { const a=(i*60-90)*Math.PI/180; const r=(pct/100)*R_MAX; return [R_CX+r*Math.cos(a),R_CY+r*Math.sin(a)]; }
function radarRing(pct) { return RIASEC_ORDER.map((_,i)=>radarPt(i,pct).join(',')).join(' '); }

const radarLabelAnchors = [
  { id:'realistic',     lx:210, ly:33  },
  { id:'investigative', lx:380, ly:100 },
  { id:'artistic',      lx:380, ly:320 },
  { id:'social',        lx:210, ly:390 },
  { id:'enterprising',  lx:44,  ly:320 },
  { id:'conventional',  lx:44,  ly:100 },
];

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700;800&display=swap');
.ccp-root{font-family:'Space Grotesk',sans-serif;background:#0d0f2b;color:#fff;min-height:100vh;overflow-x:hidden;}
.ccp-root::before{content:'';position:fixed;inset:0;z-index:0;pointer-events:none;background:radial-gradient(ellipse 60% 40% at 15% 20%,rgba(52,211,153,.09) 0%,transparent 65%),radial-gradient(ellipse 50% 50% at 85% 75%,rgba(52,211,153,.06) 0%,transparent 65%);}
.ccp-glass{background:rgba(16,20,56,.6);backdrop-filter:blur(24px) saturate(180%);-webkit-backdrop-filter:blur(24px) saturate(180%);border-radius:20px;position:relative;isolation:isolate;box-shadow:inset 0 1px 0 rgba(255,255,255,.1),0 0 0 1px rgba(255,255,255,.07),0 8px 32px -4px rgba(0,0,0,.6);}
.ccp-glass::before{content:'';position:absolute;inset:0;border-radius:20px;padding:1px;background:linear-gradient(145deg,rgba(255,255,255,.18) 0%,rgba(52,211,153,.18) 35%,rgba(52,211,153,.08) 70%,rgba(255,255,255,.04) 100%);-webkit-mask:linear-gradient(#fff 0 0) content-box,linear-gradient(#fff 0 0);-webkit-mask-composite:xor;mask-composite:exclude;pointer-events:none;}
.ccp-radar-shape{animation:radarIn 1s cubic-bezier(.22,.68,0,1.1) forwards;}
.ccp-radar-dot{animation:radarIn 1s cubic-bezier(.22,.68,0,1.1) .2s both;}
@keyframes radarIn{from{opacity:0;}to{opacity:1;}}
@keyframes spinLoader{to{transform:rotate(360deg);}}
`;

export default function CareerChartPage() {
  const [report,    setReport]    = useState(null);
  const [rawScores, setRawScores] = useState(null);
  const [loading,   setLoading]   = useState(true);
  const [error,     setError]     = useState(null);

  useEffect(() => { loadResults(); }, []);

  const loadResults = async () => {
    try {
      const { data: { user }, error: ue } = await supabase.auth.getUser();
      if (ue || !user) throw new Error('Nie jesteś zalogowany');
      const { data, error: fe } = await supabase.from('user_psychometrics').select('*')
        .eq('user_id', user.id).eq('test_type', 'CAREER')
        .order('completed_at', { ascending: false }).limit(1);
      if (fe) throw fe;
      if (!data?.length) { setError('Nie znaleziono wyników testu.'); setLoading(false); return; }
      const scoresData = data[0].raw_scores || {};
      const fullReport = generateCareerReport(scoresData);
      setReport({ ...fullReport, completed_at: data[0].completed_at });
      setRawScores(scoresData);
      setLoading(false);
    } catch (err) { setError(err.message); setLoading(false); }
  };

  if (loading) return (
    <><style>{CSS}</style>
    <div className="ccp-root" style={{display:'flex',alignItems:'center',justifyContent:'center',minHeight:'100vh'}}>
      <div style={{textAlign:'center'}}>
        <div style={{width:44,height:44,border:'3px solid rgba(52,211,153,.3)',borderTopColor:'#34d399',borderRadius:'50%',animation:'spinLoader 1s linear infinite',margin:'0 auto 16px'}}/>
        <p style={{color:'rgba(255,255,255,.4)',fontSize:13}}>Ładowanie wykresu...</p>
      </div>
    </div></>
  );

  if (error || !report) return (
    <><style>{CSS}</style>
    <div className="ccp-root" style={{display:'flex',alignItems:'center',justifyContent:'center',padding:24,minHeight:'100vh'}}>
      <div className="ccp-glass" style={{padding:40,textAlign:'center',maxWidth:380}}>
        <div style={{fontSize:44,marginBottom:16}}>⚠️</div>
        <p style={{color:'rgba(255,255,255,.7)',marginBottom:24}}>{error || 'Brak danych'}</p>
        <button onClick={()=>window.location.href='/user-profile-tests.html'} style={{background:'linear-gradient(135deg,#064e3b,#34d399)',color:'#fff',border:'none',borderRadius:10,padding:'12px 24px',fontWeight:700,cursor:'pointer',fontFamily:'inherit',fontSize:14}}>Wróć</button>
      </div>
    </div></>
  );

  const domType = report.top_3?.[0];
  const domR = domType ? getR(domType.id) : RIASEC.investigative;
  const pctOf = id => Math.round(((rawScores?.all_scores?.[id]?.raw_score ?? 1) - 1) / 4 * 100);
  const shapePts = RIASEC_ORDER.map((id,i) => radarPt(i, pctOf(id)).join(',')).join(' ');

  return (
    <><style>{CSS}</style>
    <div className="ccp-root">
      <nav style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'14px 40px',borderBottom:'1px solid rgba(255,255,255,.05)',backdropFilter:'blur(20px)',position:'sticky',top:0,zIndex:100,background:'rgba(13,15,43,.88)'}}>
        <button onClick={()=>window.location.href='/test/career/results'} style={{display:'flex',alignItems:'center',gap:8,background:'none',border:'none',color:'rgba(255,255,255,.5)',cursor:'pointer',fontFamily:'inherit',fontSize:14,fontWeight:500}} onMouseEnter={e=>e.currentTarget.style.color='#fff'} onMouseLeave={e=>e.currentTarget.style.color='rgba(255,255,255,.5)'}>
          <ArrowLeft size={18}/> Pełne wyniki
        </button>
        <span style={{fontSize:11,fontWeight:600,letterSpacing:'3px',textTransform:'uppercase',color:'rgba(255,255,255,.25)'}}>RIASEC — Wykres</span>
      </nav>

      <div style={{maxWidth:700,margin:'0 auto',padding:'48px 40px 80px',position:'relative',zIndex:1}}>
        <header style={{textAlign:'center',marginBottom:32}}>
          <div style={{display:'inline-flex',alignItems:'center',gap:8,padding:'8px 18px',borderRadius:100,background:'rgba(52,211,153,.1)',border:'1px solid rgba(52,211,153,.28)',fontSize:13,fontWeight:600,color:'#34d399',letterSpacing:'.5px',marginBottom:14}}>💼 Profil Zawodowy</div>
          <h1 style={{fontSize:28,fontWeight:800,letterSpacing:'-.5px',margin:'0 0 4px'}}>Mapa Zainteresowań <span style={{color:'#34d399'}}>RIASEC</span></h1>
          <p style={{fontSize:13,color:'rgba(255,255,255,.35)'}}>
            Kod Hollanda: <strong style={{color:'rgba(255,255,255,.7)'}}>{report.holland_code}</strong>
            {' · '}Ukończono {new Date(report.completed_at).toLocaleDateString('pl-PL')}
          </p>
        </header>

        <div className="ccp-glass" style={{padding:'28px 24px',marginBottom:24}}>
          <div style={{display:'flex',justifyContent:'center'}}>
            <svg viewBox="0 0 420 420" style={{width:'100%',maxWidth:420,height:'auto',overflow:'visible'}}>
              <defs>
                <linearGradient id="crg" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor={domR.color} stopOpacity=".35"/>
                  <stop offset="100%" stopColor="#c084fc" stopOpacity=".2"/>
                </linearGradient>
              </defs>
              {[20,40,60,80,100].map(p => <polygon key={p} points={radarRing(p)} fill="none" stroke="rgba(255,255,255,.07)" strokeWidth="1"/>)}
              {RIASEC_ORDER.map((_,i) => { const [ex,ey]=radarPt(i,100); return <line key={i} x1={R_CX} y1={R_CY} x2={ex} y2={ey} stroke="rgba(255,255,255,.1)" strokeWidth="1"/>; })}
              <polygon className="ccp-radar-shape" points={shapePts} fill="url(#crg)" stroke={domR.color} strokeWidth="2" style={{filter:`drop-shadow(0 0 12px ${domR.glow})`}}/>
              {RIASEC_ORDER.map((id,i) => {
                const [px,py]=radarPt(i,pctOf(id));
                const col=RIASEC[id]?.color??'#38b6ff';
                return <circle key={id} className="ccp-radar-dot" cx={px} cy={py} r="5" fill={col} style={{filter:`drop-shadow(0 0 7px ${col})`}}/>;
              })}
              {radarLabelAnchors.map(({id,lx,ly}) => {
                const txt=`${RIASEC_EMOJI[id]} ${RIASEC_PL[id]}`;
                const w=Math.max(txt.length*6.8+16,82);
                return (
                  <g key={id}><rect x={lx-w/2} y={ly-12} width={w} height={23} rx="11" fill="rgba(13,15,43,.85)" stroke="rgba(255,255,255,.12)" strokeWidth="1"/><text x={lx} y={ly+4} textAnchor="middle" style={{fontFamily:"'Space Grotesk',sans-serif",fontSize:11,fontWeight:600,fill:'rgba(255,255,255,.75)'}}>{txt}</text></g>
                );
              })}
            </svg>
          </div>
          <div style={{display:'flex',flexDirection:'column',gap:10,marginTop:24}}>
            {RIASEC_ORDER
              .map(id => ({ id, score: rawScores?.all_scores?.[id]?.raw_score ?? 1 }))
              .sort((a,b) => b.score - a.score)
              .map(({id,score}) => {
                const r = getR(id);
                const name = rawScores?.all_scores?.[id]?.name ?? RIASEC_PL[id];
                return (
                  <div key={id} style={{display:'flex',alignItems:'center',gap:10}}>
                    <span style={{fontSize:12,fontWeight:600,color:'rgba(255,255,255,.55)',width:120,flexShrink:0}}>{name}</span>
                    <div style={{flex:1,height:4,background:'rgba(255,255,255,.07)',borderRadius:100,overflow:'visible',position:'relative'}}>
                      <div style={{width:`${(score/5)*100}%`,height:'100%',background:r.bar,boxShadow:`0 0 8px ${r.glow}`,borderRadius:100}}/>
                    </div>
                    <span style={{fontSize:12,fontWeight:700,minWidth:28,textAlign:'right',color:r.color}}>{score.toFixed(1)}</span>
                  </div>
                );
              })}
          </div>
        </div>
      </div>
    </div></>
  );
}
