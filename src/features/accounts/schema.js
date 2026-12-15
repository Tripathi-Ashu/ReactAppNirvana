import * as Yup from "yup";

const required = Yup.string().trim().required("This field is required");

// One schema per wizard step. Confirm the rules with the backend team.
export const schemas = [
  Yup.object({
    uei: required.matches(/^[A-Za-z0-9]{1,12}$/, "UEI: letters and numbers, up to 12"),
    organizationName: required,
    subDomain: required.matches(/^[a-z0-9]([a-z0-9-]*[a-z0-9])?$/, "Use lowercase letters, numbers or hyphens"),
  }),
  Yup.object({
    pocFirstName: required,
    pocLastName: required,
    pocEmail: required.email("Enter a valid email"),
  }),
  Yup.object({
    industry: required,
    capabilities: Yup.array().of(Yup.string()).min(1, "Select at least one capability").required("Select at least one capability"),
  }),
  Yup.object({
    website: Yup.string().url("Enter a full URL, like https://example.com"),
    companyEmail: Yup.string().email("Enter a valid email"),
    legalName: required,
    address: required,
    city: required,
    state: Yup.string().trim(),
    zipCode: required,
  }),
];
