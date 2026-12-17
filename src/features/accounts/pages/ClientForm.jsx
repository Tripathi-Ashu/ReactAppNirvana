import { useEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Form, Formik } from "formik";
import { getAccount, saveAccount } from "../api/accountsApi";
import { schemas } from "../schema";
import AccountsList from "./AccountsList";
import Stepper from "../components/wizard/Stepper";
import GeneralInformation from "../components/wizard/GeneralInformation";
import PointOfContact from "../components/wizard/PointOfContact";
import BusinessOverview from "../components/wizard/BusinessOverview";
import CompanyDetails from "../components/wizard/CompanyDetails";
import "../accounts.css";

const titles = ["General Information", "Point of Contact", "Business Overview", "Company Details"];
const stepViews = [GeneralInformation, PointOfContact, BusinessOverview, CompanyDetails];

const emptyValues = {
  uei: "", accountType: "B2C", enterprise: false, organizationName: "", subDomain: "", logoName: "",
  pocFirstName: "", pocLastName: "", pocEmail: "", pocDesignation: "", pocPhone: "", phoneCountry: "US", phonePrefix: "+1", phoneExtension: "",
  businessOverview: "", primaryNaics: "", cageCode: "", website: "", address: "",
  industry: "", capabilities: [], accountExecutive: ["account representative"], customerSuccess: ["customer success"],
  companyEmail: "", addressLine2: "", city: "", state: "", zipCode: "", country: "",
  legalName: "", legalStructure: "", duns: "", sic: "",
  companySize: "", revenue: "", yearEstablished: "",
};

function ClientFormDialog({ title, onClose, children, scrollMode = "outer", resetKey }) {
  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previousOverflow; };
  }, []);

  return (
    <>
      <AccountsList />
      <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/35 p-3 sm:p-6">
        <div key={resetKey} className="max-h-[calc(100dvh-24px)] w-full max-w-[928px] overflow-hidden rounded-[24px] bg-white shadow-2xl sm:max-h-[calc(100dvh-48px)]">
          <section role="dialog" aria-modal="true" aria-labelledby="client-form-dialog-title"
            className={`acc-dialog-section max-h-[calc(100dvh-24px)] p-4 sm:max-h-[calc(100dvh-48px)] sm:p-7 ${scrollMode === "outer" ? "mr-2 w-[calc(100%-8px)] overflow-y-auto" : "w-full overflow-hidden"}`}>
          <div className="acc-dialog-header mb-3 flex items-center justify-between">
            <h2 id="client-form-dialog-title" className="text-xl font-semibold text-[#111827]">{title}</h2>
            <button type="button" aria-label="Close client form" onClick={onClose}
              className="rounded-md px-2 text-2xl leading-8 text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-900">
              ×
            </button>
          </div>
          {children}
          </section>
        </div>
      </div>
    </>
  );
}

export default function ClientForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const selectedType = searchParams.get("type") === "B2B" ? "B2B" : "B2C";
  const queryClient = useQueryClient();
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1); // 1 = forward, -1 = back (decides the slide direction)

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

  if (id && isPending) {
    return <ClientFormDialog title="Edit Client" onClose={() => navigate(`/accounts?type=${selectedType}`)}>
      <p className="p-6">Loading client...</p>
    </ClientFormDialog>;
  }
  if (id && !data) {
    return <ClientFormDialog title="Edit Client" onClose={() => navigate(`/accounts?type=${selectedType}`)}>
      <p className="p-6">Client not found.</p>
    </ClientFormDialog>;
  }

  const StepView = stepViews[step];
  const isLast = step === titles.length - 1;

  const onSubmit = (values, { setTouched, setSubmitting }) => {
    if (isLast) return save.mutate(values);
    setDir(1);
    setStep(step + 1);
    setTouched({});
    setSubmitting(false);
  };

  return (
    <ClientFormDialog
      title={id ? "Edit Client" : "Add New Client"}
      onClose={() => navigate(`/accounts?type=${selectedType}`)}
      scrollMode={isLast ? "inner" : "outer"}
    >
        <div className="acc-form mx-auto w-full max-w-[740px]">
          <Stepper steps={titles} current={step} />

          <Formik initialValues={{ ...emptyValues, accountType: selectedType, ...data }} validationSchema={schemas[step]} onSubmit={onSubmit}>
            {() => (
              <Form noValidate>
                {/* key={step}: remounts on every step so the slide-in plays again */}
                <div key={step} className="acc-step" style={{ "--acc-from": `${dir * 18}px` }}>
                  <h2 className="acc-step-title mb-3 text-[24px] font-semibold tracking-tight text-[#111827]">{titles[step]}</h2>

                  <div className={isLast
                    ? "acc-stagger acc-step-panel max-h-[calc(100dvh-300px)] space-y-4 overflow-y-auto pr-2"
                    : "acc-stagger acc-step-panel space-y-3 rounded-3xl border border-gray-200 bg-white p-5 shadow-[0_8px_30px_rgba(15,23,42,0.08)]"}>
                    <StepView />
                  </div>
                </div>

                {save.isError && (
                  <p role="alert" className="mt-3 text-red-600">
                    Could not save the client: {save.error.message}. Please check the connection and try again.
                  </p>
                )}

                <div className="acc-dialog-actions mt-3 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      if (step > 0) {
                        setDir(-1);
                        setStep(step - 1);
                      } else {
                        navigate(`/accounts?type=${selectedType}`);
                      }
                    }}
                    className="h-[44px] cursor-pointer rounded-lg border border-gray-300 bg-white px-[26px] font-semibold text-[#374151] transition duration-150 hover:-translate-y-0.5 hover:bg-gray-50 hover:shadow-md active:translate-y-0"
                  >
                    {step > 0 ? "Previous" : "Cancel"}
                  </button>
                  <button
                    type="submit"
                    disabled={save.isPending}
                    className="h-[44px] min-w-[126px] cursor-pointer rounded-lg bg-[#ffd60a] px-[28px] font-semibold text-[#111827] transition duration-150 enabled:hover:-translate-y-0.5 enabled:hover:bg-[#f5cb00] enabled:hover:shadow-[0_2px_5px_rgba(245,203,0,0.18)] enabled:active:translate-y-0 disabled:cursor-not-allowed disabled:bg-[#f7e99a] disabled:text-gray-400"
                  >
                    {isLast ? "Save" : "Next"}
                  </button>
                </div>
              </Form>
            )}
          </Formik>
        </div>
    </ClientFormDialog>
  );
}
