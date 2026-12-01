// src/app/request-an-appraisal/page.jsx
// Request an Appraisal (old appraisal-request.blade.php). ?type=sale|rent pre-selects the appraisal type.
import PageBanner from "@/components/ui/page-banner";
import { Field, FormShell, Radios } from "@/components/forms/form-kit";
import { submitAppraisal } from "@/lib/actions/forms";
import { getSiteData } from "@/lib/queries/site";

export const metadata = {
  title: "Request An Appraisal",
  description: "Request a free sale or rental appraisal of your property from Kieler Brown Realty.",
  alternates: { canonical: "/request-an-appraisal" },
};

export default async function AppraisalPage({ searchParams }) {
  const { type } = await searchParams;
  const prefilled = type === "sale" || type === "rent" ? type : undefined;
  const { types } = await getSiteData();
  return (
    <>
      <PageBanner settingKey="appraisal_request" title="Request An Appraisal" titleFromSetting />
      <div className="contact-inner-section sp1 appraisal-section">
        <div className="container">
          <div className="row">
            <div className="col-12">
              <div className="contact-form-area">
                <h2 className="form-title">Appraisal Request Form</h2>
                <FormShell action={submitAppraisal} submitText="Submit" ariaLabel="Appraisal request">
                  <Radios
                    key={prefilled ?? "none"}
                    name="appraisal_type"
                    legend="What type of appraisal do you need?"
                    required
                    defaultValue={prefilled}
                    options={[
                      { value: "sale", label: "Sale" },
                      { value: "rent", label: "Rent" },
                    ]}
                  />
                  <Field col="col-md-6" name="first_name" label="First Name" required autoComplete="given-name" />
                  <Field col="col-md-6" name="last_name" label="Last Name" required autoComplete="family-name" />
                  <Field col="col-md-6" name="email" label="Email Address" type="email" required autoComplete="email" />
                  <Field col="col-md-6" name="phone" label="Phone Number" type="tel" inputMode="tel" required autoComplete="tel" />
                  <Field
                    name="property_type_id"
                    label="Property Type"
                    type="select"
                    required
                    options={[{ value: "", label: "Select property type" }, ...types.map((t) => ({ value: String(t.id), label: t.name }))]}
                  />
                  <Field name="address" label="Address" required autoComplete="street-address" />
                  <Field col="col-md-12" name="suburb" label="Suburb" required autoComplete="address-level2" />
                  <Field name="other_information" label="Other Information" type="textarea" />
                  <Radios
                    col="col-md-6"
                    name="communication_method"
                    legend="How should we get in touch with you?"
                    required
                    defaultValue="email"
                    options={[
                      { value: "email", label: "Email" },
                      { value: "phone", label: "Phone" },
                    ]}
                  />
                </FormShell>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
