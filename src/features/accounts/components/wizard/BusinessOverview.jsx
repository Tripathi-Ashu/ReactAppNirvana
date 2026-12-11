import { TextField } from "./fields";

export default function BusinessOverview() {
  return (
    <>
      <TextField name="businessOverview" label="Business Overview" multiline rows={5} />
      <TextField name="primaryNaics" label="Primary NAICS" />
      <TextField name="cageCode" label="Cage Code" />
    </>
  );
}
