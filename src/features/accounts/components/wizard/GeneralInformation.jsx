import { useFormikContext } from "formik";
import { Label, Switch, TextField } from "./fields";

export default function GeneralInformation() {
  const { values, setFieldValue } = useFormikContext();

  return (
    <>
      <TextField name="uei" label="UEI" required placeholder="Enter Your organization UEI" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Switch label="Account Type" required off="B2C" on="B2B" checked={values.accountType === "B2B"}
          onChange={(v) => setFieldValue("accountType", v ? "B2B" : "B2C")} />
        <Switch label="Enterprise" off="NO" on="YES" checked={values.enterprise}
          onChange={(v) => setFieldValue("enterprise", v)} />
      </div>
      <TextField
        name="organizationName"
        label="Organization Name"
        required
        placeholder="Enter Your Organization Name"
        onChange={(event) => {
          const organizationName = event.target.value;
          setFieldValue("organizationName", organizationName);
          setFieldValue(
            "subDomain",
            organizationName.toLowerCase().replace(/[^a-z0-9]/g, "")
          );
        }}
      />
      <TextField name="subDomain" label="Sub Domain" required suffix=".nlproducts.net" placeholder="Enter Your Desirable Sub Domain" />
      <div>
        <Label>Logo</Label>
        <p className="mb-1 text-[13px] text-gray-600">
          Companies with a logo get 3x more profile views from potential teaming partners.
        </p>
        <label className="block cursor-pointer rounded-lg border border-gray-300 px-4 py-2 text-[14px] text-gray-500">
          ↑ {values.logoName || "Upload Logo"}
          <input type="file" accept="image/*" className="sr-only"
            onChange={(e) => setFieldValue("logoName", e.target.files[0]?.name ?? "")} />
        </label>
      </div>
    </>
  );
}
