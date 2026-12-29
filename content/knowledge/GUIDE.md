# Knowledge World: how entries are written

One JSON file per area in `domains/`. `paths.json` holds the learning paths. Before adding a topic, search all area files so that you do not repeat one.

```json
{
  "id": "optimization",
  "title": "Optimization",
  "group": "Algorithms & optimization",
  "intro": "Two or three sentences: what this area is and why it matters to an AI researcher or architect.",
  "startWith": ["gradient-descent"],
  "evolution": [{ "year": "1847", "event": "Cauchy describes steepest descent", "why": "What changed and what problem it fixed", "topic": "gradient-descent" }],
  "openQuestions": ["A question nobody has settled"],
  "topics": [{
    "id": "gradient-descent",
    "title": "Gradient descent",
    "kind": "method",
    "priority": "must",
    "level": 1,
    "year": "1847",
    "what": "Two to four sentences. Say what it is so that someone who has never heard of it understands.",
    "why": "One or two sentences. Where it shows up, what it replaced, when to use it and when not to.",
    "deeper": ["A niche detail, trap, formula or number worth knowing"],
    "tryIt": "One concrete thing to do in an hour or a weekend.",
    "links": ["stochastic-gradient-descent", "convexity"],
    "resources": [{ "title": "Gradient descent", "url": "https://en.wikipedia.org/wiki/Gradient_descent", "type": "wikipedia" }]
  }]
}
```

- `kind`: concept, method, model, tool, problem, practice, field, story, people
- `priority`: must (expected of a strong candidate), should (senior or principal breadth), niche (specialist), fun (curious or silly)
- `level`: 1 start here, 2 core, 3 advanced, 4 frontier
- `year`: optional string, when it appeared
- `deeper`: optional, one to three items
- `added`: optional date such as `2027-01-31`, for topics added after the first version. The home page lists the newest ones.
- resource `type`: wikipedia, paper, code, course, video, book, article, docs, dataset, demo

## Writing

- Plain, short, specific. Explain terms on first use. The reader knows undergraduate maths and some ML, and wants to be introduced to things.
- Say what problem a thing solved and what replaced it. Name limits and failure modes.
- No filler ("powerful", "revolutionary", "in today's world"). No em dashes.
- Numbers, dates and claims about recent work must come from a source you opened. If something is disputed or fast-moving, say so.
- Use Unicode for maths (x², ∇f, O(n log n)), not LaTeX.

## Resources

- One to four per topic. Prefer the original paper, a clear explanation, and code. Add Wikipedia where the page is useful.
- Give a paper its real title. The checker compares titles with arXiv and YouTube.
- Never link to pirated copies.

## Adding to it

Add a topic to the right area file, link it to at least two others, then run `npm run notes:check -- --links <area>`.
