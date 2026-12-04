/* ============================================================
   Behavioral interview prep: the STAR framework, common questions and your own stories (from js/data/profile.js)
   Note: behavioral cards don't have code — they have structured STAR stories.
   The app.js cardEl renders .code only if present, so these work as-is.
   ============================================================ */
window.BEHAVIORAL_DATA = {
  track: 'behavioral',
  label: 'Behavioral',
  topics: ['Framework', 'Leadership', 'Conflict', 'Failure', 'Impact', 'Teamwork', 'Motivation', 'Your stories'],
  concepts: [
    {
      id: 'beh-star',
      topic: 'Framework',
      title: 'The STAR Method',
      q: 'How do you structure a behavioral interview answer?',
      a: 'STAR: Situation (set the context briefly), Task (what YOU were responsible for), Action (the bulk — what you specifically did, with "I" not "we"), Result (measurable outcome + what you learned). Keep it to 90 seconds. The biggest mistake candidates make is spending too long on Situation and rushing Action/Result.',
      points: [
        '<strong>S — Situation</strong>: 1–2 sentences of context. Just enough to orient the interviewer.',
        '<strong>T — Task</strong>: your specific responsibility or the problem to solve',
        '<strong>A — Action</strong>: the BULK of your answer. Use "I did", not "we did". Be specific.',
        '<strong>R — Result</strong>: quantified outcome + what you learned. Numbers stick.',
        'Target ~90 seconds. Practice out loud — rambling kills the answer.',
        'Prepare 5–7 flexible stories you can adapt to many questions.'
      ],
      complexity: 'Aim for <strong>20% Situation/Task, 60% Action, 20% Result</strong>. Interviewers care about YOUR actions.',
      tip: 'If your answer could apply to anyone on the team, it\'s too vague. Make it personal: "I decided...", "I pushed back...", "I proposed..."',
      followup: 'Prepare stories once, use them many times. The same story answers "tell me about a challenge" AND "a time you showed leadership".'
    },
    ...((window.PROFILE && window.PROFILE.stories) || []),
    {
      id: 'beh-leadership',
      topic: 'Leadership',
      title: 'Tell me about a time you showed leadership',
      q: 'How do you answer "Tell me about a time you showed leadership" without a formal title?',
      a: 'Leadership ≠ title. Pick a story where you influenced direction, took ownership, or unblocked others — without formal authority. Good picks: a refactor you proposed and drove end-to-end, or a quality standard you championed. Structure with STAR, emphasize the "I proposed / I drove / I convinced" actions.',
      points: [
        'Leadership = <strong>influence and ownership</strong>, not a title',
        'Pick a moment you <strong>proposed a direction and drove it</strong> (e.g., a performance refactor you pitched)',
        'Or a time you <strong>championed a standard</strong> (e.g., a test coverage bar for the team)',
        'Show <strong>influencing stakeholders</strong>: "I presented the data, and the team agreed to..."',
        'Highlight <strong>enabling others</strong>: mentoring, pairing, writing runbooks'
      ],
      complexity: 'Lead with the action ("I proposed and drove a refactor that cut latency 95%"), not the situation.',
      tip: 'Avoid "we" — it dilutes your contribution. Say "I built the prototype, then brought the team along."',
      followup: 'Banking values calm ownership under pressure — have one story about taking charge during an incident.'
    },
    {
      id: 'beh-conflict',
      topic: 'Conflict',
      title: 'Tell me about a time you had a conflict with a teammate',
      q: 'How do you answer the conflict question without sounding difficult?',
      a: 'The trap: blaming the other person. Frame conflict as a <strong>disagreement about ideas, not people</strong>. Pick a technical disagreement, show you listened, sought data, and found common ground. Never badmouth. End with the resolution and what you learned about collaboration. A good story: disagreeing on a tech choice, running a spike/benchmark, letting data decide.',
      points: [
        'Frame it as <strong>ideas, not personalities</strong>: "We disagreed on caching strategy"',
        'Show <strong>active listening</strong>: "I understood their concern about cache invalidation..."',
        'Use <strong>data/experiments</strong> to resolve: "I proposed we benchmark both — the data showed..."',
        'End with <strong>what you learned</strong> about collaboration',
        'NEVER badmouth a teammate or employer — it reflects on YOU'
      ],
      complexity: 'The interviewer is checking emotional intelligence and teamwork, not who was "right".',
      tip: 'Pick a LOW-stakes conflict (tech approach, not a values clash). High-stakes drama is a red flag.',
      followup: 'Anticipate: "What would you do differently?" — show reflection, not regret.'
    },
    {
      id: 'beh-failure',
      topic: 'Failure',
      title: 'Tell me about a time you failed or made a mistake',
      q: 'How do you answer the failure question honestly without sinking yourself?',
      a: 'Own a <strong>real, genuine mistake</strong> (not a humblebrag like "I work too hard"). Pick something with moderate stakes, take full accountability, then spend 70% of the answer on what you learned and the system you put in place to prevent it. The failure is the setup; the learning is the point. A great shape: "I deployed a change that caused a production issue — I rolled back, added staged rollout + canary, and now I always..."',
      points: [
        'Pick a <strong>real mistake</strong> — authenticity signals maturity',
        'Take <strong>full ownership</strong>: no "the system was confusing" excuses',
        'Keep stakes <strong>moderate</strong>: not catastrophic, not trivial',
        '<strong>70% on the fix and learning</strong>: what process/system did you add to prevent recurrence?',
        'End stronger than you started: "That incident is why I now always X"'
      ],
      complexity: 'A good failure answer proves you\'re safe to hire — you learn, you build guardrails, you don\'t repeat.',
      tip: 'Candidates who say "I\'ve never had a real failure" either lack experience or lack self-awareness. Both are disqualifying.',
      followup: 'Great failures: a prod incident you caused and fixed, a missed deadline from poor estimation, a wrong technical call you later corrected.'
    },
    {
      id: 'beh-disagreement-manager',
      topic: 'Conflict',
      title: 'Tell me about a time you disagreed with your manager',
      q: 'How do you push back up without seeming insubordinate?',
      a: 'Show <strong>respectful, data-driven pushback</strong>: you voiced concern privately, brought evidence, proposed an alternative, and — once the decision was made — <strong>committed fully</strong> even if you lost. Interviewers want to see you\'ll speak truth to power AND be a team player afterward. Never "I was right and they were wrong."',
      points: [
        'Raise concerns <strong>privately</strong>, not in a big meeting (disagree, then commit)',
        'Bring <strong>data, not opinions</strong>: "I ran the numbers and saw risk X"',
        'Propose an <strong>alternative</strong>, don\'t just complain',
        '<strong>Commit</strong> once decided: "They chose A, I got behind it 100%"',
        'Shows you balance conviction with professionalism'
      ],
      complexity: 'The "disagree and commit" framing is gold — it\'s literally Amazon\'s leadership principle. Use the phrase.',
      tip: 'Avoid: "I told my manager they were wrong." Use: "I shared my concern with data, they made the call, and I executed it fully."',
      followup: 'This question tests for ego and coachability — both critical at senior level.'
    },
    {
      id: 'beh-priority',
      topic: 'Impact',
      title: 'Tell me about a time you had competing priorities',
      q: 'How do you answer questions about prioritization and time management?',
      a: 'Show a structured approach: clarify business value with stakeholders, estimate effort, sequence by <strong>impact/effort</strong>, and communicate tradeoffs transparently. Pick a story where you juggled a feature deadline against a tech-debt fix — and made a deliberate, communicated choice. Senior engineers are expected to prioritize, not just execute.',
      points: [
        'Start with <strong>how you clarify</strong>: business value, deadlines, risk',
        'Show <strong>impact/effort ranking</strong>, not gut feel',
        '<strong>Communicate tradeoffs</strong> to stakeholders early ("If I do A, B slips by 2 days")',
        'Mention <strong>negotiation</strong>: "I pushed the non-critical feature to next sprint"',
        'End with the <strong>result of good sequencing</strong>'
      ],
      complexity: 'Senior engineers are hired to make priority calls. Junior answers ("my manager told me") fail this question.',
      tip: 'Name a framework: "I ranked by impact over effort, checked with stakeholders, and protected the critical path."',
      followup: 'This is where you show business sense — banking loves candidates who understand trade-offs, not just code.'
    },
    {
      id: 'beh-mentor',
      topic: 'Teamwork',
      title: 'Tell me about a time you mentored or helped a teammate',
      q: 'How do you demonstrate mentorship and team impact?',
      a: 'Senior roles expect you to multiply others, not just yourself. Pick a story where you mentored juniors or interns on testing, code quality or delivery practices. Be specific about HOW (pairing, code review, docs) and the OUTCOME (their growth, adoption of practices). Avoid vague "I helped people" — name a person, a skill, and the result.',
      points: [
        'Be <strong>specific</strong>: name the mentee\'s growth ("a junior went from needing review on every PR to owning a feature")',
        'Show your <strong>method</strong>: pairing, code review, written guides, lunch-and-learns',
        'Mention <strong>scaling knowledge</strong>: runbooks, ADRs, internal docs',
        'Outcome: their <strong>independence</strong> and your <strong>team\'s velocity</strong>',
        'Mentorship is a <strong>multiplier</strong> — it\'s a top senior-level signal'
      ],
      complexity: '"I wrote docs and paired until they could fly solo" beats "I was always happy to help."',
      tip: 'Make the outcome concrete: "I mentored two interns on testing practices, and both returned as full-time hires."',
      followup: 'Banking teams value stability and knowledge-sharing — high turnover is costly, so mentorship is a real selling point.'
    },
    {
      id: 'beh-ambiguity',
      topic: 'Leadership',
      title: 'Tell me about a time you worked with ambiguity',
      q: 'How do you show you thrive when requirements are unclear?',
      a: 'Banking and startup-ish environments have messy, evolving requirements. Pick a story where the spec was vague and you <strong>broke it down, made reasonable assumptions, validated them with stakeholders, and delivered</strong>. Show structure: asked clarifying questions, defined an MVP, iterated. Avoid "I just figured it out" — show your method for taming ambiguity.',
      points: [
        'Show your <strong>method</strong>: clarify → decompose → assume → validate → iterate',
        'Mention <strong>asking smart questions</strong> to stakeholders',
        'Define an <strong>MVP</strong> to deriver risk early',
        'Communicate <strong>assumptions explicitly</strong>: "I assumed X — flag if wrong"',
        'Result: delivered despite unclear inputs'
      ],
      complexity: 'Your performance and scaling stories often fit here: requirements usually shifted while you worked on them.',
      tip: 'Phrases that signal seniority: "I proposed a 1-week spike to derisk the unknowns", "I wrote a 1-page design doc to align stakeholders".',
      followup: 'Ambiguity is where juniors freeze and seniors lead. This question separates the levels.'
    },
    {
      id: 'beh-questions-to-ask',
      topic: 'Framework',
      title: 'Smart Questions to Ask the Interviewer',
      q: 'What should YOU ask at the end of the interview?',
      a: 'Always have 3–5 thoughtful questions ready. Good questions signal seniority, culture-fit research, and genuine interest. Avoid salary/vacation in early rounds (save for the offer stage). Ask about the team, the tech challenges, engineering culture, and how success is measured. Take notes on their answers — it shows engagement.',
      points: [
        '<strong>"What\'s the biggest technical challenge your team is facing right now?"</strong> — shows you care about the work',
        '<strong>"How does the team make technical decisions — consensus, tech lead, RFCs?"</strong> — probes culture',
        '<strong>"What does success look like in the first 90 days for this role?"</strong> — shows ownership',
        '<strong>"How is code quality maintained — reviews, CI gates, testing?"</strong> — shows engineering maturity',
        '<strong>"What\'s the team\'s approach to on-call and incidents?"</strong> — banking-critical, shows you understand ops',
        'Avoid: salary, remote policy, "what does your company do?" (research first)'
      ],
      complexity: 'Asking zero questions = disinterest or lack of preparation. Have them written down and ready.',
      tip: 'When they answer, ask a follow-up: "Interesting — how did that play out in your last incident?" Depth shows engagement.',
      followup: 'Their answers reveal a lot about the team. Listen for red flags: chaos, blame culture, no testing.'
    }
  ]
};
