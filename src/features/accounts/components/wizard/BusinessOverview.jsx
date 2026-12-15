import { MultiSelect, SearchSelect } from "./fields";

const industries = [...new Set([
  "Accounting and Auditing", "Advertising", "Aviation", "Agriculture", "Arts and Entertainment",
  "Banking and Financial Services", "Cannabis", "Construction", "Technology", "Education", "Employee Benefits and HR",
  "Energy", "Engineering", "Gaming and Gambling", "Government", "Health Care", "Hospitality", "Insurance",
  "Legal Services", "Manufacturing", "Pharmaceutical", "Real Estate", "Retail", "Securities", "Sports",
  "Tax Services", "Telecommunications", "Transportation", "Yellow Book",
])];

const capabilities = [...new Map([
  "3D Modeling", "Access Controls", "Accessibility Compliance", "Additive Manufacturing",
  "Advanced Analytics Deployment", "Advanced Manufacturing", "Advanced Weapons Systems", "Aerospace Platforms",
  "Agricultural Products", "AI-Enabled Targeting", "AI/ML Integration", "Aircraft Carriers",
  "Application Modernization", "Artificial Intelligence", "Audit Readiness", "Automated Assembly",
  "Autonomous Maritime Vehicles", "Autonomous Systems", "Autonomous Vehicles", "Budget Oversight",
  "Building Products", "Call Center Operations", "Chemical Products", "Claims Processing",
  "Classified Data Storage", "Classified Info", "Clearance-Ready Onboarding", "Cloud Adoption Strategies",
  "Cloud Deployment", "Code Review Protocols", "Collaboration Programs", "Command and Control", "Compliance",
  "Continuous Integration/Deployment", "Contractual Security Clauses", "Cost Control Processes", "Customer Service",
  "Cyber Defense Operations", "Cybersecurity", "Cybersecurity Solutions", "Dashboard Development", "Data Analytics",
  "Data Fusion Analytics", "Data Integration", "Data Protection", "Decision Support Tools", "Deliverable Monitoring",
  "Design Optimization", "DevSecOps Pipelines", "DFARS/CMMC Compliance", "DFARS Compliance", "Diversity Initiatives",
  "Diversity Recruitment", "Drug Products", "Electronic Countermeasures", "Electronic Warfare",
  "Embedded System Security", "Emerging Tech Adoption", "Environmental Products", "Environmental Standards",
  "Export Controls", "Facility Clearance Management", "FAR/DFARS Adherence", "Fighter Aircraft", "Financial Products",
  "Food & Kitchen Products", "Health Data Analytics", "Heavy Machinery Products", "Helpdesk Support",
  "Hypersonic Weapons", "Incident Response", "Incident Response Planning", "Industrial Products", "Innovation",
  "Innovation Incentives", "Innovation Management", "Integrated Air Defense", "Integration Testing",
  "Intellectual Property", "Interoperability Solutions", "Intuitive Interface Design", "Inventory Tracking",
  "IP Risk Assessment", "Issue Resolution", "ITAR/EAR Adherence", "ITAR/EAR Controls", "Iterative Design",
  "IT Infrastructure", "Jamming Technologies", "Legacy System Migration", "Licensing Agreements",
  "Lifecycle Maintenance", "Lifecycle Support Services", "Logistics and Sustainment", "Logistics Risk Management",
  "Machine Learning", "Medical Device Products", "Military Helicopters", "Missile Defense Technology",
].map((label) => [label.toLowerCase(), label]))].map(([, label]) => label);

const accountRepresentatives = ["account representative"];
const customerSuccessContacts = ["customer success"];

export default function BusinessOverview() {
  return (
    <>
      <SearchSelect name="industry" label="Industry" required options={industries} placeholder="Select or start typing" />
      <MultiSelect name="capabilities" label="Capabilities" required options={capabilities} />
      <MultiSelect name="accountExecutive" label="Account Representative" options={accountRepresentatives} placeholder="Start typing" />
      <MultiSelect name="customerSuccess" label="Customer Success" options={customerSuccessContacts} placeholder="Start typing" />
    </>
  );
}
