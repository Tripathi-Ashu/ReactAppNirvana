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
  Yup.object({}),
  Yup.object({
    website: Yup.string().url("Enter a full URL, like https://example.com"),
  }),
];
