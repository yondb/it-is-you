import React, { useState, useEffect } from 'react';
import { ArrowLeft } from 'lucide-react';
import { supabase } from '../../lib/supabaseClient.js';
import { DARK_TRIAD_TEST } from '../../data/tests/darkTriad.js';
import { generateDarkTriadReport } from '../../utils/scoring.js';

const DT_ACCENT = {
  psychopathy: {
    plName:'Psychopatia', emoji:'⚡', color:'#e8001c',
    fillGrad:'linear-gradient(90deg,#6b0012,#e8001c,#ff2d55)',
    glow:'rgba(232,0,28,.6)', vsColor:'#ff6060',
    miniFill:'linear-gradient(90deg,#6b0012,#ff2d55)',
  },
  machiavellianism: {
    plName:'Makiawelizm', emoji:'🎭', color:'#ff6230',
    fillGrad:'linear-gradient(90deg,#7a1a00,#ff6230,#ff9060)',
    glow:'rgba(255,98,48,.6)', vsColor:'#ff9060',
    miniFill:'linear-gradient(90deg,#7a1a00,#ff6230)',
  },
  narcissism: {
    plName:'Narcyzm', emoji:'👑', color:'#ffaa00',
    fillGrad:'linear-gradient(90deg,#7a4000,#ffaa00,#ffd060)',
    glow:'rgba(255,170,0,.5)', vsColor:'#ffd060',
    miniFill:'linear-gradient(90deg,#7a4000,#ffaa00)',
  },
};

const RISK_META = {
  high:    { label:'Wysokie ryzyko', badge:'⚠' },
  average: { label:'Średnie ryzyko', badge:'⚡' },
  low:     { label:'Niskie ryzyko',  badge:'✓' },
};

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700;800&display=swap');
.dcp-root{font-family:'Space Grotesk',sans-serif;background:#0d0a1a;color:#fff;min-height:100vh;overflow:clip;position:relative;}
.dcp-root::before{content:'';position:fixed;inset:0;z-index:0;pointer-events:none;background:radial-gradient(ellipse 55% 40% at 10% 15%,rgba(244,63,94,.14) 0%,transparent 60%),radial-gradient(ellipse 45% 50% at 88% 70%,rgba(123,31,162,.16) 0%,transparent 60%),#0d0a1a;}
.dcp-glass{background:rgba(28,10,18,.65);backdrop-filter:blur(24px) saturate(160%);-webkit-backdrop-filter:blur(24px) saturate(160%);border-radius:20px;position:relative;isolation:isolate;box-shadow:inset 0 1px 0 rgba(255,255,255,.08),0 0 0 1px rgba(251,113,133,.1),0 8px 32px -4px rgba(0,0,0,.7);}
.dcp-glass::before{content:'';position:absolute;inset:0;border-radius:20px;padding:1px;background:linear-gradient(145deg,rgba(255,255,255,.12) 0%,rgba(251,113,133,.22) 30%,rgba(123,31,162,.18) 70%,rgba(255,255,255,.03) 100%);-webkit-mask:linear-gradient(#fff 0 0) content-box,linear-gradient(#fff 0 0);-webkit-mask-composite:xor;mask-composite:exclude;pointer-events:none;}
.dcp-scale-fill{height:100%;border-radius:100px;position:relative;transition:width 1.2s cubic-bezier(.22,.68,0,1.1);}
@keyframes spinLoader{to{transform:rotate(360deg);}}
`;

export default function DarkTriadChartPage() {
  const [report,    setReport]    = useState(null);
  const [loading,   setLoading]   = useState(true);
  const [error,     setError]     = useState(null);

  useEffect(() => { loadResults(); }, []);

  const loadResults = async () => {
    try {
      const { data: { session }, error: se } = await supabase.auth.getSession();
      if (se || !session) { setError('Nie jesteś zalogowany'); setLoading(false); return; }
      const { data, error: fe } = await supabase.from('user_psychometrics').select('*')
        .eq('user_id', session.user.id).eq('test_type', 'DARK_TRIAD')
        .order('completed_at', { ascending: false }).limit(1);
      if (fe) throw fe;
      if (!data?.length) { setError('Nie znaleziono wyników testu.'); setLoading(false); return; }

      const testResult = data[0];
      const darkTriadData = testResult.raw_scores || {};
      const dimensions = darkTriadData.dimensions || {};
      const riskLevels = darkTriadData.risk_levels || {};
      const overallRisk = darkTriadData.overall_risk || 'average';
      const highestDim = darkTriadData.highest_dimension || {};

      const fullReport = generateDarkTriadReport({
        test_id: testResult.test_type,
        test_name: 'Dark Triad SD3',
        completed_at: testResult.completed_at,
        dimensions,
        risk_levels: riskLevels,
        overall_risk: overallRisk,
        highest_dimension: highestDim,
        sorted_dimensions: Object.entries(dimensions).map(([id, d]) => {
          const dim = DARK_TRIAD_TEST.dimensions.find(x => x.id === id);
          return { id, name: dim?.name || id, name_en: dim?.name_en || id, icon: dim?.icon || '⚠️', score: d.raw_score, level: d.level };
        }).sort((a, b) => b.score - a.score),
      });

      setReport(fullReport);
      setLoading(false);
    } catch (err) { setError(err.message); setLoading(false); }
  };

  if (loading) return (
    <><style>{CSS}</style>
    <div className="dcp-root" style={{display:'flex',alignItems:'center',justifyContent:'center',minHeight:'100vh'}}>
      <div style={{textAlign:'center'}}>
        <div style={{width:44,height:44,border:'3px solid rgba(251,113,133,.3)',borderTopColor:'#fb7185',borderRadius:'50%',animation:'spinLoader 1s linear infinite',margin:'0 auto 16px'}}/>
        <p style={{color:'rgba(255,255,255,.4)',fontSize:13}}>Ładowanie wykresu...</p>
      </div>
    </div></>
  );

  if (error || !report) return (
    <><style>{CSS}</style>
    <div className="dcp-root" style={{display:'flex',alignItems:'center',justifyContent:'center',padding:24,minHeight:'100vh'}}>
      <div className="dcp-glass" style={{padding:40,textAlign:'center',maxWidth:380}}>
        <div style={{fontSize:44,marginBottom:16}}>⚠️</div>
        <p style={{color:'rgba(255,255,255,.7)',marginBottom:24}}>{error || 'Brak danych'}</p>
        <button onClick={()=>window.location.href='/user-profile-tests.html'} style={{background:'rgba(251,113,133,.15)',border:'1px solid rgba(251,113,133,.4)',color:'#fb7185',padding:'12px 24px',borderRadius:12,cursor:'pointer',fontFamily:'inherit',fontWeight:600}}>Wróć</button>
      </div>
    </div></>
  );

  const dims = report.dimensions || {};
  const sortedIds = Object.keys(dims).sort((a, b) => (dims[b]?.raw_score || 0) - (dims[a]?.raw_score || 0));
  const scores = sortedIds.map(id => dims[id]?.raw_score || 0);
  const avgScore = scores.length ? (scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(2) : '0.00';

  return (
    <><style>{CSS}</style>
    <div className="dcp-root" style={{position:'relative',zIndex:1}}>
      <nav style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'14px 40px',borderBottom:'1px solid rgba(251,113,133,.12)',backdropFilter:'blur(20px)',position:'sticky',top:0,zIndex:100,background:'rgba(13,10,26,.88)'}}>
        <button onClick={()=>window.location.href='/test/dark-triad/results'} style={{display:'flex',alignItems:'center',gap:8,background:'none',border:'none',color:'rgba(255,255,255,.5)',cursor:'pointer',fontFamily:'inherit',fontSize:14,fontWeight:500}} onMouseEnter={e=>e.currentTarget.style.color='#fff'} onMouseLeave={e=>e.currentTarget.style.color='rgba(255,255,255,.5)'}>
          <ArrowLeft size={18}/> Pełne wyniki
        </button>
        <span style={{fontSize:11,fontWeight:600,letterSpacing:'3px',textTransform:'uppercase',color:'rgba(255,255,255,.25)'}}>Dark Triad — Wykres</span>
      </nav>

      <div style={{maxWidth:700,margin:'0 auto',padding:'48px 40px 80px',position:'relative',zIndex:1}}>
        <header style={{textAlign:'center',marginBottom:32}}>
          <div style={{display:'inline-flex',alignItems:'center',gap:8,padding:'8px 18px',borderRadius:100,background:'rgba(244,63,94,.12)',border:'1px solid rgba(244,63,94,.35)',fontSize:13,fontWeight:600,color:'#fb7185',letterSpacing:'.5px',marginBottom:14}}>⚠ Analiza Cienia</div>
          <h1 style={{fontSize:28,fontWeight:800,letterSpacing:'-.5px',margin:'0 0 4px'}}>
            Analiza <span style={{color:'#fb7185'}}>Cienia</span>
          </h1>
          <p style={{fontSize:13,color:'rgba(255,255,255,.35)'}}>
            Dark Triad SD3 · Średni wynik: <strong style={{color:'#fb7185'}}>{avgScore}</strong>
          </p>
        </header>

        <div style={{display:'flex',flexDirection:'column',gap:16}}>
          {sortedIds.map(id => {
            const ac = DT_ACCENT[id];
            const dim = dims[id];
            if (!ac || !dim) return null;

            const norm = DARK_TRIAD_TEST.norms?.[id];
            const pct = Math.round(((dim.raw_score - 1) / 4) * 100);
            const normPct = norm ? Math.round(((norm.mean - 1) / 4) * 100) : 50;
            const riskM = RISK_META[dim.level] || RISK_META.low;
            const vsDiff = norm ? (dim.raw_score - norm.mean).toFixed(2) : '0';

            return (
              <div key={id} className="dcp-glass" style={{padding:'26px 26px 22px',borderRadius:18}}>
                <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:20}}>
                  <div style={{display:'flex',alignItems:'center',gap:14}}>
                    <div style={{width:48,height:48,borderRadius:14,display:'flex',alignItems:'center',justifyContent:'center',fontSize:22,flexShrink:0,background:`${ac.color}18`,border:`1px solid ${ac.color}30`}}>
                      {ac.emoji}
                    </div>
                    <div>
                      <div style={{fontSize:20,fontWeight:800,letterSpacing:-.3,marginBottom:2}}>{ac.plName}</div>
                      <div style={{fontSize:12,color:'rgba(255,255,255,.3)',fontWeight:500}}>Percentyl: {dim.percentile}%</div>
                    </div>
                  </div>
                  <div style={{display:'inline-flex',alignItems:'center',gap:5,padding:'6px 12px',borderRadius:100,fontSize:10,fontWeight:700,letterSpacing:1.5,textTransform:'uppercase',color:dim.level==='high'?'#fb7185':'#ffaa00',background:dim.level==='high'?'rgba(251,113,133,.1)':'rgba(255,170,0,.1)',border:`1px solid ${dim.level==='high'?'rgba(251,113,133,.3)':'rgba(255,170,0,.3)'}`}}>
                    {riskM.badge} {riskM.label}
                  </div>
                </div>

                <div style={{marginBottom:16}}>
                  <div style={{position:'relative'}}>
                    <div style={{display:'flex',justifyContent:'space-between',fontSize:10,color:'rgba(255,255,255,.25)',fontWeight:500,marginBottom:8}}>
                      <span>1.0</span>
                      {norm && <span style={{position:'absolute',left:`${normPct}%`,transform:'translateX(-50%)',color:'rgba(255,255,255,.3)'}}>Norma: {norm.mean}</span>}
                      <span>5.0</span>
                    </div>
                  </div>
                  <div style={{height:10,borderRadius:100,background:'rgba(255,255,255,.06)',position:'relative',overflow:'visible'}}>
                    <div className="dcp-scale-fill" style={{width:`${pct}%`,background:ac.fillGrad,boxShadow:`0 0 14px ${ac.glow}`}}>
                      <div style={{position:'absolute',right:-1,top:'50%',transform:'translateY(-50%)',background:'rgba(10,6,20,.85)',border:'1px solid rgba(255,255,255,.15)',borderRadius:6,padding:'2px 7px',fontSize:11,fontWeight:700,whiteSpace:'nowrap',backdropFilter:'blur(8px)'}}>
                        {dim.raw_score?.toFixed(2)}
                      </div>
                    </div>
                    {norm && <div style={{position:'absolute',top:-2,bottom:-2,width:2,left:`${normPct}%`,background:'rgba(255,255,255,.4)',borderRadius:2,boxShadow:'0 0 6px rgba(255,255,255,.3)'}}/>}
                  </div>
                  <div style={{display:'flex',justifyContent:'space-between',marginTop:8,fontSize:11}}>
                    <span style={{fontWeight:600}}>vs średnia: <span style={{color:ac.vsColor}}>{parseFloat(vsDiff) >= 0 ? '+' : ''}{vsDiff}</span></span>
                    <span style={{color:'rgba(255,255,255,.4)'}}>Percentyl: <strong style={{color:'rgba(255,255,255,.7)'}}>{dim.percentile}%</strong></span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div></>
  );
}
