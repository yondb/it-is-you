import React, { useState, useEffect } from 'react';
import { ArrowLeft } from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ReferenceLine, Cell, ResponsiveContainer
} from 'recharts';
import { supabase } from '../../lib/supabaseClient.js';
import { generateValuesReport } from '../../utils/scoring.js';

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700;800&display=swap');
.vcp-root{font-family:'Space Grotesk',sans-serif;background:#0d0f2b;color:#fff;min-height:100vh;overflow-x:hidden;}
.vcp-root::before{content:'';position:fixed;inset:0;z-index:0;pointer-events:none;background:radial-gradient(ellipse 60% 40% at 15% 20%,rgba(20,184,166,.09) 0%,transparent 65%),radial-gradient(ellipse 50% 50% at 85% 75%,rgba(59,130,246,.1) 0%,transparent 65%);}
.vcp-glass{background:rgba(16,20,56,.6);backdrop-filter:blur(24px) saturate(180%);-webkit-backdrop-filter:blur(24px) saturate(180%);border-radius:20px;position:relative;isolation:isolate;box-shadow:inset 0 1px 0 rgba(255,255,255,.1),0 0 0 1px rgba(255,255,255,.07),0 8px 32px -4px rgba(0,0,0,.6);}
.vcp-glass::before{content:'';position:absolute;inset:0;border-radius:20px;padding:1px;background:linear-gradient(145deg,rgba(255,255,255,.18) 0%,rgba(20,184,166,.15) 35%,rgba(59,130,246,.12) 70%,rgba(255,255,255,.04) 100%);-webkit-mask:linear-gradient(#fff 0 0) content-box,linear-gradient(#fff 0 0);-webkit-mask-composite:xor;mask-composite:exclude;pointer-events:none;}
@keyframes spinLoader{to{transform:rotate(360deg);}}
`;

const CustomTooltip = ({ active, payload }) => {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div style={{ background:'rgba(16,20,56,.95)', border:'1px solid rgba(255,255,255,.15)', borderRadius:12, padding:'10px 14px', fontFamily:"'Space Grotesk',sans-serif" }}>
      <p style={{ fontWeight:700, color:'#fff', marginBottom:4, fontSize:'.85rem' }}>{d.value}</p>
      <p style={{ color:d.score >= 0 ? '#34d399' : 'rgba(255,255,255,.35)', fontSize:'.8rem' }}>
        {d.score > 0 ? '+' : ''}{d.score.toFixed(2)} względem Twojej średniej
      </p>
    </div>
  );
};

export default function ValuesChartPage() {
  const [report,  setReport]  = useState(null);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState(null);

  useEffect(() => { loadResults(); }, []);

  const loadResults = async () => {
    try {
      const { data: { user }, error: ue } = await supabase.auth.getUser();
      if (ue || !user) throw new Error('Nie jesteś zalogowany');
      const { data, error: fe } = await supabase.from('user_psychometrics').select('*')
        .eq('user_id', user.id).eq('test_type', 'VALUES')
        .order('completed_at', { ascending: false }).limit(1);
      if (fe) throw fe;
      if (!data?.length) { setError('Nie znaleziono wyników testu.'); setLoading(false); return; }
      const scoresData = data[0].raw_scores || {};
      const fullReport = generateValuesReport(scoresData);
      setReport({ ...fullReport, completed_at: data[0].completed_at });
      setLoading(false);
    } catch (err) { setError(err.message); setLoading(false); }
  };

  if (loading) return (
    <><style>{CSS}</style>
    <div className="vcp-root" style={{display:'flex',alignItems:'center',justifyContent:'center',minHeight:'100vh'}}>
      <div style={{textAlign:'center'}}>
        <div style={{width:44,height:44,border:'3px solid rgba(20,184,166,.3)',borderTopColor:'#14b8a6',borderRadius:'50%',animation:'spinLoader 1s linear infinite',margin:'0 auto 16px'}}/>
        <p style={{color:'rgba(255,255,255,.4)',fontSize:13}}>Ładowanie wykresu...</p>
      </div>
    </div></>
  );

  if (error || !report) return (
    <><style>{CSS}</style>
    <div className="vcp-root" style={{display:'flex',alignItems:'center',justifyContent:'center',padding:24,minHeight:'100vh'}}>
      <div className="vcp-glass" style={{padding:40,textAlign:'center',maxWidth:380}}>
        <div style={{fontSize:44,marginBottom:16}}>⚠️</div>
        <p style={{color:'rgba(255,255,255,.7)',marginBottom:24}}>{error || 'Brak danych'}</p>
        <button onClick={()=>window.location.href='/user-profile-tests.html'} style={{background:'linear-gradient(135deg,#0d4f4a,#14b8a6)',color:'#fff',border:'none',borderRadius:10,padding:'12px 24px',fontWeight:700,cursor:'pointer',fontFamily:'inherit',fontSize:14}}>Wróć</button>
      </div>
    </div></>
  );

  return (
    <><style>{CSS}</style>
    <div className="vcp-root">
      <nav style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'14px 40px',borderBottom:'1px solid rgba(255,255,255,.05)',backdropFilter:'blur(20px)',position:'sticky',top:0,zIndex:100,background:'rgba(13,15,43,.88)'}}>
        <button onClick={()=>window.location.href='/test/values/results'} style={{display:'flex',alignItems:'center',gap:8,background:'none',border:'none',color:'rgba(255,255,255,.5)',cursor:'pointer',fontFamily:'inherit',fontSize:14,fontWeight:500}} onMouseEnter={e=>e.currentTarget.style.color='#fff'} onMouseLeave={e=>e.currentTarget.style.color='rgba(255,255,255,.5)'}>
          <ArrowLeft size={18}/> Pełne wyniki
        </button>
        <span style={{fontSize:11,fontWeight:600,letterSpacing:'3px',textTransform:'uppercase',color:'rgba(255,255,255,.25)'}}>Wartości — Wykres</span>
      </nav>

      <div style={{maxWidth:900,margin:'0 auto',padding:'48px 24px 80px',position:'relative',zIndex:1}}>
        <header style={{textAlign:'center',marginBottom:32}}>
          <div style={{display:'inline-flex',alignItems:'center',gap:8,padding:'8px 18px',borderRadius:100,background:'rgba(20,184,166,.1)',border:'1px solid rgba(20,184,166,.28)',fontSize:13,fontWeight:600,color:'#14b8a6',letterSpacing:'.5px',marginBottom:14}}>🧭 Kompas Wartości</div>
          <h1 style={{fontSize:28,fontWeight:800,letterSpacing:'-.5px',margin:'0 0 4px'}}>Twój System <span style={{color:'#14b8a6'}}>Wartości</span></h1>
          <p style={{fontSize:13,color:'rgba(255,255,255,.35)'}}>
            Metoda MRAT (Schwartz PVQ) · Ukończono {new Date(report.completed_at).toLocaleDateString('pl-PL')}
          </p>
          <div style={{display:'flex',flexWrap:'wrap',gap:8,justifyContent:'center',marginTop:16}}>
            {report.top_3?.map((v,i) => (
              <span key={v.id} style={{display:'inline-flex',alignItems:'center',gap:6,padding:'6px 14px',borderRadius:100,fontSize:'.78rem',fontWeight:600,background:`${v.color}22`,border:`1px solid ${v.color}50`,color:v.color}}>
                <span style={{width:18,height:18,borderRadius:'50%',background:v.color,display:'inline-flex',alignItems:'center',justifyContent:'center',fontSize:'.62rem',fontWeight:800,color:'#000'}}>{i+1}</span>
                {v.name}
              </span>
            ))}
          </div>
        </header>

        <div className="vcp-glass" style={{padding:'28px 24px'}}>
          <h2 style={{fontSize:'1rem',fontWeight:700,marginBottom:20,display:'flex',alignItems:'center',gap:8,color:'rgba(255,255,255,.85)'}}>
            <span>📊</span> Twój System Wartości
          </h2>
          <ResponsiveContainer width="100%" height={560}>
            <BarChart data={report.chart_data} layout="vertical" margin={{top:4,right:24,left:140,bottom:4}}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,.06)" horizontal={false}/>
              <XAxis type="number" domain={[-3,3]} ticks={[-3,-2,-1,0,1,2,3]} stroke="rgba(255,255,255,.15)" tick={{fill:'rgba(255,255,255,.35)',fontSize:11,fontFamily:"'Space Grotesk',sans-serif"}}/>
              <YAxis type="category" dataKey="value" stroke="transparent" tick={{fill:'rgba(255,255,255,.65)',fontSize:12,fontFamily:"'Space Grotesk',sans-serif"}} width={132}/>
              <Tooltip content={<CustomTooltip/>}/>
              <ReferenceLine x={0} stroke="rgba(255,255,255,.3)" strokeWidth={1.5} strokeDasharray="5 4" label={{value:'Średnia',position:'insideTopRight',fill:'rgba(255,255,255,.3)',fontSize:10}}/>
              <Bar dataKey="score" radius={[0,5,5,0]}>
                {report.chart_data?.map((entry,i) => (
                  <Cell key={`cell-${i}`} fill={entry.score >= 0 ? entry.color : '#475569'} fillOpacity={entry.score >= 0 ? 0.9 : 0.35}/>
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
          <div style={{display:'flex',justifyContent:'center',gap:24,marginTop:12,flexWrap:'wrap'}}>
            <span style={{display:'flex',alignItems:'center',gap:7,fontSize:'.72rem',color:'rgba(255,255,255,.4)'}}>
              <span style={{width:14,height:14,borderRadius:3,background:'#14b8a6',display:'inline-block'}}/> Kolorowe = powyżej Twojej średniej
            </span>
            <span style={{display:'flex',alignItems:'center',gap:7,fontSize:'.72rem',color:'rgba(255,255,255,.4)'}}>
              <span style={{width:14,height:14,borderRadius:3,background:'#475569',opacity:.4,display:'inline-block'}}/> Szare = poniżej Twojej średniej
            </span>
          </div>
        </div>
      </div>
    </div></>
  );
}
