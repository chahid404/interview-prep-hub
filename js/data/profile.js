/* ============================================================
   Your profile. The dashboard and the Behavioral track read it.
   To use your own: copy this file to js/data/profile.local.js
   (git ignores that file) and fill in your details there.
   ============================================================ */
window.PROFILE = {
  name: '',
  role: '',
  location: '',
  // Measured results from your resume, shown on the dashboard. Leave empty to hide the section.
  // Example: { value: '85%', label: 'SQL query speedup after adding composite indexes' }
  wins: [],
  // Your STAR stories. They appear in the Behavioral track under "Your stories".
  stories: [
    {
      id: 'beh-story-template',
      topic: 'Your stories',
      title: 'Story template: a performance win',
      q: 'Tell me about a time you improved performance or solved a hard technical problem.',
      a: 'Replace this with your own story in about 90 seconds: the system, the problem, what you measured, what you changed, and the result with a number.',
      points: [
        '<strong>S</strong>: the system and why the problem mattered to users or the business',
        '<strong>T</strong>: what you were responsible for',
        '<strong>A</strong>: how you found the cause (profiling, EXPLAIN ANALYZE, traces) and what you changed',
        '<strong>R</strong>: the measured result, before and after',
        'Tie it to the job: why this skill matters for the role you are applying to'
      ],
      complexity: 'One strong story answers several questions: a performance win, a hard problem, taking initiative, a technical decision.',
      tip: 'Lead with the metric. It is your hook. Then walk through how you found and fixed the problem.',
      followup: 'Expect: "How did you measure?", "What was the bottleneck?", "How did you decide what to fix first?"'
    }
  ]
};
