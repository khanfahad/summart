import type { PaperSummary } from "./summary-schema";

// Bundled example so the UI can be explored before an API key is configured.
// Based on the published multilab ego-depletion registered replication report
// (Hagger et al., 2016) — verify against the original before citing.
export const EXAMPLE_SUMMARY: PaperSummary = {
  meta: {
    title:
      "A Multilab Preregistered Replication of the Ego-Depletion Effect",
    authors: [
      "Martin S. Hagger",
      "Nikos L. D. Chatzisarantis",
      "Hugo Alberts",
      "Calvin O. Anggono",
      "Cédric Batailler",
      "Angela R. Birt",
    ],
    year: 2016,
    venue: "Perspectives on Psychological Science",
    doi: "10.1177/1745691616652873",
    paper_type: "meta_analysis",
    reading_time_original_minutes: 45,
  },
  one_liner:
    "When 23 labs ran the same willpower-drains-like-a-muscle experiment, the famous ego-depletion effect all but vanished.",
  tldr: "Ego depletion — the idea that self-control is a limited resource that runs out with use — is one of social psychology's most cited findings. This registered replication report had 23 labs run an identical, preregistered version of a standard depletion protocol (a letter-crossing task followed by a multi-source interference task). The pooled effect was essentially zero, in striking contrast to the medium effect sizes reported across two decades of prior literature. The abstract tells you the effect was 'close to zero'; what it glosses over is that the protocol was approved in advance by leading depletion researchers, which makes the usual 'they did it wrong' defense much harder to sustain.",
  why_it_matters:
    "Hundreds of studies, interventions, and pop-science books were built on ego depletion. This paper is a landmark of the replication era: it shows how publication bias can inflate an entire literature, and it changed how the field weighs meta-analyses of small studies against large preregistered replications.",
  research_question:
    "Does exerting self-control on one task reliably impair performance on a subsequent, unrelated self-control task?",
  study_flow: [
    {
      stage: "Protocol fixed",
      detail:
        "A standard two-task depletion protocol was preregistered and vetted in advance, including by researchers who originally developed the paradigm.",
    },
    {
      stage: "23 labs recruited",
      detail:
        "Laboratories across multiple countries each collected an independent sample using the identical procedure and materials.",
    },
    {
      stage: "Depletion manipulation",
      detail:
        "Participants completed a letter-crossing ('e-crossing') task designed to either demand inhibitory control (depletion condition) or not (control).",
    },
    {
      stage: "Outcome task",
      detail:
        "All participants then completed the multi-source interference task; reaction-time variability indexed self-control performance.",
    },
    {
      stage: "Pooled analysis",
      detail:
        "Effects were combined meta-analytically across labs, with preregistered exclusion criteria and analyses.",
    },
  ],
  sample: {
    n: 2141,
    n_verbatim: "N = 2,141 across 23 laboratories",
    population:
      "University students participating at psychology labs in multiple countries.",
    recruitment: "local participant pools at each participating laboratory",
    notable_characteristics: [
      "23 independent labs",
      "Preregistered protocol",
      "Multi-country",
    ],
  },
  key_findings: [
    {
      headline: "The pooled ego-depletion effect was essentially zero",
      explanation:
        "Across all 23 labs, performing an effortful self-control task first produced no meaningful decrement on the second task. The confidence interval comfortably included zero.",
      supported_by: "stated_in_paper",
      verbatim_evidence:
        "results from the meta-analysis of these data indicated that the size of the ego-depletion effect was small with 95% confidence intervals that encompassed zero",
    },
    {
      headline: "No single lab showed a convincing depletion effect",
      explanation:
        "Between-lab variability was low: this was not a case of a real effect appearing in some labs and washing out on average — the effect was absent nearly everywhere.",
      supported_by: "stated_in_paper",
      verbatim_evidence: null,
    },
    {
      headline: "Two decades of literature likely reflect publication bias",
      explanation:
        "The gap between the near-zero replication estimate and the medium effects in earlier meta-analyses is most plausibly explained by selective publication of positive results and small-sample noise — a conclusion the field has largely accepted since.",
      supported_by: "interpreted",
      verbatim_evidence: null,
    },
  ],
  statistics: [
    {
      label: "Pooled ego-depletion effect",
      value_verbatim: "d = 0.04, 95% CI [−0.07, 0.15]",
      kind: "effect_size",
      magnitude: "negligible",
      magnitude_score: 0.03,
      plain_language:
        "A d of 0.04 is functionally zero — if you compared a random 'depleted' person to a random control, the depleted person would perform worse only about 51% of the time, barely better than a coin flip. For context, the prior literature had suggested effects around d = 0.6.",
    },
    {
      label: "Prior meta-analytic estimate (for contrast)",
      value_verbatim: "d = 0.62 (Hagger et al., 2010)",
      kind: "effect_size",
      magnitude: "medium",
      magnitude_score: 0.6,
      plain_language:
        "The earlier literature suggested a medium-to-large effect — the kind you would notice in everyday life. The replication estimate is roughly fifteen times smaller, which is why this paper landed so hard.",
    },
  ],
  limitations: [
    {
      limitation: "Only one depletion protocol was tested",
      severity: "moderate",
      why_it_matters:
        "Defenders argue the letter-crossing task may be a weak manipulation; the study rules out this protocol, not every conceivable version of ego depletion.",
    },
    {
      limitation: "Student samples only",
      severity: "minor",
      why_it_matters:
        "Generalization beyond young university populations is untested — though this mirrors the original literature, so it does not weaken the replication comparison.",
    },
    {
      limitation: "Computerized outcome task differs from classic behavioral measures",
      severity: "moderate",
      why_it_matters:
        "Early depletion studies used tasks like persistence on unsolvable puzzles; a reaction-time measure may not capture the same construct, leaving room for debate about what exactly failed to replicate.",
    },
  ],
  practice_takeaways: [
    {
      audience: "clinician",
      takeaway:
        "Be cautious with interventions framed around 'conserving willpower' as a depletable resource — the empirical foundation is far weaker than the popular literature suggests.",
    },
    {
      audience: "student",
      takeaway:
        "When a famous effect rests on many small studies, check whether a large preregistered replication exists before building an argument on it.",
    },
    {
      audience: "researcher",
      takeaway:
        "Registered replication reports with adversarial protocol approval are the strongest available tool for testing contested effects — consider them before another small conceptual replication.",
    },
  ],
  jargon_buster: [
    {
      term: "Ego depletion",
      plain_definition:
        "The hypothesis that self-control draws on a limited inner resource, so using it on one task leaves less for the next — like a muscle tiring.",
    },
    {
      term: "Registered Replication Report (RRR)",
      plain_definition:
        "A multi-lab study where the method and analysis plan are peer-reviewed and locked in before any data are collected, and results are published regardless of outcome.",
    },
    {
      term: "Cohen's d",
      plain_definition:
        "A standardized way to express the size of a difference between two groups. Rough benchmarks: 0.2 small, 0.5 medium, 0.8 large.",
    },
    {
      term: "Publication bias",
      plain_definition:
        "The tendency for positive, exciting results to get published while null results stay in the file drawer — which inflates how strong an effect looks in the literature.",
    },
  ],
  quality_signals: {
    preregistered: true,
    open_data: true,
    replication: true,
    conflicts_of_interest_noted: null,
    sample_size_adequate: "yes",
  },
  source_depth: "full_text",
};
