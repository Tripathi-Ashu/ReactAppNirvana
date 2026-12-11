import { TextField } from "./fields";

export default function PointOfContact() {
  return (
    <>
      <TextField name="pocFirstName" label="First Name" required />
      <TextField name="pocLastName" label="Last Name" required />
      <TextField name="pocEmail" label="Email" required type="email" />
      <TextField name="pocPhone" label="Phone" />
    </>
  );
}
