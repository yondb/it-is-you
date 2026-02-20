import React, { useState, useEffect } from 'react';
import { ArrowLeft } from 'lucide-react';
import { supabase } from '../../lib/supabaseClient.js';
import { ENNEAGRAM_TEST } from '../../data/tests/enneagram.js';

const TYPE_ACCENT = {
  1: { name:'Reformista',  color:'#ff6b6b', gradient:'linear-gradient(90deg,#c0392b,#ff6b6b)', glow:'rgba(255,107,107,.5)' },
  2: { name:'Pomocnik',    color:'#ff9ff3', gradient:'linear-gradient(90deg,#8e44ad,#ff9ff3)', glow:'rgba(255,159,243,.5)' },
  3: { name:'Osiągacz',    color:'#ffd32a', gradient:'linear-gradient(90deg,#a0760a,#ffd32a)', glow:'rgba(255,211,42,.5)' },
  4: { name:'Indywidualista', color:'#a29bfe', gradient:'linear-gradient(90deg,#4a0080,#a29bfe)', glow:'rgba(162,155,254,.5)' },
  5: { name:'Badacz',      color:'#55efc4', gradient:'linear-gradient(90deg,#00695c,#55efc4)', glow:'rgba(85,239,196,.5)' },
  6: { name:'Lojalista',   color:'#74b9ff', gradient:'linear-gradient(90deg,#0a3d8a,#74b9ff)', glow:'rgba(116,185,255,.5)' },
  7: { name:'Entuzjasta',  color:'#fd9644', gradient:'linear-gradient(90deg,#a04000,#fd9644)', glow:'rgba(253,150,68,.5)' },
  8: { name:'Wyzywacz',    color:'#ff4757', gradient:'linear-gradient(90deg,#7f0000,#ff4757)', glow:'rgba(255,71,87,.5)' },
  9: { name:'Mediator',    color:'#26de81', gradient:'linear-gradient(90deg,#006633,#26de81)', glow:'rgba(38,222,129,.5)' },
};

const CX = 200, CY = 200, R = 155;
function typePos(t) {
  const a = ((t - 1) / 9 * 360 - 90) * Math.PI / 180;
  return [CX + R * Math.cos(a), CY + R * Math.sin(a)];
}
const INNER_LINES = [[1,4],[4,2],[2,8],[8,5],[5,7],[7,1],[3,6],[6,9],[9,3]];

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700;800&display=swap');
.ecp-root{font-family:'Space Grotesk',sans-serif;background:#0d0f2b;color:#fff;min-height:100vh;overflow-x:hidden;}
.ecp-root::before{content:'';position:fixed;inset:0;z-index:0;pointer-events:none;background:radial-gradient(ellipse 60% 40% at 20% 15%,rgba(217,70,239,.12) 0%,transparent 65%),radial-gradient(ellipse 50% 45% at 80% 80%,rgba(217,70,239,.07) 0%,transparent 65%);}
.ecp-glass{background:rgba(16,20,56,.6);backdrop-filter:blur(24px) saturate(180%);-webkit-backdrop-filter:blur(24px) saturate(180%);border-radius:20px;position:relative;isolation:isolate;box-shadow:inset 0 1px 0 rgba(255,255,255,.1),0 0 0 1px rgba(255,255,255,.07),0 8px 32px -4px rgba(0,0,0,.6);}
.ecp-glass::before{content:'';position:absolute;inset:0;border-radius:20px;padding:1px;background:linear-gradient(145deg,rgba(255,255,255,.18) 0%,rgba(217,70,239,.2) 35%,rgba(217,70,239,.1) 65%,rgba(255,255,255,.04) 100%);-webkit-mask:linear-gradient(#fff 0 0) content-box,linear-gradient(#fff 0 0);-webkit-mask-composite:xor;mask-composite:exclude;pointer-events:none;}
.ecp-bar-fill{height:100%;border-radius:100px;position:relative;transition:width 1s cubic-bezier(.22,.68,0,1.1);}
.ecp-bar-fill::after{content:'';position:absolute;right:-1px;top:50%;transform:translateY(-50%);width:9px;height:9px;border-radius:50%;background:#fff;box-shadow:0 0 8px rgba(255,255,255,.6);}
@keyframes spinLoader{to{transform:rotate(360deg);}}
`;

export default function EnneagramChartPage() {
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState(null);

  useEffect(() => { loadResults(); }, []);

  const loadResults = async () => {
    try {
      const { data: { user }, error: ue } = await supabase.auth.getUser();
      if (ue || !user) throw new Error('Nie jesteś zalogowany');
      const { data, error: fe } = await supabase.from('user_psychometrics').select('*')
        .eq('user_id', user.id).eq('test_type', 'ENNEAGRAM')
        .order('completed_at', { ascending: false }).limit(1);
      if (fe) throw fe;
      if (!data?.length) { setError('Nie znaleziono wyników testu.'); setLoading(false); return; }
      setResults(data[0]);
      setLoading(false);
    } catch (err) { setError(err.message); setLoading(false); }
  };

  if (loading) return (
    <><style>{CSS}</style>
    <div className="ecp-root" style={{display:'flex',alignItems:'center',justifyContent:'center',minHeight:'100vh'}}>
      <div style={{textAlign:'center'}}>
        <div style={{width:44,height:44,border:'3px solid rgba(217,70,239,.25)',borderTopColor:'#d946ef',borderRadius:'50%',animation:'spinLoader 1s linear infinite',margin:'0 auto 16px'}}/>
        <p style={{color:'rgba(255,255,255,.4)',fontSize:13}}>Ładowanie wykresu...</p>
      </div>
    </div></>
  );

  if (error || !results) return (
    <><style>{CSS}</style>
    <div className="ecp-root" style={{display:'flex',alignItems:'center',justifyContent:'center',padding:24,minHeight:'100vh'}}>
      <div className="ecp-glass" style={{padding:40,textAlign:'center',maxWidth:380}}>
        <div style={{fontSize:44,marginBottom:16}}>⚠️</div>
        <p style={{color:'rgba(255,255,255,.7)',marginBottom:24}}>{error || 'Brak danych'}</p>
        <button onClick={()=>window.location.href='/user-profile-tests.html'} style={{background:'linear-gradient(135deg,#7b1fa2,#d946ef)',color:'#fff',border:'none',borderRadius:10,padding:'12px 24px',fontWeight:700,cursor:'pointer',fontFamily:'inherit',fontSize:14}}>Wróć</button>
      </div>
    </div></>
  );

  const primaryType = results.report.primary_type;
  const allScores   = results.raw_scores;
  const ac          = TYPE_ACCENT[primaryType.type] || TYPE_ACCENT[1];
  const maxScore    = Math.max(...Object.values(allScores));

  const sortedTypes = Object.entries(allScores)
    .map(([k, v]) => ({ type: parseInt(k), score: v }))
    .sort((a, b) => b.score - a.score);

  return (
    <><style>{CSS}</style>
    <div className="ecp-root">
      <nav style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'14px 40px',borderBottom:'1px solid rgba(255,255,255,.05)',backdropFilter:'blur(20px)',position:'sticky',top:0,zIndex:100,background:'rgba(13,15,43,.88)'}}>
        <button onClick={()=>window.location.href='/test/enneagram/results'} style={{display:'flex',alignItems:'center',gap:8,background:'none',border:'none',color:'rgba(255,255,255,.5)',cursor:'pointer',fontFamily:'inherit',fontSize:14,fontWeight:500}} onMouseEnter={e=>e.currentTarget.style.color='#fff'} onMouseLeave={e=>e.currentTarget.style.color='rgba(255,255,255,.5)'}>
          <ArrowLeft size={18}/> Pełne wyniki
        </button>
        <span style={{fontSize:11,fontWeight:600,letterSpacing:'3px',textTransform:'uppercase',color:'rgba(255,255,255,.25)'}}>Enneagram — Wykres</span>
      </nav>

      <div style={{maxWidth:700,margin:'0 auto',padding:'48px 40px 80px',position:'relative',zIndex:1}}>
        <header style={{textAlign:'center',marginBottom:32}}>
          <div style={{display:'inline-flex',alignItems:'center',gap:8,padding:'8px 18px',borderRadius:100,background:'#d946ef18',border:'1px solid #d946ef44',fontSize:13,fontWeight:600,color:'#d946ef',letterSpacing:'.5px',marginBottom:14}}>🔮 Enneagram</div>
          <h1 style={{fontSize:28,fontWeight:800,letterSpacing:'-.5px',margin:'0 0 4px'}}>
            Typ {primaryType.type} — <span style={{color:ac.color}}>{primaryType.name}</span>
          </h1>
          <p style={{fontSize:13,color:'rgba(255,255,255,.35)'}}>Ukończono {new Date(results.completed_at).toLocaleDateString('pl-PL')}</p>
        </header>

        <div className="ecp-glass" style={{padding:36,marginBottom:24}}>
          <div style={{display:'flex',justifyContent:'center'}}>
            <svg viewBox="0 0 400 400" style={{width:'100%',maxWidth:380,height:'auto',overflow:'visible'}}>
              <defs>
                <radialGradient id="enGradBg" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="rgba(217,70,239,.08)"/>
                  <stop offset="100%" stopColor="transparent"/>
                </radialGradient>
                <filter id="enGlow">
                  <feGaussianBlur stdDeviation="3" result="blur"/>
                  <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
                </filter>
              </defs>
              <circle cx={CX} cy={CY} r={R+20} fill="url(#enGradBg)"/>
              <circle cx={CX} cy={CY} r={R} fill="none" stroke="rgba(255,255,255,.08)" strokeWidth="1"/>
              <circle cx={CX} cy={CY} r={R*0.6} fill="none" stroke="rgba(255,255,255,.04)" strokeWidth="1"/>
              <circle cx={CX} cy={CY} r={R*0.2} fill="none" stroke="rgba(255,255,255,.03)" strokeWidth="1"/>
              {INNER_LINES.map(([a,b],i) => {
                const [x1,y1]=typePos(a); const [x2,y2]=typePos(b);
                return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="rgba(255,255,255,.07)" strokeWidth="1"/>;
              })}
              {[1,2,3,4,5,6,7,8,9].map(t => {
                const [ex,ey]=typePos(t);
                const score=allScores[t]||allScores[String(t)]||0;
                const pct=maxScore>0?score/maxScore:0;
                const [dx,dy]=[CX+(ex-CX)*pct,CY+(ey-CY)*pct];
                const isPrimary=t===primaryType.type;
                return (
                  <g key={t}>
                    <line x1={CX} y1={CY} x2={ex} y2={ey} stroke="rgba(255,255,255,.05)" strokeWidth="1"/>
                    {isPrimary ? (
                      <line x1={CX} y1={CY} x2={dx} y2={dy} stroke={ac.color} strokeWidth="2.5" style={{filter:`drop-shadow(0 0 6px ${ac.color})`}}/>
                    ) : (
                      <line x1={CX} y1={CY} x2={dx} y2={dy} stroke="rgba(255,255,255,.2)" strokeWidth="1.5"/>
                    )}
                  </g>
                );
              })}
              {[1,2,3,4,5,6,7,8,9].map(t => {
                const [nx,ny]=typePos(t);
                const isPrimary=t===primaryType.type;
                const nodeAc=TYPE_ACCENT[t];
                return (
                  <g key={t}>
                    {isPrimary && <circle cx={nx} cy={ny} r={22} fill={`${ac.color}22`} stroke={ac.color} strokeWidth="1.5" style={{filter:`drop-shadow(0 0 16px ${ac.color})`}}/>}
                    <circle cx={nx} cy={ny} r={isPrimary?14:9} fill={isPrimary?ac.color:`${nodeAc.color}40`} stroke={nodeAc.color} strokeWidth={isPrimary?2:1} style={isPrimary?{filter:`drop-shadow(0 0 12px ${ac.color})`}:{}}/>
                    <text x={nx} y={ny+4} textAnchor="middle" style={{fontFamily:"'Space Grotesk',sans-serif",fontSize:isPrimary?12:9,fontWeight:700,fill:'#fff'}}>{t}</text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        <div className="ecp-glass" style={{padding:28}}>
          <div style={{fontSize:11,fontWeight:600,letterSpacing:'3px',textTransform:'uppercase',color:'rgba(255,255,255,.3)',marginBottom:18}}>Wszystkie Typy</div>
          <div style={{display:'flex',flexDirection:'column',gap:12}}>
            {sortedTypes.map(({type,score}) => {
              const typeAc=TYPE_ACCENT[type]||TYPE_ACCENT[1];
              const typeDef=ENNEAGRAM_TEST.types.find(t=>t.id===type);
              const pct=maxScore>0?(score/maxScore)*100:0;
              const isPrimary=type===primaryType.type;
              return (
                <div key={type}>
                  <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:6}}>
                    <div style={{display:'flex',alignItems:'center',gap:10}}>
                      <div style={{width:28,height:28,borderRadius:'50%',background:`${typeAc.color}20`,border:`1px solid ${typeAc.color}50`,display:'flex',alignItems:'center',justifyContent:'center',fontSize:12,fontWeight:800,color:typeAc.color,flexShrink:0}}>{type}</div>
                      <span style={{fontSize:14,fontWeight:isPrimary?700:500,color:isPrimary?'#fff':'rgba(255,255,255,.6)'}}>
                        Typ {type} – {typeDef?.name}
                        {isPrimary && <span style={{marginLeft:8,fontSize:11,fontWeight:700,color:typeAc.color,background:`${typeAc.color}18`,border:`1px solid ${typeAc.color}40`,padding:'2px 8px',borderRadius:100}}>TWÓJ TYP</span>}
                      </span>
                    </div>
                    <span style={{fontSize:13,fontWeight:700,color:isPrimary?typeAc.color:'rgba(255,255,255,.4)'}}>{score}</span>
                  </div>
                  <div style={{height:4,borderRadius:100,background:'rgba(255,255,255,.07)',overflow:'visible',position:'relative'}}>
                    <div className="ecp-bar-fill" style={{width:`${pct}%`,background:typeAc.gradient,boxShadow:isPrimary?`0 0 12px ${typeAc.glow}`:'none'}}/>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div></>
  );
}
