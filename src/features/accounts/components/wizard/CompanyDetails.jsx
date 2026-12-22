import { countryCodes } from "./countryCodes";
import { SearchSelect, SelectField, TextField, WebsiteField } from "./fields";
import naicsOptions from "../../data/naicsOptions.json";
import sicOptions from "../../data/sicOptions.json";

const countryNames = new Intl.DisplayNames(["en"], { type: "region" });
const countries = countryCodes
  .map((code) => ({ value: code, label: countryNames.of(code) || code }))
  .sort((a, b) => a.label.localeCompare(b.label));
const states = [
  "Alabama", "Alaska", "Arizona", "Arkansas", "California", "Colorado", "Connecticut", "Delaware", "District of Columbia", "Florida", "Georgia",
  "Hawaii", "Idaho", "Illinois", "Indiana", "Iowa", "Kansas", "Kentucky", "Louisiana", "Maine", "Maryland", "Massachusetts",
  "Michigan", "Minnesota", "Mississippi", "Missouri", "Montana", "Nebraska", "Nevada", "New Hampshire", "New Jersey", "New Mexico",
  "New York", "North Carolina", "North Dakota", "Ohio", "Oklahoma", "Oregon", "Pennsylvania", "Rhode Island", "South Carolina",
  "South Dakota", "Tennessee", "Texas", "Utah", "Vermont", "Virginia", "Washington", "West Virginia", "Wisconsin", "Wyoming",
];
const legalStructures = ["Sole Proprietorship", "LLC", "Corporation (C, S, B)", "Partnership", "Nonprofit", "Other"];
const naicsCodes = naicsOptions.map(({ code, title }) => `${code} - ${title}`);
const sicCodes = sicOptions.map(({ code, title }) => `${code} - ${title}`);
const companySizes = ["Small", "Medium", "Large", "SBA size standard"];
const revenues = ["Under $1M", "$1M-$10M", "$10M-$50M", "$50M-$100M", "$100M+"];
const years = Array.from({ length: new Date().getFullYear() - 1900 + 1 }, (_, index) => String(new Date().getFullYear() - index));

export default function CompanyDetails() {
  return (
    <>
      <section className="space-y-3 rounded-3xl border border-gray-200 bg-white p-5 shadow-md">
        <h3 className="text-[17px] font-semibold text-gray-800">1. Entity Identifiers</h3>
        <TextField name="legalName" label="Legal Name" required placeholder="Enter Legal Name" />
        <SearchSelect name="legalStructure" label="Legal Structure / Entity Type" options={legalStructures} placeholder="Select Legal Structure / Entity Type" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <TextField name="duns" label="DUNS" placeholder="Start typing" />
          <SearchSelect name="primaryNaics" label="Primary NAICS" options={naicsCodes} placeholder="Select or start typing" allowCustom />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <TextField name="cageCode" label="CAGE Code" placeholder="Start typing" />
          <SearchSelect name="sic" label="SIC" options={sicCodes} placeholder="Select or start typing" allowCustom />
        </div>
      </section>

      <section className="space-y-3 rounded-3xl border border-gray-200 bg-white p-5 shadow-md">
        <h3 className="text-[17px] font-semibold text-gray-800">2. Company Address</h3>
        <TextField name="address" label="Address Line 1" required placeholder="Enter Address Line 1" />
        <TextField name="addressLine2" label="Address Line 2" placeholder="Enter Address Line 2" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <TextField name="city" label="City" required placeholder="Enter City" />
          <SelectField name="state" label="State" options={states} disabled />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <TextField name="zipCode" label="ZIP Code" required placeholder="Enter ZIP Code" />
          <SelectField name="country" label="Country" options={countries} />
        </div>
      </section>

      <section className="space-y-3 rounded-3xl border border-gray-200 bg-white p-5 shadow-md">
        <h3 className="text-[17px] font-semibold text-gray-800">3. Company Overview</h3>
        <TextField name="companyEmail" label="Email" type="email" placeholder="Enter Email" />
        <WebsiteField />
        <SearchSelect name="companySize" label="Company Size" options={companySizes} placeholder="e.g., Small, Large, SBA size standard" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <SearchSelect name="revenue" label="Revenue" options={revenues} placeholder="Select or start typing" />
          <SearchSelect name="yearEstablished" label="Year Established" options={years} placeholder="Select or start typing" />
        </div>
        <TextField name="businessOverview" label="Company Summary or Description" multiline rows={5} placeholder="Enter a description..." />
      </section>
    </>
  );
}
