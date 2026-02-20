import React, { useState, useEffect } from 'react';
import { ArrowLeft } from 'lucide-react';
import { supabase } from '../../lib/supabaseClient.js';

const ACCENT = {
  honesty_humility:  { plName:'Szczerość',      color:'#38b6ff', gradient:'linear-gradient(90deg,#1a6aff,#38b6ff)', glow:'rgba(56,182,255,.5)' },
  emotionality:      { plName:'Emocjonalność',  color:'#ff9532', gradient:'linear-gradient(90deg,#a04000,#ff9532)', glow:'rgba(255,149,50,.5)' },
  extraversion:      { plName:'Ekstrawersja',    color:'#b08fff', gradient:'linear-gradient(90deg,#4a28b0,#b08fff)', glow:'rgba(123,94,167,.6)' },
  agreeableness:     { plName:'Ugodowość',       color:'#40e0d0', gradient:'linear-gradient(90deg,#006060,#40e0d0)', glow:'rgba(64,224,208,.5)' },
  conscientiousness: { plName:'Sumienność',      color:'#00e5a0', gradient:'linear-gradient(90deg,#007a50,#00e5a0)', glow:'rgba(0,229,160,.5)' },
  openness:          { plName:'Otwartość',       color:'#e878e0', gradient:'linear-gradient(90deg,#7b1fa2,#e878e0)', glow:'rgba(200,80,192,.5)' },
};

const DIM_ORDER = ['honesty_humility','emotionality','extraversion','agreeableness','conscientiousness','openness'];
const DIM_EMOJI = { honesty_humility:'⚖️', emotionality:'💜', extraversion:'💬', agreeableness:'🤝', conscientiousness:'📋', openness:'✨' };
const DIM_LABEL = { honesty_humility:'Honesty', emotionality:'Emocjonalność', extraversion:'Ekstrawersja', agreeableness:'Ugodowość', conscientiousness:'Sumienność', openness:'Otwartość' };

const CX = 210, CY = 210, MAX_R = 155;
function pt(i, pct) { const a = (i * 60 - 90) * Math.PI / 180; const r = (pct / 100) * MAX_R; return [CX + r * Math.cos(a), CY + r * Math.sin(a)]; }
function ringPts(pct) { return DIM_ORDER.map((_, i) => pt(i, pct).join(',')).join(' '); }

const labelAnchors = [
  { id:'honesty_humility', lx:210, ly:33  },
  { id:'emotionality',     lx:376, ly:100 },
  { id:'extraversion',     lx:376, ly:320 },
  { id:'agreeableness',    lx:210, ly:390 },
  { id:'conscientiousness',lx:44,  ly:320 },
  { id:'openness',         lx:44,  ly:100 },
];

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700;800&display=swap');
.hcp-root{font-family:'Space Grotesk',sans-serif;background:#0d0f2b;color:#fff;min-height:100vh;overflow-x:hidden;}
.hcp-root::before{content:'';position:fixed;inset:0;z-index:0;pointer-events:none;background:radial-gradient(ellipse 60% 40% at 15% 20%,rgba(56,182,255,.1) 0%,transparent 65%),radial-gradient(ellipse 50% 50% at 85% 75%,rgba(123,94,167,.14) 0%,transparent 65%);}
.hcp-glass{background:rgba(16,20,56,.6);backdrop-filter:blur(24px) saturate(180%);-webkit-backdrop-filter:blur(24px) saturate(180%);border-radius:20px;position:relative;isolation:isolate;box-shadow:inset 0 1px 0 rgba(255,255,255,.1),0 0 0 1px rgba(255,255,255,.07),0 8px 32px -4px rgba(0,0,0,.6);}
.hcp-glass::before{content:'';position:absolute;inset:0;border-radius:20px;padding:1px;background:linear-gradient(145deg,rgba(255,255,255,.18) 0%,rgba(56,182,255,.2) 35%,rgba(123,94,167,.15) 70%,rgba(255,255,255,.04) 100%);-webkit-mask:linear-gradient(#fff 0 0) content-box,linear-gradient(#fff 0 0);-webkit-mask-composite:xor;mask-composite:exclude;pointer-events:none;}
.hcp-radar-shape{animation:radarIn 1s cubic-bezier(.22,.68,0,1.1) forwards;}
.hcp-radar-dot{animation:radarIn 1s cubic-bezier(.22,.68,0,1.1) .2s both;}
@keyframes radarIn{from{opacity:0;}to{opacity:1;}}
@keyframes spinLoader{to{transform:rotate(360deg);}}
`;

export default function HexacoChartPage() {
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState(null);

  useEffect(() => { loadResults(); }, []);

  const loadResults = async () => {
    try {
      const { data: { user }, error: ue } = await supabase.auth.getUser();
      if (ue || !user) throw new Error('Nie jesteś zalogowany');
      const { data, error: fe } = await supabase.from('user_psychometrics').select('*')
        .eq('user_id', user.id).eq('test_type', 'HEXACO')
        .order('completed_at', { ascending: false }).limit(1);
      if (fe) throw fe;
      if (!data?.length) { setError('Nie znaleziono wyników testu.'); setLoading(false); return; }
      setResults(data[0]);
      setLoading(false);
    } catch (err) { setError(err.message); setLoading(false); }
  };

  if (loading) return (
    <><style>{CSS}</style>
    <div className="hcp-root" style={{display:'flex',alignItems:'center',justifyContent:'center',minHeight:'100vh'}}>
      <div style={{textAlign:'center'}}>
        <div style={{width:44,height:44,border:'3px solid rgba(56,182,255,.25)',borderTopColor:'#38b6ff',borderRadius:'50%',animation:'spinLoader 1s linear infinite',margin:'0 auto 16px'}}/>
        <p style={{color:'rgba(255,255,255,.4)',fontSize:13}}>Ładowanie wykresu...</p>
      </div>
    </div></>
  );

  if (error || !results) return (
    <><style>{CSS}</style>
    <div className="hcp-root" style={{display:'flex',alignItems:'center',justifyContent:'center',padding:24,minHeight:'100vh'}}>
      <div className="hcp-glass" style={{padding:40,textAlign:'center',maxWidth:380}}>
        <div style={{fontSize:44,marginBottom:16}}>⚠️</div>
        <p style={{color:'rgba(255,255,255,.7)',marginBottom:24}}>{error || 'Brak danych'}</p>
        <button onClick={()=>window.location.href='/user-profile-tests.html'} style={{background:'linear-gradient(135deg,#1a6aff,#38b6ff)',color:'#fff',border:'none',borderRadius:10,padding:'12px 24px',fontWeight:700,cursor:'pointer',fontFamily:'inherit',fontSize:14}}>Wróć</button>
      </div>
    </div></>
  );

  const shapePts = DIM_ORDER.map((id,i) => pt(i, results.percentile_scores[id] ?? 0).join(',')).join(' ');

  return (
    <><style>{CSS}</style>
    <div className="hcp-root">
      <nav style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'14px 40px',borderBottom:'1px solid rgba(255,255,255,.05)',backdropFilter:'blur(20px)',position:'sticky',top:0,zIndex:100,background:'rgba(13,15,43,.88)'}}>
        <button onClick={()=>window.location.href='/test/hexaco/results'} style={{display:'flex',alignItems:'center',gap:8,background:'none',border:'none',color:'rgba(255,255,255,.5)',cursor:'pointer',fontFamily:'inherit',fontSize:14,fontWeight:500}} onMouseEnter={e=>e.currentTarget.style.color='#fff'} onMouseLeave={e=>e.currentTarget.style.color='rgba(255,255,255,.5)'}>
          <ArrowLeft size={18}/> Pełne wyniki
        </button>
        <span style={{fontSize:11,fontWeight:600,letterSpacing:'3px',textTransform:'uppercase',color:'rgba(255,255,255,.25)'}}>HEXACO — Wykres</span>
      </nav>

      <div style={{maxWidth:700,margin:'0 auto',padding:'48px 40px 80px',position:'relative',zIndex:1}}>
        <header style={{textAlign:'center',marginBottom:32}}>
          <div style={{display:'inline-flex',alignItems:'center',gap:8,padding:'8px 18px',borderRadius:100,background:'rgba(56,182,255,.1)',border:'1px solid rgba(56,182,255,.25)',fontSize:13,fontWeight:600,color:'#38b6ff',letterSpacing:'.5px',marginBottom:14}}>🧠 Personality Radar</div>
          <h1 style={{fontSize:28,fontWeight:800,letterSpacing:'-.5px',margin:'0 0 6px'}}>Mapa Osobowości <span style={{color:'#38b6ff'}}>HEXACO</span></h1>
          <p style={{fontSize:13,color:'rgba(255,255,255,.35)'}}>Ukończono {new Date(results.completed_at).toLocaleDateString('pl-PL')}</p>
        </header>

        <div className="hcp-glass" style={{padding:36}}>
          <div style={{display:'flex',justifyContent:'center'}}>
            <svg viewBox="0 0 420 420" style={{width:'100%',maxWidth:420,height:'auto',overflow:'visible'}}>
              <defs>
                <linearGradient id="rg" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#38b6ff" stopOpacity=".35"/>
                  <stop offset="100%" stopColor="#7b5ea7" stopOpacity=".25"/>
                </linearGradient>
              </defs>
              {[20,40,60,80,100].map(p => <polygon key={p} points={ringPts(p)} fill="none" stroke="rgba(255,255,255,.07)" strokeWidth="1"/>)}
              {DIM_ORDER.map((_,i) => { const [ex,ey]=pt(i,100); return <line key={i} x1={CX} y1={CY} x2={ex} y2={ey} stroke="rgba(255,255,255,.1)" strokeWidth="1"/>; })}
              <polygon className="hcp-radar-shape" points={shapePts} fill="url(#rg)" stroke="#38b6ff" strokeWidth="2" style={{filter:'drop-shadow(0 0 12px rgba(56,182,255,.45))'}}/>
              {DIM_ORDER.map((id,i) => { const [px,py]=pt(i,results.percentile_scores[id]??0); return <circle key={id} className="hcp-radar-dot" cx={px} cy={py} r="4" fill="#38b6ff" style={{filter:'drop-shadow(0 0 6px #38b6ff)'}}/>; })}
              {labelAnchors.map(({id,lx,ly}) => {
                const txt=`${DIM_EMOJI[id]} ${DIM_LABEL[id]}`;
                const w=Math.max(txt.length*7.2+16,82);
                return <g key={id}><rect x={lx-w/2} y={ly-12} width={w} height={23} rx="11" fill="rgba(13,15,43,.85)" stroke="rgba(255,255,255,.12)" strokeWidth="1"/><text x={lx} y={ly+4} textAnchor="middle" style={{fontFamily:"'Space Grotesk',sans-serif",fontSize:11,fontWeight:600,fill:'rgba(255,255,255,.75)'}}>{txt}</text></g>;
              })}
            </svg>
          </div>
          <div style={{display:'flex',flexDirection:'column',gap:10,marginTop:28}}>
            {DIM_ORDER.map(id => {
              const ac = ACCENT[id];
              const pct = Math.round(results.percentile_scores[id] ?? 0);
              return (
                <div key={id} style={{display:'flex',alignItems:'center',gap:10}}>
                  <span style={{fontSize:12,fontWeight:600,color:'rgba(255,255,255,.6)',width:108,flexShrink:0}}>{ac.plName}</span>
                  <div style={{flex:1,height:4,background:'rgba(255,255,255,.07)',borderRadius:100,overflow:'visible',position:'relative'}}>
                    <div style={{width:`${pct}%`,height:'100%',background:ac.gradient,boxShadow:`0 0 8px ${ac.glow}`,borderRadius:100}}/>
                  </div>
                  <span style={{fontSize:12,fontWeight:700,minWidth:32,textAlign:'right',color:ac.color}}>{pct}%</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div></>
  );
}
