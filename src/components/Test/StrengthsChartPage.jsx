import React, { useState, useEffect } from 'react';
import { ArrowLeft } from 'lucide-react';
import { supabase } from '../../lib/supabaseClient.js';
import { STRENGTHS_TEST } from '../../data/tests/strengths.js';
import { generateStrengthsReport } from '../../utils/scoring.js';

const CAT = {
  strategic_thinking: {
    color:'#34d399', glow:'rgba(52,211,153,.5)',
    bar:'linear-gradient(90deg,#065f46,#34d399)',
    badge:'linear-gradient(135deg,#065f46,#34d399)',
    shadow:'0 0 0 1px rgba(52,211,153,.35),0 0 30px -4px rgba(52,211,153,.3)',
  },
  executing: {
    color:'#b08fff', glow:'rgba(123,94,167,.6)',
    bar:'linear-gradient(90deg,#4a28b0,#b08fff)',
    badge:'linear-gradient(135deg,#4a28b0,#b08fff)',
    shadow:'0 0 0 1px rgba(123,94,167,.4),0 0 30px -4px rgba(123,94,167,.3)',
  },
  influencing: {
    color:'#fbbf24', glow:'rgba(251,191,36,.5)',
    bar:'linear-gradient(90deg,#78350f,#fbbf24)',
    badge:'linear-gradient(135deg,#78350f,#fbbf24)',
    shadow:'0 0 0 1px rgba(251,191,36,.35),0 0 30px -4px rgba(251,191,36,.25)',
  },
  relationship_building: {
    color:'#60a5fa', glow:'rgba(96,165,250,.5)',
    bar:'linear-gradient(90deg,#1e3a5f,#60a5fa)',
    badge:'linear-gradient(135deg,#1e3a5f,#60a5fa)',
    shadow:'0 0 0 1px rgba(96,165,250,.35),0 0 30px -4px rgba(96,165,250,.3)',
  },
};
const getCat = id => CAT[id] || CAT.strategic_thinking;
const getCategoryInfo = id => STRENGTHS_TEST.categories.find(c => c.id === id);

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700;800&display=swap');
.scp-root{font-family:'Space Grotesk',sans-serif;background:#0d0f2b;color:#fff;min-height:100vh;overflow-x:hidden;}
.scp-root::before{content:'';position:fixed;inset:0;z-index:0;pointer-events:none;background:radial-gradient(ellipse 60% 40% at 15% 20%,rgba(251,191,36,.08) 0%,transparent 65%),radial-gradient(ellipse 50% 50% at 85% 75%,rgba(123,94,167,.12) 0%,transparent 65%);}
.scp-glass{background:rgba(16,20,56,.6);backdrop-filter:blur(24px) saturate(180%);-webkit-backdrop-filter:blur(24px) saturate(180%);border-radius:20px;position:relative;isolation:isolate;box-shadow:inset 0 1px 0 rgba(255,255,255,.1),0 0 0 1px rgba(255,255,255,.07),0 8px 32px -4px rgba(0,0,0,.6);}
.scp-glass::before{content:'';position:absolute;inset:0;border-radius:20px;padding:1px;background:linear-gradient(145deg,rgba(255,255,255,.18) 0%,rgba(251,191,36,.15) 35%,rgba(123,94,167,.12) 70%,rgba(255,255,255,.04) 100%);-webkit-mask:linear-gradient(#fff 0 0) content-box,linear-gradient(#fff 0 0);-webkit-mask-composite:xor;mask-composite:exclude;pointer-events:none;}
.scp-bar-track{height:6px;background:rgba(255,255,255,.07);border-radius:100px;overflow:hidden;}
.scp-bar-fill{height:100%;border-radius:100px;position:relative;transition:width 1s cubic-bezier(.22,.68,0,1.1);}
.scp-bar-fill::after{content:'';position:absolute;right:-1px;top:50%;transform:translateY(-50%);width:9px;height:9px;border-radius:50%;background:#fff;box-shadow:0 0 8px rgba(255,255,255,.6);}
.scp-talent-card{border-radius:20px;position:relative;isolation:isolate;overflow:hidden;background:rgba(16,20,56,.6);backdrop-filter:blur(24px) saturate(180%);transition:transform .28s cubic-bezier(.22,.68,0,1.15),box-shadow .28s ease;cursor:default;}
.scp-talent-card:hover{transform:translateY(-6px);}
.scp-talent-card::before{content:'';position:absolute;inset:0;border-radius:20px;padding:1px;background:linear-gradient(145deg,rgba(255,255,255,.14) 0%,rgba(255,255,255,.06) 50%,rgba(255,255,255,.02) 100%);-webkit-mask:linear-gradient(#fff 0 0) content-box,linear-gradient(#fff 0 0);-webkit-mask-composite:xor;mask-composite:exclude;pointer-events:none;}
.scp-talent-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:20px;margin-bottom:28px;}
@media(max-width:640px){.scp-talent-grid{grid-template-columns:1fr;}}
.scp-rank-badge{width:44px;height:44px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:1.1rem;font-weight:700;color:#fff;flex-shrink:0;}
@keyframes spinLoader{to{transform:rotate(360deg);}}
`;

export default function StrengthsChartPage() {
  const [report,  setReport]  = useState(null);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState(null);

  useEffect(() => { loadResults(); }, []);

  const loadResults = async () => {
    try {
      const { data: { user }, error: ue } = await supabase.auth.getUser();
      if (ue || !user) throw new Error('Nie jesteś zalogowany');
      const { data, error: fe } = await supabase.from('user_psychometrics').select('*')
        .eq('user_id', user.id).eq('test_type', 'STRENGTHS')
        .order('completed_at', { ascending: false }).limit(1);
      if (fe) throw fe;
      if (!data?.length) { setError('Nie znaleziono wyników testu.'); setLoading(false); return; }
      const scoresData = data[0].raw_scores || {};
      if (scoresData.top_5) {
        scoresData.top_5 = scoresData.top_5.map(t => ({
          ...t,
          keywords: typeof t.keywords === 'string' ? t.keywords.split(',').map(k => k.trim()) : (t.keywords || []),
        }));
      }
      const fullReport = generateStrengthsReport(scoresData);
      setReport({ ...fullReport, completed_at: data[0].completed_at });
      setLoading(false);
    } catch (err) { setError(err.message); setLoading(false); }
  };

  if (loading) return (
    <><style>{CSS}</style>
    <div className="scp-root" style={{display:'flex',alignItems:'center',justifyContent:'center',minHeight:'100vh'}}>
      <div style={{textAlign:'center'}}>
        <div style={{width:44,height:44,border:'3px solid rgba(251,191,36,.25)',borderTopColor:'#fbbf24',borderRadius:'50%',animation:'spinLoader 1s linear infinite',margin:'0 auto 16px'}}/>
        <p style={{color:'rgba(255,255,255,.4)',fontSize:13}}>Ładowanie wykresu...</p>
      </div>
    </div></>
  );

  if (error || !report?.top_5) return (
    <><style>{CSS}</style>
    <div className="scp-root" style={{display:'flex',alignItems:'center',justifyContent:'center',padding:24,minHeight:'100vh'}}>
      <div className="scp-glass" style={{padding:40,textAlign:'center',maxWidth:380}}>
        <div style={{fontSize:44,marginBottom:16}}>⚠️</div>
        <p style={{color:'rgba(255,255,255,.7)',marginBottom:24}}>{error || 'Brak danych'}</p>
        <button onClick={()=>window.location.href='/user-profile-tests.html'} style={{background:'linear-gradient(135deg,#92400e,#fbbf24)',color:'#fff',border:'none',borderRadius:10,padding:'12px 24px',fontWeight:700,cursor:'pointer',fontFamily:'inherit',fontSize:14}}>Wróć</button>
      </div>
    </div></>
  );

  return (
    <><style>{CSS}</style>
    <div className="scp-root">
      <nav style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'14px 40px',borderBottom:'1px solid rgba(255,255,255,.05)',backdropFilter:'blur(20px)',position:'sticky',top:0,zIndex:100,background:'rgba(13,15,43,.88)'}}>
        <button onClick={()=>window.location.href='/test/strengths/results'} style={{display:'flex',alignItems:'center',gap:8,background:'none',border:'none',color:'rgba(255,255,255,.5)',cursor:'pointer',fontFamily:'inherit',fontSize:14,fontWeight:500}} onMouseEnter={e=>e.currentTarget.style.color='#fff'} onMouseLeave={e=>e.currentTarget.style.color='rgba(255,255,255,.5)'}>
          <ArrowLeft size={18}/> Pełne wyniki
        </button>
        <span style={{fontSize:11,fontWeight:600,letterSpacing:'3px',textTransform:'uppercase',color:'rgba(255,255,255,.25)'}}>Talenty — Wykres</span>
      </nav>

      <div style={{maxWidth:900,margin:'0 auto',padding:'48px 28px 80px',position:'relative',zIndex:1}}>
        <header style={{textAlign:'center',marginBottom:32}}>
          <div style={{display:'inline-flex',alignItems:'center',gap:8,padding:'8px 18px',borderRadius:100,background:'rgba(251,191,36,.1)',border:'1px solid rgba(251,191,36,.28)',fontSize:13,fontWeight:600,color:'#fbbf24',letterSpacing:'.5px',marginBottom:14}}>🎯 Top 5 Talentów</div>
          <h1 style={{fontSize:28,fontWeight:800,letterSpacing:'-.5px',margin:'0 0 4px',background:'linear-gradient(135deg,#fbbf24,#f97316,#b08fff)',WebkitBackgroundClip:'text',WebkitTextFillColor:'transparent'}}>
            Twoje Top 5 Talentów
          </h1>
          <p style={{fontSize:13,color:'rgba(255,255,255,.35)'}}>Ukończono {new Date(report.completed_at).toLocaleDateString('pl-PL')}</p>
        </header>

        <div className="scp-talent-grid">
          {report.top_5.map((talent, idx) => {
            const catInfo = getCategoryInfo(talent.category);
            const c = getCat(talent.category);
            const scorePct = Math.round((talent.score / 5) * 100);
            return (
              <div key={talent.id} className="scp-talent-card" style={{padding:20,'--cat-color':c.color,boxShadow:'inset 0 1px 0 rgba(255,255,255,.08),'+c.shadow+',0 8px 32px -4px rgba(0,0,0,.6)'}}>
                <div style={{position:'relative',zIndex:1}}>
                  <div style={{display:'flex',alignItems:'flex-start',justifyContent:'space-between',marginBottom:16,gap:12}}>
                    <div style={{flex:1}}>
                      <div style={{display:'flex',alignItems:'center',gap:10,marginBottom:4}}>
                        <span style={{fontSize:'1.5rem'}}>{catInfo?.icon||'⭐'}</span>
                        <h3 style={{fontSize:'1.15rem',fontWeight:800,color:'#fff',lineHeight:1.1}}>{talent.name}</h3>
                      </div>
                      <p style={{color:'rgba(255,255,255,.38)',fontSize:'.78rem',fontWeight:500}}>{talent.name_en}</p>
                    </div>
                    <div className="scp-rank-badge" style={{background:c.badge,boxShadow:'0 4px 20px -2px '+c.glow}}>#{talent.rank}</div>
                  </div>
                  <div style={{marginBottom:12}}>
                    <div style={{display:'flex',justifyContent:'space-between',color:'rgba(255,255,255,.35)',fontSize:'.72rem',marginBottom:6}}>
                      <span>Wynik</span>
                      <span style={{color:c.color,fontWeight:700}}>{talent.score.toFixed(2)} / 5.00</span>
                    </div>
                    <div className="scp-bar-track">
                      <div className="scp-bar-fill" style={{width:scorePct+'%',background:c.bar}}/>
                    </div>
                  </div>
                  <p style={{color:'rgba(255,255,255,.6)',fontSize:'.85rem',lineHeight:1.6}}>{talent.description}</p>
                </div>
              </div>
            );
          })}
        </div>

        {report.category_scores && (
          <div className="scp-glass" style={{padding:28}}>
            <h2 style={{fontSize:'1.1rem',fontWeight:700,marginBottom:20,display:'flex',alignItems:'center',gap:8}}>
              <span>📊</span><span>Rozkład Kategorii</span>
            </h2>
            <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(190px,1fr))',gap:12}}>
              {Object.entries(report.category_scores).map(([catId,catData]) => {
                const catInfo = getCategoryInfo(catId);
                const c = getCat(catId);
                return (
                  <div key={catId} style={{borderRadius:14,background:'rgba(255,255,255,.04)',border:'1px solid rgba(255,255,255,.07)',padding:16}}>
                    <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:10}}>
                      <span style={{fontSize:'1.1rem'}}>{catInfo?.icon||'⭐'}</span>
                      <span style={{color:c.color,fontWeight:700,fontSize:'.85rem'}}>{catInfo?.name||catId}</span>
                    </div>
                    <div style={{display:'flex',justifyContent:'space-between',color:'rgba(255,255,255,.45)',fontSize:'.75rem',marginBottom:4}}>
                      <span>Średni wynik</span>
                      <span style={{color:'#fff',fontWeight:600}}>{catData.average_score?.toFixed(2)}</span>
                    </div>
                    <div style={{display:'flex',justifyContent:'space-between',color:'rgba(255,255,255,.45)',fontSize:'.75rem',marginBottom:8}}>
                      <span>Talenty w Top 5</span>
                      <span style={{color:c.color,fontWeight:700}}>{catData.count_in_top5}</span>
                    </div>
                    <div className="scp-bar-track">
                      <div className="scp-bar-fill" style={{width:(((catData.average_score||0)/5)*100)+'%',background:c.bar}}/>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div></>
  );
}
