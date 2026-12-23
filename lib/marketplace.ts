import type { ServiceMotif } from "@/components/newui/DitherTile";

export const marketDomains = ["Clinical", "Genomics", "Lab science", "Quantitative"] as const;
export const marketTypes = ["Interactive task", "Scored test", "Expert examples", "Step-by-step runs"] as const;

export type MarketDomain = (typeof marketDomains)[number];
export type MarketType = (typeof marketTypes)[number];

export type MarketEntry = {
  ref?: string;
  name: string;
  line: string;
  domain: MarketDomain;
  type: MarketType;
  motif: ServiceMotif;
  soon?: boolean;
};

export const marketEntries: MarketEntry[] = [
  {
    ref: "NN-ENV-01",
    name: "Blood test results",
    line: "Interpret DNA fragments found in blood plasma.",
    domain: "Clinical",
    type: "Interactive task",
    motif: "target",
  },
  {
    ref: "NN-ENV-02",
    name: "Signs of remaining disease",
    line: "Compare DNA readings taken at different times after treatment.",
    domain: "Genomics",
    type: "Interactive task",
    motif: "trail",
  },
  {
    ref: "NN-ENV-03",
    name: "Cell responses",
    line: "Compare recorded responses of cells to different treatments.",
    domain: "Lab science",
    type: "Interactive task",
    motif: "lattice",
  },
  {
    ref: "NN-ENV-04",
    name: "Cancer trial results",
    line: "Interpret outcomes from a completed cancer trial.",
    domain: "Quantitative",
    type: "Interactive task",
    motif: "checks",
  },
  {
    name: "Patient follow-up",
    line: "Compare a prediction with a recorded follow-up visit.",
    domain: "Clinical",
    type: "Scored test",
    motif: "pages",
    soon: true,
  },
  {
    name: "Genetics examples",
    line: "Follow how an expert interprets a genetic record.",
    domain: "Genomics",
    type: "Expert examples",
    motif: "vault",
    soon: true,
  },
  {
    name: "Lab session",
    line: "Follow the decisions in a lab session, step by step.",
    domain: "Lab science",
    type: "Step-by-step runs",
    motif: "trail",
    soon: true,
  },
  {
    name: "Follow-up outcomes",
    line: "Check an estimate against a recorded outcome.",
    domain: "Quantitative",
    type: "Scored test",
    motif: "target",
    soon: true,
  },
];
