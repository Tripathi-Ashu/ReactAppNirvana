import { useState } from "react";
import { useNavigate, useParams } from "react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Form, Formik } from "formik";
import { getAccount, saveAccount } from "../api/accountsApi";
import { schemas } from "../schema";
import Stepper from "../components/wizard/Stepper";
import GeneralInformation from "../components/wizard/GeneralInformation";
import PointOfContact from "../components/wizard/PointOfContact";
import BusinessOverview from "../components/wizard/BusinessOverview";
import CompanyDetails from "../components/wizard/CompanyDetails";

const titles = ["General Information", "Point of Contact", "Business Overview", "Company Details"];
const stepViews = [GeneralInformation, PointOfContact, BusinessOverview, CompanyDetails];

const emptyValues = {
  uei: "", accountType: "B2C", enterprise: false, organizationName: "", subDomain: "", logoName: "",
  pocFirstName: "", pocLastName: "", pocEmail: "", pocPhone: "",
  businessOverview: "", primaryNaics: "", cageCode: "", website: "", address: "",
  accountExecutive: "", customerSuccess: "",
};

export default function ClientForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [step, setStep] = useState(0);

  const { data, isPending } = useQuery({
    queryKey: ["account", id],
    queryFn: () => getAccount(id),
    enabled: Boolean(id),
    gcTime: 0,
  });

  const save = useMutation({
    mutationFn: saveAccount,
    onSuccess: (_, values) => {
      queryClient.invalidateQueries({ queryKey: ["accounts"] });
      navigate(`/accounts?type=${values.accountType}`);
    },
  });

  if (id && isPending) return <p className="p-6">Loading...</p>;
  if (id && !data) return <p className="p-6">Client not found.</p>;

  const StepView = stepViews[step];
  const isLast = step === titles.length - 1;

  const onSubmit = (values, { setTouched, setSubmitting }) => {
    if (isLast) return save.mutate(values);
    setStep(step + 1);
    setTouched({});
    setSubmitting(false);
  };

  return (
    <div className="grid min-h-[calc(100vh-140px)] lg:grid-cols-2">
     {/* left side: phone image */}
      <div className="hidden bg-[#f6f6f6] lg:block">
        <div className="sticky top-0 h-[calc(100vh-140px)] bg-[url('/phone-clear.png')] bg-contain bg-center bg-no-repeat" />
      </div>

      {/* right side: form */}
      <div className="bg-[#f0f6ff] px-[50px] py-6">
        <Stepper steps={titles} current={step} />
        <h2 className="mb-4 text-[24px] font-semibold">{titles[step]}</h2>

        <Formik initialValues={{ ...emptyValues, ...data }} validationSchema={schemas[step]} onSubmit={onSubmit}>
          {({ values }) => (
            <Form noValidate>
              <div className="space-y-3 rounded-3xl border border-gray-200 bg-white p-7 shadow-md">
                <StepView />
              </div>

              {save.isError && <p className="mt-3 text-red-600">Could not save. Please try again.</p>}

              <div className="mt-5 flex justify-end gap-[27px] pr-[42px]">
                {step > 0 && (
                  <button type="button" onClick={() => setStep(step - 1)} className="mr-auto h-[56px] cursor-pointer px-4 font-semibold">
                    Back
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => navigate("/accounts")}
                  className="h-[56px] cursor-pointer rounded-lg border border-gray-300 bg-white px-[22px] font-semibold text-[#374151]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={save.isPending || !schemas[step].isValidSync(values)}
                  className="h-[56px] cursor-pointer rounded-lg bg-[#ffd60a] px-[24px] font-semibold text-[#111827] disabled:cursor-not-allowed disabled:bg-[#f7e99a] disabled:text-gray-400"
                >
                  {isLast ? "Submit" : "Next"}
                </button>
              </div>
            </Form>
          )}
        </Formik>
      </div>
    </div>
  );
}