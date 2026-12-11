import { TextField } from "./fields";

export default function CompanyDetails() {
  return (
    <>
      <TextField name="website" label="Website" placeholder="https://example.com" />
      <TextField name="address" label="Address" multiline rows={3} />
    </>
  );
}
