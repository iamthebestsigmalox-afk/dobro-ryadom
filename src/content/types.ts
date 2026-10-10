export type FeatureIcon = "recycle" | "clock" | "history" | "shield" | "truck" | "heart" | "users" | "map" | "thermometer" | "check" | "building" | "sparkles";

export type LandingContent = {
  metaTitle: string;
  eyebrow: string;
  title: string;
  lead: string;
  image: string;
  cta: { label: string; href: string };
  secondary?: { label: string; href: string };
  featuresTitle: string;
  features: Array<{ icon: FeatureIcon; title: string; text: string }>;
  stepsTitle: string;
  steps: Array<{ title: string; text: string }>;
  lists: Array<{ title: string; tone: "ok" | "no" | "info"; items: string[] }>;
  note?: string;
  band: { title: string; text: string; cta: string; href: string };
};

export type DocContent = {
  title: string;
  lead: string;
  updated: string;
  sections: Array<{ title: string; paragraphs?: string[]; items?: string[] }>;
};
