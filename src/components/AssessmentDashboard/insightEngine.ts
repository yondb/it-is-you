/**
 * Insight generation engine for the Assessment Dashboard.
 * Transforms raw psychometric scores into decision-first textual insights.
 *
 * Each generator produces prose — not numbers — as primary output.
 * Charts and percentages are relegated to Section 7 only.
 */

/* ─── Type-level configuration maps ─────────────────────────────── */

const ENN_PROFILES: Record<number, {
  identity: string;
  driveNarrative: string;
  energySources: string[];
  energyDrains: string[];
  failurePatterns: string[];
  selfSabotage: string[];
  underPressure: string;
  winEnvironments: string[];
  problemTypes: string[];
  strategicDominance: string[];
  decisionRules: string[];
  antiPatterns: string[];
  ifThen: string[];
  goodFitTeams: string[];
  goodFitOrgs: string[];
  goodFitRoles: string[];
  badFitCultures: string[];
  badFitMgmt: string[];
  badFitRoles: string[];
}> = {
  1: {
    identity: 'You are a systems architect with an internal compass calibrated to precision. Your mind defaults to "how should this work?" — and you enforce that standard relentlessly, starting with yourself.',
    driveNarrative: 'Your engine runs on integrity. The gap between "what is" and "what should be" is your permanent fuel source. You don\'t need external motivation — your inner critic provides it in abundance. The drive isn\'t ambition; it\'s correction.',
    energySources: ['Completing work at the standard you set', 'Structured processes that actually function', 'Ethical clarity in decisions'],
    energyDrains: ['Chaotic environments with no accountability', 'Watching incompetence go unchallenged', 'Being forced to lower your standards'],
    failurePatterns: ['Perfectionism paralysis — delaying output because it\'s not "ready"', 'Micro-managing others who don\'t meet your standards', 'Suppressing anger until it erupts disproportionately'],
    selfSabotage: ['You refuse to ship work that is 90% done, costing momentum', 'You alienate allies by correcting them publicly', 'You burn out maintaining standards no one asked for'],
    underPressure: 'Under pressure, you become rigid, moralistic, and openly critical. Others experience you as cold, judgmental, and impossible to satisfy. Your body language communicates disapproval before you speak.',
    winEnvironments: ['Quality-obsessed teams (engineering, compliance, editorial)', 'Organizations with clear standards and accountability', 'Roles requiring auditing, optimization, or process design'],
    problemTypes: ['Broken processes that need systematic rebuilding', 'Quality assurance and standard enforcement', 'Ethical dilemmas requiring principled resolution'],
    strategicDominance: ['Any situation requiring meticulous execution', 'Environments where "good enough" is actually not enough', 'Late-stage refinement when others lose patience for detail'],
    decisionRules: ['If you\'ve rewritten something 3+ times, ship it as-is', 'Never criticize a person\'s work in front of others — write private feedback', 'Before saying "no," ask: does this actually violate a principle, or just my preference?'],
    antiPatterns: ['Rebuilding from scratch when iteration would suffice', 'Framing preferences as moral imperatives', 'Refusing delegation because "no one will do it right"'],
    ifThen: ['IF you feel resentment building → THEN you\'ve been absorbing chaos silently too long. Speak now.', 'IF you can\'t stop editing → THEN set a deadline and treat it as sacred.', 'IF you\'re criticizing more than creating → THEN step back and build something.'],
    goodFitTeams: ['Small, senior, high-ownership teams', 'Engineering / QA / compliance units', 'Teams that value craft over speed'],
    goodFitOrgs: ['Regulated industries (finance, healthcare, legal)', 'Companies with strong internal standards', 'Organizations valuing long-term quality over growth hacking'],
    goodFitRoles: ['Quality Engineer', 'Auditor / Compliance Lead', 'Technical Architect', 'Editor-in-Chief'],
    badFitCultures: ['"Move fast and break things" cultures', 'Organizations that reward quantity over quality', 'Environments with no defined processes'],
    badFitMgmt: ['Laissez-faire managers with no standards', 'Leaders who change direction weekly', 'Managers who avoid difficult conversations'],
    badFitRoles: ['Sales / BD roles requiring constant improvisation', 'Startup generalist with undefined scope', 'Customer-facing roles requiring emotional warmth'],
  },
  2: {
    identity: 'You are a relational strategist whose primary instrument is other people\'s needs. You read rooms before anyone speaks and position yourself as indispensable — not out of manipulation, but out of a deep need to matter.',
    driveNarrative: 'Your motivation isn\'t achievement — it\'s significance through service. You feel alive when others depend on you. The transaction is implicit: I give, therefore I am valued. This engine is powerful but burns fuel unevenly.',
    energySources: ['Being genuinely needed by people you respect', 'Deep one-on-one relationships', 'Visible impact on someone\'s well-being or success'],
    energyDrains: ['Working in isolation with no relational feedback', 'Being ignored or taken for granted', 'Environments that reward individual output over relational contribution'],
    failurePatterns: ['Over-extending to the point of resentment', 'Indirect communication — hinting instead of asking directly', 'Building dependency in others instead of capability'],
    selfSabotage: ['You say "yes" when your body says "no" — then resent the outcome', 'You give advice as a way to stay relevant, not because it\'s needed', 'You track who owes you emotionally, then deny keeping score'],
    underPressure: 'Under pressure, you become martyred and passive-aggressive. Others experience you as guilt-inducing, emotionally unpredictable, and surprisingly controlling through "helpfulness."',
    winEnvironments: ['People-first organizations (education, coaching, HR)', 'Teams that need a relational anchor', 'Client-facing roles with deep relationships'],
    problemTypes: ['Team cohesion breakdowns', 'Stakeholder alignment challenges', 'Onboarding, mentoring, and culture-building'],
    strategicDominance: ['Any situation requiring trust-building from scratch', 'Negotiations where emotional intelligence beats logic', 'Environments that are technically strong but relationally broken'],
    decisionRules: ['Before saying yes, wait 24 hours and check your energy level', 'Never volunteer for something because you fear being replaceable', 'Ask: "Am I doing this for them, or for how it makes me feel?"'],
    antiPatterns: ['Giving unsolicited advice to maintain relevance', 'Helping someone while secretly resenting the ask', 'Defining your value exclusively through other people\'s gratitude'],
    ifThen: ['IF you feel resentful → THEN you gave without being asked. Stop and recalibrate.', 'IF you can\'t say no → THEN your identity is fused with being needed. Take space.', 'IF you feel invisible → THEN you\'ve been neglecting your own needs. Attend to yourself first.'],
    goodFitTeams: ['Cross-functional teams needing a bridge builder', 'Client success / account management units', 'People operations and culture teams'],
    goodFitOrgs: ['Mission-driven organizations', 'Education and healthcare systems', 'Companies that invest in employee development'],
    goodFitRoles: ['People Manager', 'Client Success Lead', 'Coach / Mentor', 'Community Manager'],
    badFitCultures: ['Hyper-competitive, zero-sum environments', 'Remote-only cultures with minimal interaction', 'Organizations that treat people as fungible resources'],
    badFitMgmt: ['Managers who only communicate via metrics', 'Leaders with no emotional awareness', 'Task-oriented managers who skip 1-on-1s'],
    badFitRoles: ['Solo data analyst', 'Backend engineering with no user contact', 'Quantitative research with no team interaction'],
  },
  3: {
    identity: 'You are an achievement machine with an adaptive interface. You read what "winning" looks like in any context and reconfigure yourself to deliver it. Your core skill isn\'t any specific talent — it\'s the ability to become what success requires.',
    driveNarrative: 'You run on validation through results. Not effort, not intention — outcomes. Your internal scorecard is always on, and "good enough" registers as failure. The danger: you\'ve optimized so well for external metrics that you may have lost the original signal.',
    energySources: ['Visible, measurable achievement', 'Recognition from people you respect', 'Competitive environments with clear winners'],
    energyDrains: ['Ambiguity with no defined success metrics', 'Anonymity — doing work that no one sees', 'Environments where effort matters more than results'],
    failurePatterns: ['Cutting corners on authenticity to hit targets faster', 'Avoiding vulnerability because it looks like weakness', 'Burnout from treating rest as laziness'],
    selfSabotage: ['You confuse productivity with progress and sprint without direction', 'You shape-shift so often that even you lose track of what you actually want', 'You dismiss feelings as "inefficient" — until they crash the system'],
    underPressure: 'Under pressure, you become robotic, image-conscious, and emotionally unavailable. Others experience you as polished but hollow — performing competence while broadcasting distance.',
    winEnvironments: ['High-performance cultures with clear metrics', 'Competitive industries (consulting, finance, sales)', 'Environments that reward visible output'],
    problemTypes: ['Turnarounds requiring rapid results', 'Brand-building and public positioning', 'Execution-heavy projects with tight deadlines'],
    strategicDominance: ['Any situation requiring charisma + execution speed', 'Presentations and pitches to senior audiences', 'Time-pressured deliverables where polish matters'],
    decisionRules: ['Before accepting a goal, ask: "Is this mine, or did I inherit it from someone else\'s definition of success?"', 'Schedule "identity audits" quarterly — check if your work still aligns with your values', 'Say something authentic and unpolished at least once per day'],
    antiPatterns: ['Optimizing for appearances over substance', 'Defining self-worth through the last accomplishment', 'Treating personal relationships with the same ROI logic as work'],
    ifThen: ['IF you feel empty after a win → THEN the goal wasn\'t yours. Recalibrate.', 'IF you\'re exhausted but can\'t stop → THEN you\'re running on image, not energy. Rest.', 'IF you avoid a conversation because it might make you look bad → THEN that\'s exactly the conversation you need.'],
    goodFitTeams: ['High-performance, results-driven teams', 'Revenue / growth teams', 'Cross-functional strike teams with clear OKRs'],
    goodFitOrgs: ['Meritocracies with transparent success criteria', 'Fast-growth startups and scale-ups', 'Consulting firms and investment banks'],
    goodFitRoles: ['VP of Growth / Revenue', 'Management Consultant', 'Product Lead', 'Founder / Entrepreneur'],
    badFitCultures: ['Consensus-heavy, slow-moving organizations', 'Cultures that distrust ambition', 'Environments where seniority outranks performance'],
    badFitMgmt: ['Micro-managers who stifle autonomy', 'Leaders who avoid accountability metrics', 'Managers threatened by high performers'],
    badFitRoles: ['Back-office operational roles', 'Research positions with long feedback loops', 'Support roles with no visibility'],
  },
  4: {
    identity: 'You are an emotional cartographer — mapping internal terrain that most people don\'t know exists. Your depth of feeling isn\'t a weakness; it\'s a perception system that catches signals others miss entirely.',
    driveNarrative: 'You\'re driven by the pursuit of authenticity — an almost painful need to be fully real in a world that rewards performance. The gap between "what people show" and "what\'s actually true" is your obsession, and you use that gap as creative fuel.',
    energySources: ['Creative self-expression without constraints', 'Deep, authentic conversations', 'Aesthetic beauty in any form'],
    energyDrains: ['Forced positivity and superficial interactions', 'Being misunderstood or reduced to a label', 'Monotony and cookie-cutter expectations'],
    failurePatterns: ['Romanticizing suffering as proof of depth', 'Withdrawing when connection is most needed', 'Comparing your internal world to others\' external performance'],
    selfSabotage: ['You reject opportunities because they feel "too ordinary" for someone like you', 'You confuse emotional intensity with emotional intelligence', 'You push away people who accept you because it threatens your identity as "the different one"'],
    underPressure: 'Under pressure, you become moody, withdrawn, and dramatically self-referential. Others experience you as difficult, unpredictable, and emotionally exhausting.',
    winEnvironments: ['Creative industries with high emotional stakes', 'Teams solving human problems (design, UX, therapy)', 'Environments that value originality over conformity'],
    problemTypes: ['User experience and emotional design challenges', 'Brand identity and narrative architecture', 'Complex human problems that resist systematic solutions'],
    strategicDominance: ['Situations requiring emotional courage others avoid', 'Work that demands authentic storytelling', 'Innovations born from understanding human suffering'],
    decisionRules: ['When you feel "too ordinary," check: is this actual stagnation or just comfort?', 'Before withdrawing, tell one person what you need', 'Create on a schedule, not just when inspired — discipline serves depth'],
    antiPatterns: ['Waiting for the "right feeling" before starting work', 'Using uniqueness as an excuse to avoid collaboration', 'Interpreting constructive feedback as personal rejection'],
    ifThen: ['IF you feel envious → THEN identify what you actually want and pursue it directly.', 'IF you\'re withdrawing → THEN reach out to one safe person within 24 hours.', 'IF everything feels meaningless → THEN create something small and concrete today.'],
    goodFitTeams: ['Design and creative teams', 'User research and empathy-driven teams', 'Small studios or boutique agencies'],
    goodFitOrgs: ['Design-led companies', 'Arts and culture organizations', 'Mental health and human development orgs'],
    goodFitRoles: ['UX Designer', 'Creative Director', 'Brand Strategist', 'Writer / Editor'],
    badFitCultures: ['Data-only cultures that dismiss emotion', 'High-volume, low-quality output factories', 'Environments that punish vulnerability'],
    badFitMgmt: ['Managers who only speak in KPIs', 'Leaders who dismiss emotional input', 'Formulaic managers with no aesthetic sense'],
    badFitRoles: ['Accounting / Bookkeeping', 'Mass-market sales', 'Repetitive operational roles'],
  },
  5: {
    identity: 'You are a cognitive sovereign — your mind is both your fortress and your weapon. You process the world through analysis, observation, and synthesis, and you fiercely protect the resources (time, energy, space) that fuel this engine.',
    driveNarrative: 'You\'re driven by understanding. Not surface understanding — structural understanding. You want to know how things really work at the deepest layer. Knowledge isn\'t just power for you; it\'s oxygen.',
    energySources: ['Uninterrupted deep work and research', 'Discovering non-obvious connections', 'Solving problems others gave up on'],
    energyDrains: ['Meetings that could have been emails', 'Emotional demands without intellectual substance', 'Being forced to act before you\'ve finished thinking'],
    failurePatterns: ['Hoarding knowledge instead of sharing it', 'Analyzing indefinitely instead of committing to action', 'Isolating until you lose situational awareness'],
    selfSabotage: ['You over-prepare and under-execute — the research becomes the product', 'You detach from people who need you because engagement costs energy', 'You mistake being right for being effective'],
    underPressure: 'Under pressure, you become cold, distant, and condescending. Others experience you as arrogant, unavailable, and intellectually dismissive. You retreat into your mind while the building burns.',
    winEnvironments: ['Research-intensive, intellectually rigorous environments', 'Organizations solving genuinely complex problems', 'Roles with deep expertise requirements'],
    problemTypes: ['Wicked problems requiring multi-layered analysis', 'System architecture and infrastructure design', 'Technical debt and legacy system modernization'],
    strategicDominance: ['Deep technical work where mastery matters', 'Long-horizon problems that reward patience', 'Any situation where being right matters more than being fast'],
    decisionRules: ['Set a "thinking deadline" — when it hits, act with what you have', 'Share your work-in-progress, not just finished products', 'Every week, initiate one interaction that has no informational purpose'],
    antiPatterns: ['Replacing human connection with reading about human connection', 'Using "I need more data" as a mask for decision avoidance', 'Designing systems so complex that only you can maintain them'],
    ifThen: ['IF you haven\'t spoken to anyone today → THEN reach out to one person before midnight.', 'IF your research phase exceeds your action phase → THEN ship something incomplete.', 'IF you feel drained after a meeting → THEN block the next 90 minutes for solo recovery.'],
    goodFitTeams: ['Small expert teams with high autonomy', 'R&D and platform engineering', 'Think tanks and research groups'],
    goodFitOrgs: ['Technology companies valuing deep expertise', 'Academic and research institutions', 'Consulting firms with deep specialization'],
    goodFitRoles: ['Principal Engineer / Architect', 'Research Scientist', 'Domain Expert / Advisor', 'Technical Lead'],
    badFitCultures: ['Open-plan, always-on, collaborative-by-default cultures', 'Organizations that reward extroversion', 'Fast-pivot startups with no time for depth'],
    badFitMgmt: ['Managers who require constant verbal updates', 'Leaders who distrust quiet contributors', 'Managers who equate presence with productivity'],
    badFitRoles: ['Event planning / community management', 'Enterprise sales with constant social interaction', 'Customer support with high emotional load'],
  },
  6: {
    identity: 'You are a threat-assessment specialist with a loyalty core. Your mind automatically scans for what could go wrong, and your relationships are built on tested trust. You\'re not anxious — you\'re prepared.',
    driveNarrative: 'Your engine is powered by the need for certainty in an uncertain world. You\'re driven to create reliable frameworks — people, systems, beliefs — that you can depend on. When trust is established, your loyalty is fierce and your courage is real.',
    energySources: ['Trusted environments with clear expectations', 'Loyal teams and predictable structures', 'Being prepared for scenarios others overlook'],
    energyDrains: ['Ambiguity with high stakes', 'Betrayal or broken promises', 'Leaders who can\'t be questioned'],
    failurePatterns: ['Projecting worst-case scenarios onto neutral situations', 'Testing loyalty until you push people away', 'Decision paralysis from infinite contingency planning'],
    selfSabotage: ['You question allies so aggressively that you create the very betrayal you feared', 'You prepare for so many scenarios that you never actually move', 'You outsource authority to institutions and then resent their imperfection'],
    underPressure: 'Under pressure, you become suspicious, reactive, and indecisive. Others experience you as paranoid, accusatory, or alternatively aggressive and then retreating. Your loyalty inverts into testing.',
    winEnvironments: ['Organizations with clear chains of command', 'Risk management and security-focused teams', 'Established institutions with proven track records'],
    problemTypes: ['Risk assessment and mitigation planning', 'Compliance and regulatory challenges', 'Security architecture and vulnerability analysis'],
    strategicDominance: ['Any situation requiring contingency planning', 'Environments where overlooking risk is fatal', 'Building trust-based systems and protocols'],
    decisionRules: ['Set a maximum of 3 contingencies per decision, then commit', 'When you suspect someone, verify with evidence before acting', 'Trust actions over words — but give people 3 data points, not 1'],
    antiPatterns: ['Testing allies as if they\'re opponents', 'Catastrophizing based on feeling rather than evidence', 'Delegating decisions to authorities and then resenting the outcome'],
    ifThen: ['IF anxiety spikes → THEN write down the specific threat and rate its actual probability (1-10).', 'IF you\'re avoiding a decision → THEN pick the reversible option and move.', 'IF you distrust someone → THEN state your concern directly instead of gathering evidence behind their back.'],
    goodFitTeams: ['Security and risk management teams', 'Established, trust-based teams with clear roles', 'Quality assurance and testing units'],
    goodFitOrgs: ['Government and military organizations', 'Regulated industries (banking, healthcare)', 'Established companies with mature processes'],
    goodFitRoles: ['Risk Manager', 'Security Analyst', 'QA Lead', 'Compliance Officer'],
    badFitCultures: ['"Trust the process" cultures with no transparency', 'Startups that celebrate uncertainty', 'Environments with frequent leadership changes'],
    badFitMgmt: ['Charismatic but inconsistent leaders', 'Managers who avoid direct communication', 'Leaders who change priorities without explanation'],
    badFitRoles: ['Startup founder (high ambiguity tolerance required)', 'Improvisation-heavy creative roles', 'Roles requiring constant risk-taking'],
  },
  7: {
    identity: 'You are a possibility engine — your mind generates options faster than most people can process them. You see doors where others see walls, and your default response to any constraint is "what if we just..."',
    driveNarrative: 'You\'re driven by the avoidance of limitation and the pursuit of experience. Not pleasure exactly — possibility. The worst thing for you isn\'t failure; it\'s being trapped. Your mind races ahead because staying still feels like dying slowly.',
    energySources: ['New ideas, projects, and adventures', 'Freedom to improvise and explore', 'Variety and intellectual stimulation'],
    energyDrains: ['Repetitive tasks with no variation', 'Long-term commitments that feel like cages', 'Being forced to sit with uncomfortable emotions'],
    failurePatterns: ['Starting everything, finishing nothing', 'Reframing pain as a positive until you can\'t feel anything real', 'Treating depth as boring and breadth as wisdom'],
    selfSabotage: ['You abandon projects at 70% because a new idea is shinier', 'You escape difficult emotions by generating activity', 'You confuse stimulation with fulfillment'],
    underPressure: 'Under pressure, you become scattered, avoidant, and superficially cheerful. Others experience you as unreliable, commitment-phobic, and frustratingly unwilling to confront reality.',
    winEnvironments: ['Innovation and ideation teams', 'Early-stage ventures and R&D', 'Roles requiring rapid creative output'],
    problemTypes: ['Generating options when others see dead ends', 'Brainstorming and concept development', 'Cross-pollinating ideas from different domains'],
    strategicDominance: ['Ideation phases of any project', 'Situations requiring creative pivots', 'Environments where novelty creates competitive advantage'],
    decisionRules: ['Before starting anything new, finish one thing that\'s 70%+ done', 'Schedule "boring but important" work at your peak energy time', 'When you want to escape a feeling, sit with it for 10 minutes before distracting'],
    antiPatterns: ['Using "brainstorming" as an excuse to avoid execution', 'Treating commitment as the enemy instead of freedom\'s foundation', 'Saying yes to everything because no feels like death'],
    ifThen: ['IF you want to start a new project → THEN first identify which existing project you\'ll abandon (and accept that cost).', 'IF you feel trapped → THEN define the minimum commitment and honor it.', 'IF you\'re anxious → THEN stop moving and ask what you\'re actually afraid of.'],
    goodFitTeams: ['Innovation and product discovery teams', 'Creative agencies with diverse client work', 'Strategy teams in fast-moving markets'],
    goodFitOrgs: ['Startups and venture-backed companies', 'Media, entertainment, and creative industries', 'Research labs with exploratory mandates'],
    goodFitRoles: ['Product Strategist', 'Creative Director', 'Innovation Lead', 'Entrepreneur'],
    badFitCultures: ['Bureaucratic organizations with rigid processes', 'Cultures that punish experimentation', 'Environments requiring years of repetitive execution'],
    badFitMgmt: ['Micro-managers tracking daily output', 'Leaders who view creativity as indiscipline', 'Managers who require long-term planning without flexibility'],
    badFitRoles: ['Accounting / Compliance', 'Process operations with no variation', 'Long-cycle research requiring years of patience'],
  },
  8: {
    identity: 'You are a force multiplier — when you enter a system, things move. Your instinct is control, your currency is power, and your loyalty is absolute but earned through strength, not sentiment.',
    driveNarrative: 'You\'re driven by the need to never be controlled or vulnerable. Power isn\'t ego for you — it\'s survival. You grew up understanding that the world respects strength, and you\'ve built everything around being the strongest person in the room.',
    energySources: ['Making consequential decisions', 'Protecting people you\'ve chosen', 'Confronting challenges head-on'],
    energyDrains: ['Being micromanaged or second-guessed', 'Displaying vulnerability in public', 'Dealing with passive-aggressive communication'],
    failurePatterns: ['Escalating conflicts that could have been resolved diplomatically', 'Confusing dominance with leadership', 'Running over people\'s boundaries while insisting on your own'],
    selfSabotage: ['You create enemies by refusing to soften your approach when softening would win', 'You exhaust yourself protecting people who didn\'t ask for protection', 'You interpret any loss of control as existential threat and react accordingly'],
    underPressure: 'Under pressure, you become domineering, confrontational, and ruthless. Others experience you as intimidating, bulldozing, and incapable of admitting fault. You double down when stepping back would serve you better.',
    winEnvironments: ['Crisis situations requiring decisive leadership', 'Turnaround scenarios with failing operations', 'Competitive environments where strength is rewarded'],
    problemTypes: ['Organizational turnarounds and restructuring', 'Negotiations with hardball counterparties', 'Leading through crisis and ambiguity'],
    strategicDominance: ['Any situation requiring someone to make the call when no one else will', 'Environments where political weakness is exploited', 'Building something from nothing with limited resources'],
    decisionRules: ['Before escalating, ask: "Will winning this battle cost me the war?"', 'Schedule vulnerability — tell one trusted person something real once per week', 'When you want to dominate a conversation, ask a question instead'],
    antiPatterns: ['Treating disagreement as disrespect', 'Making unilateral decisions that affect the whole team', 'Using volume or intensity as substitutes for persuasion'],
    ifThen: ['IF someone challenges you → THEN pause 5 seconds before responding. Check if it\'s a threat or an opinion.', 'IF you\'re angry → THEN write it down before saying it. Edit for impact, not impulse.', 'IF you feel out of control → THEN identify the one thing you CAN control and act on that.'],
    goodFitTeams: ['Turnaround teams needing decisive leadership', 'Startups in competitive markets', 'Crisis response and leadership teams'],
    goodFitOrgs: ['High-growth companies needing strong operators', 'Industries with adversarial dynamics (law, politics, negotiation)', 'Organizations in transition or crisis'],
    goodFitRoles: ['CEO / COO', 'Crisis Manager', 'Founder', 'Negotiator / Deal Lead'],
    badFitCultures: ['Consensus-required, committee-driven organizations', 'Cultures that punish directness', 'Environments requiring diplomatic restraint 24/7'],
    badFitMgmt: ['Weak managers who avoid conflict', 'Leaders who lead through passive compliance', 'Managers who see directness as aggression'],
    badFitRoles: ['Administrative assistant', 'Roles requiring sustained emotional patience', 'Positions with no authority over outcomes'],
  },
  9: {
    identity: 'You are a harmonizing intelligence — you see all sides of every argument simultaneously, which makes you an extraordinary mediator and an unreliable self-advocate. Your superpower is patience; your kryptonite is inertia.',
    driveNarrative: 'Your engine runs on the avoidance of conflict and the pursuit of inner peace. You\'re not lazy — you\'re energy-conserving. You merge with your environment so seamlessly that you often lose where it ends and you begin.',
    energySources: ['Harmonious environments with mutual respect', 'Mediating between conflicting parties', 'Predictable routines without pressure'],
    energyDrains: ['Direct confrontation and pressure to choose sides', 'Urgent deadlines with high visibility', 'Being forced to prioritize one need over another'],
    failurePatterns: ['Numbing out instead of engaging with conflict', 'Passive-aggressive resistance instead of direct refusal', 'Merging with others\' priorities at the expense of your own'],
    selfSabotage: ['You agree to things you don\'t want, then slow-walk the execution', 'You avoid setting priorities because choosing feels like losing', 'You disappear into comfort (food, media, routine) when challenged to grow'],
    underPressure: 'Under pressure, you become passive, checked out, and stubbornly immovable. Others experience you as frustratingly evasive, agreeable on the surface but resistant underneath. Your stillness reads as indifference.',
    winEnvironments: ['Teams with diverse perspectives needing a bridge', 'Stable organizations with collaborative cultures', 'Roles requiring patience and long-term relationship management'],
    problemTypes: ['Conflict resolution and mediation', 'Stakeholder alignment with competing interests', 'Long-duration projects requiring steady, consistent effort'],
    strategicDominance: ['Situations requiring patience that others can\'t sustain', 'Multi-stakeholder negotiations where everyone needs to feel heard', 'Building consensus in polarized environments'],
    decisionRules: ['Set daily "non-negotiable priorities" — max 3 items', 'When you want to say "I don\'t mind," pause and actually check', 'Schedule conflict: initiate one uncomfortable conversation per week'],
    antiPatterns: ['Saying "whatever you want" when you actually have a preference', 'Numbing out through comfort instead of confronting discomfort', 'Treating all priorities as equal to avoid the pain of choosing'],
    ifThen: ['IF someone asks your preference → THEN state it, even if it\'s small. Practice having opinions.', 'IF you\'re procrastinating → THEN the task probably involves a conflict you\'re avoiding. Name it.', 'IF you feel invisible → THEN you\'ve been merging. Reassert one boundary today.'],
    goodFitTeams: ['Cross-functional teams needing integration', 'Diverse teams with communication challenges', 'Support and operations teams'],
    goodFitOrgs: ['Non-profits and mission-driven organizations', 'Healthcare and education systems', 'Large organizations with complex stakeholder landscapes'],
    goodFitRoles: ['Mediator / Facilitator', 'Project Coordinator', 'UX Researcher', 'Operations Manager'],
    badFitCultures: ['High-pressure, fast-paced, competitive cultures', 'Environments that punish deliberation', 'Organizations that require constant self-promotion'],
    badFitMgmt: ['Aggressive managers who demand immediate decisions', 'Leaders who mistake quiet for incompetence', 'Managers who create urgency artificially'],
    badFitRoles: ['Trial lawyer / Litigator', 'High-frequency trading', 'Roles requiring daily public confrontation'],
  },
};

/* ─── HEXACO-derived insight patterns ──────────────────────── */

interface HexBarItem {
  k: string;
  label: string;
  pct: number;
}

function getHexacoIdentityInsight(hexBars: HexBarItem[]): string {
  const sorted = [...hexBars].sort((a, b) => b.pct - a.pct);
  const top = sorted[0];
  const bot = sorted[sorted.length - 1];
  const fragments: string[] = [];

  if (top.k === 'openness' && top.pct > 70) fragments.push('intellectually restless');
  if (top.k === 'conscientiousness' && top.pct > 70) fragments.push('execution-oriented');
  if (top.k === 'extraversion' && top.pct > 70) fragments.push('socially energized');
  if (top.k === 'agreeableness' && top.pct > 70) fragments.push('conflict-averse');
  if (top.k === 'emotionality' && top.pct > 70) fragments.push('emotionally attuned');
  if (top.k === 'honesty_humility' && top.pct > 70) fragments.push('integrity-anchored');

  if (bot.k === 'agreeableness' && bot.pct < 35) fragments.push('uncompromising when challenged');
  if (bot.k === 'emotionality' && bot.pct < 35) fragments.push('stoic under fire');
  if (bot.k === 'extraversion' && bot.pct < 35) fragments.push('selectively engaged');
  if (bot.k === 'conscientiousness' && bot.pct < 35) fragments.push('improvisation-first');

  if (fragments.length === 0) fragments.push('balanced across personality dimensions');

  return `Your personality hardware is ${fragments.join(', ')}. ${top.label} (${top.pct}th percentile) is your dominant dimension; ${bot.label} (${bot.pct}th percentile) is your least expressed.`;
}

function getHexacoDrivers(hexBars: HexBarItem[]): { mechanism: string; gives: string[]; drains: string[] } {
  const map: Record<string, number> = {};
  hexBars.forEach(h => { map[h.k] = h.pct; });

  const gives: string[] = [];
  const drains: string[] = [];

  if (map.openness > 60) { gives.push('Novel ideas and intellectual exploration'); drains.push('Repetitive, closed-system work'); }
  if (map.conscientiousness > 60) { gives.push('Completing tasks with precision'); drains.push('Unstructured chaos with no plan'); }
  if (map.extraversion > 60) { gives.push('Social interaction and collaboration'); drains.push('Extended solitary work'); }
  if (map.agreeableness > 60) { gives.push('Harmonious, cooperative teamwork'); drains.push('Hostile, adversarial environments'); }
  if (map.emotionality > 60) { gives.push('Emotional depth and empathic connection'); drains.push('Cold, transactional relationships'); }
  if (map.honesty_humility > 60) { gives.push('Ethical clarity and principled work'); drains.push('Environments rewarding deception'); }

  if (map.openness < 40) { gives.push('Concrete, practical challenges'); drains.push('Abstract theorizing with no application'); }
  if (map.conscientiousness < 40) { gives.push('Flexible, spontaneous problem-solving'); drains.push('Rigid procedures and micromanagement'); }
  if (map.extraversion < 40) { gives.push('Deep solo work with minimal interruption'); drains.push('Constant social demands'); }
  if (map.agreeableness < 40) { gives.push('Direct confrontation and honest debate'); drains.push('Forced consensus and people-pleasing'); }

  const mechanism = `Your HEXACO profile suggests a motivational architecture built around ${hexBars.filter(h => h.pct > 60).map(h => h.label.toLowerCase()).join(' and ') || 'a balanced set of drives'}.`;

  return { mechanism, gives, drains };
}

function getHexacoRisks(hexBars: HexBarItem[]): string[] {
  const map: Record<string, number> = {};
  hexBars.forEach(h => { map[h.k] = h.pct; });
  const risks: string[] = [];

  if (map.agreeableness < 30) risks.push('You can be perceived as abrasive, dismissive, or needlessly confrontational — especially under stress.');
  if (map.agreeableness > 80) risks.push('You may agree to things you don\'t believe in, accumulating resentment that eventually explodes.');
  if (map.emotionality > 80) risks.push('Emotional flooding under pressure can impair your judgment and exhaust those around you.');
  if (map.emotionality < 25) risks.push('Your emotional detachment can read as coldness. People may stop bringing you important information.');
  if (map.conscientiousness > 80) risks.push('Perfectionism can paralyze execution and create bottlenecks others can\'t work around.');
  if (map.conscientiousness < 25) risks.push('Others may perceive you as unreliable when deadlines matter. You may under-deliver on execution-heavy tasks.');
  if (map.extraversion > 80) risks.push('You may dominate group dynamics and fail to hear quieter contributors.');
  if (map.extraversion < 25) risks.push('Your withdrawal can be misread as disengagement or disapproval, eroding team trust.');
  if (map.openness > 80) risks.push('You may chase novelty at the expense of mastery, spreading thin across too many interests.');
  if (map.honesty_humility < 30) risks.push('Your pragmatic approach to rules can erode trust if others perceive it as self-serving.');

  return risks;
}

/* ─── Dark Triad risk augmentation ─────────────────────────── */

interface DtTrait { k: string; label: string; pct: number; }

function getDarkTriadRisks(dtTraits: DtTrait[]): string[] {
  const risks: string[] = [];
  dtTraits.forEach(t => {
    if (t.k === 'machiavellianism' && t.pct > 55) risks.push('You calculate relational ROI instinctively. Others may eventually sense that they\'re being managed rather than related to.');
    if (t.k === 'narcissism' && t.pct > 55) risks.push('Your need for validation can make you deaf to feedback. The people who stop disagreeing with you are the ones you should worry about most.');
    if (t.k === 'psychopathy' && t.pct > 55) risks.push('Your high tolerance for risk and low emotional reactivity can lead you to decisions that damage others — and you may not notice until it\'s too late.');
    if (t.k === 'machiavellianism' && t.pct <= 30) risks.push('Your low strategic orientation means you may be outmaneuvered by people who play political games you refuse to see.');
    if (t.k === 'psychopathy' && t.pct <= 20) risks.push('Your high empathy can be weaponized by others who exploit your reluctance to cause discomfort.');
  });
  return risks;
}

/* ─── Strengths-based win conditions ───────────────────────── */

function getStrengthsWinConditions(top5: any[]): string[] {
  const wins: string[] = [];
  const names = top5.map((t: any) => (t.name ?? t.name_en ?? '').toLowerCase());

  if (names.some(n => n.includes('strat'))) wins.push('Strategy design and long-range planning');
  if (names.some(n => n.includes('analyt'))) wins.push('Complex data interpretation and root-cause analysis');
  if (names.some(n => n.includes('achiev'))) wins.push('High-throughput execution with visible results');
  if (names.some(n => n.includes('communi'))) wins.push('Stakeholder communication and narrative shaping');
  if (names.some(n => n.includes('learn'))) wins.push('Rapidly acquiring new domains and skills');
  if (names.some(n => n.includes('idea'))) wins.push('Ideation and concept generation under constraint');
  if (names.some(n => n.includes('compet'))) wins.push('High-stakes competitive situations with clear winners');
  if (names.some(n => n.includes('focus'))) wins.push('Deep, sustained concentration on single objectives');
  if (names.some(n => n.includes('adapt'))) wins.push('Rapid pivoting when conditions change unexpectedly');
  if (names.some(n => n.includes('empat'))) wins.push('Reading emotional undercurrents in teams and negotiations');
  if (names.some(n => n.includes('discipl'))) wins.push('Building and maintaining operational systems');
  if (names.some(n => n.includes('respons'))) wins.push('Ownership and accountability in critical deliverables');
  if (names.some(n => n.includes('maxim'))) wins.push('Refining existing strengths to elite levels');
  if (names.some(n => n.includes('self_ass'))) wins.push('Making high-stakes decisions with conviction');
  if (names.some(n => n.includes('develop'))) wins.push('Growing and mentoring talent over time');
  if (names.some(n => n.includes('harmon'))) wins.push('Defusing team tension and building consensus');

  if (wins.length < 3 && top5.length >= 3) {
    wins.push(`Environments that reward ${top5.slice(0, 3).map((t: any) => t.name ?? t.name_en).join(', ')}`);
  }
  return wins;
}

/* ─── Values-derived decision constraints ──────────────────── */

function getValuesDecisionRules(topVals: any[]): string[] {
  const rules: string[] = [];
  const ids = topVals.map((v: any) => v.id ?? v.name_en?.toLowerCase() ?? '');

  if (ids.some((id: string) => id.includes('self_dir'))) rules.push('Reject roles that remove your autonomy, no matter how well they pay.');
  if (ids.some((id: string) => id.includes('achiev'))) rules.push('Every quarter, define what "winning" looks like — then check if it\'s still YOUR definition.');
  if (ids.some((id: string) => id.includes('power'))) rules.push('Seek positions of leverage. You\'ll underperform in roles without authority.');
  if (ids.some((id: string) => id.includes('secur'))) rules.push('Don\'t take gambles that put your baseline stability at risk. You need a safety net to operate.');
  if (ids.some((id: string) => id.includes('stimul'))) rules.push('Build variety into your schedule. Without novelty, your performance degrades within weeks.');
  if (ids.some((id: string) => id.includes('benev'))) rules.push('Prioritize team health. You\'ll burn out if you work in a place that treats people as expendable.');
  if (ids.some((id: string) => id.includes('univ'))) rules.push('Choose organizations whose impact you can defend publicly. Misalignment here will erode your motivation.');
  if (ids.some((id: string) => id.includes('conform'))) rules.push('Structure reduces your decision fatigue. Seek clear rules of engagement.');
  if (ids.some((id: string) => id.includes('trad'))) rules.push('Honor commitments and continuity. You\'ll feel unmoored in cultures that discard legacy.');
  if (ids.some((id: string) => id.includes('hedon'))) rules.push('Protect your work-life boundary. You need pleasure to sustain performance.');

  return rules;
}

/* ─── Public API ────────────────────────────────────────────── */

export interface DashboardInsights {
  identity: { headline: string; advantage: string; risk: string; leverage: string };
  drivers: { narrative: string; gives: string[]; drains: string[] };
  riskZone: { patterns: string[]; sabotage: string[]; underPressure: string };
  winConditions: { environments: string[]; problemTypes: string[]; dominance: string[] };
  decisionProtocol: { rules: string[]; constraints: string[]; antiPatterns: string[]; ifThen: string[] };
  workFit: {
    good: { teams: string[]; orgs: string[]; roles: string[] };
    bad: { cultures: string[]; mgmt: string[]; roles: string[] };
  };
  completeness: number;
}

export function generateInsights(opts: {
  ennType: number | null;
  hexBars: HexBarItem[];
  top5: any[];
  dtTraits: DtTrait[];
  topVals: any[];
  holland: string;
  done: number;
}): DashboardInsights {
  const { ennType, hexBars, top5, dtTraits, topVals, holland, done } = opts;
  const ennProfile = ennType ? ENN_PROFILES[ennType] : null;

  const hexInsight = hexBars.length ? getHexacoIdentityInsight(hexBars) : '';
  const hexDrivers = hexBars.length ? getHexacoDrivers(hexBars) : { mechanism: '', gives: [], drains: [] };
  const hexRisks = hexBars.length ? getHexacoRisks(hexBars) : [];
  const dtRisks = dtTraits.length ? getDarkTriadRisks(dtTraits) : [];
  const strWins = top5.length ? getStrengthsWinConditions(top5) : [];
  const valRules = topVals.length ? getValuesDecisionRules(topVals) : [];

  const identityParts: string[] = [];
  if (ennProfile) identityParts.push(ennProfile.identity);
  if (hexInsight) identityParts.push(hexInsight);
  const headline = identityParts.length > 0
    ? identityParts.join(' ')
    : 'Complete at least one assessment to reveal your identity profile.';

  const advantage = ennProfile?.winEnvironments?.[0]
    ?? (hexBars.length ? `High ${[...hexBars].sort((a, b) => b.pct - a.pct)[0].label} — your dominant trait` : 'Assessment data needed');

  const risk = ennProfile?.failurePatterns?.[0]
    ?? (hexRisks[0] || 'Assessment data needed');

  const leverage = ennProfile?.decisionRules?.[0]
    ?? (valRules[0] || 'Complete more assessments for growth recommendations');

  const driverNarrative = [ennProfile?.driveNarrative, hexDrivers.mechanism].filter(Boolean).join(' ');
  const gives = [...(ennProfile?.energySources ?? []), ...hexDrivers.gives].slice(0, 5);
  const drains = [...(ennProfile?.energyDrains ?? []), ...hexDrivers.drains].slice(0, 5);

  const patterns = [...(ennProfile?.failurePatterns ?? []), ...hexRisks, ...dtRisks].slice(0, 6);
  const sabotage = ennProfile?.selfSabotage ?? [];
  const underPressure = ennProfile?.underPressure ?? (hexRisks.length > 0 ? 'Your HEXACO risk patterns intensify under stress.' : 'Complete the Enneagram assessment for a detailed pressure profile.');

  const environments = ennProfile?.winEnvironments ?? [];
  const problemTypes = [...(ennProfile?.problemTypes ?? []), ...strWins].slice(0, 6);
  const dominance = ennProfile?.strategicDominance ?? [];

  const rules = [...(ennProfile?.decisionRules ?? []), ...valRules].slice(0, 6);
  const constraints = valRules.slice(0, 4);
  const antiPatterns = ennProfile?.antiPatterns ?? [];
  const ifThen = ennProfile?.ifThen ?? [];

  const goodTeams = ennProfile?.goodFitTeams ?? [];
  const goodOrgs = ennProfile?.goodFitOrgs ?? [];
  const goodRoles = ennProfile?.goodFitRoles ?? [];
  const badCultures = ennProfile?.badFitCultures ?? [];
  const badMgmt = ennProfile?.badFitMgmt ?? [];
  const badRoles = ennProfile?.badFitRoles ?? [];

  return {
    identity: { headline, advantage, risk, leverage },
    drivers: { narrative: driverNarrative || 'Complete assessments to reveal your motivational architecture.', gives, drains },
    riskZone: { patterns, sabotage, underPressure },
    winConditions: { environments, problemTypes, dominance },
    decisionProtocol: { rules, constraints, antiPatterns, ifThen },
    workFit: {
      good: { teams: goodTeams, orgs: goodOrgs, roles: goodRoles },
      bad: { cultures: badCultures, mgmt: badMgmt, roles: badRoles },
    },
    completeness: done,
  };
}
