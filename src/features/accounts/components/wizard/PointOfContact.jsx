import { PhoneFields, SearchSelect, TextField } from "./fields";

const designations = ["Account Representative", "Business Development Manager", "CEO", "CFO", "COO", "Director", "Owner", "President", "Program Manager", "Other"];

export default function PointOfContact() {
  return (
    <>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <TextField name="pocFirstName" label="First Name" required placeholder="Enter First Name" />
        <TextField name="pocLastName" label="Last Name" required placeholder="Enter Last Name" />
      </div>
      <TextField name="pocEmail" label="Email" required type="email" />
      <SearchSelect name="pocDesignation" label="Designation" options={designations} placeholder="Start typing" />
      <PhoneFields />
    </>
  );
}
