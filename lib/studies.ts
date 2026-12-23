import studies from "./studies.json";

export type Study = {
  published: boolean;
  title: string;
  source: string;
  finding: string;
  href: string;
  dots?: { amesOnly: number; both: number; biogenOnly: number };
};

// Add releases newest first. Reuse this ordering for the homepage, archive and sitemap.
export const publishedStudies: Study[] = studies.filter((study) => study.published === true);
