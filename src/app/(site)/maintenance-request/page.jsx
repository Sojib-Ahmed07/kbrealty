// src/app/maintenance-request/page.jsx
// Maintenance Request for tenants (old maintenance-request.blade.php).
import PageBanner from "@/components/ui/page-banner";
import { Field, FormShell } from "@/components/forms/form-kit";
import { submitMaintenance } from "@/lib/actions/forms";
import { getOffices } from "@/lib/content";
import { melbourneToday } from "@/lib/dates";

export const metadata = {
  title: "Maintenance Request",
  description: "Tenants of Kieler Brown Realty: send a maintenance or repair request to your property manager.",
  alternates: { canonical: "/maintenance-request" },
};

// the earliest allowed date ("today") is refreshed hourly; the server check is the real rule
export const revalidate = 3600;

export default async function MaintenancePage() {
  const offices = await getOffices();
  return (
    <>
      <PageBanner settingKey="maintenance_request" title="Maintenance Request" titleFromSetting />
      <div className="contact-inner-section sp1 appraisal-section">
        <div className="container">
          <div className="row">
            <div className="col-12">
              <div className="contact-form-area">
                <h2 className="form-title">Maintenance Request Form</h2>
                <FormShell action={submitMaintenance} submitText="Submit" ariaLabel="Maintenance request">
                  <Field col="col-md-6" name="date" label="Date" type="date" required min={melbourneToday()} />
                  <Field col="col-md-6" name="tenant_name" label="Tenant's Name" required autoComplete="name" />
                  <Field col="col-md-6" name="email" label="Email Address" type="email" required autoComplete="email" />
                  <Field col="col-md-6" name="phone" label="Phone Number" type="tel" inputMode="tel" required autoComplete="tel" />
                  <Field name="tenant_address" label="Tenant's Address" required autoComplete="street-address" />
                  <Field name="manager_name" label="Property Manager" required />
                  <Field name="office_address" label="Office" type="select" required options={offices.map((o) => ({ value: o, label: o }))} />
                  <Field name="requested_repair" label="Requested Repair" type="textarea" required />
                </FormShell>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
