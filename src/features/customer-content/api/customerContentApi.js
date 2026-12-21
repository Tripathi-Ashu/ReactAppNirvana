const DEFAULT_OVERVIEW_TOOLS = [
  {
    id: "market-intel",
    title: "Market Intel",
    description:
      "Analyze federal contract awards, solicitations, vehicles, vendors, and agency spending insights.",
  },
  {
    id: "lead-prospector",
    title: "Lead Prospector",
    description:
      "Identify key decision-makers, contracting officers, and business development leads.",
  },
];

export async function getCustomerContentOverview() {
  return DEFAULT_OVERVIEW_TOOLS;
}
