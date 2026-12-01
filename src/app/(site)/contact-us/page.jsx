// src/app/contact-us/page.jsx
// Contact Us (old contact-us.blade.php): banner, company phone / email / addresses / socials, "Get In Touch" form
// (now actually sends — saved for the admin), FAQ accordion.
import { faFacebookF, faInstagram, faLinkedinIn, faYoutube } from "@fortawesome/free-brands-svg-icons";
import PageBanner from "@/components/ui/page-banner";
import Accordion from "@/components/ui/accordion";
import Icon from "@/components/ui/icon";
import { Svg } from "@/components/ui/svg";
import { Field, FormShell } from "@/components/forms/form-kit";
import { submitContact } from "@/lib/actions/forms";
import { getSiteData } from "@/lib/queries/site";
import { getFaqs } from "@/lib/queries/pages";

export const revalidate = 600;
export const metadata = {
  title: "Contact Us",
  description: "Contact Kieler Brown Realty — call, email or visit our Point Cook and Caroline Springs offices, or send us a message.",
  alternates: { canonical: "/contact-us" },
};

const ADDRESS_STYLE = { fontFamily: "var(--ztc-family-font1)", fontSize: 20, fontWeight: 600, lineHeight: "26px", color: "#030E0F" };

export default async function ContactPage() {
  const [{ company: c }, faqs] = await Promise.all([getSiteData(), getFaqs()]);
  const socials = [
    [c?.facebookLink, faFacebookF, "Facebook"],
    [c?.linkedinLink, faLinkedinIn, "LinkedIn"],
    [c?.instagramLink, faInstagram, "Instagram"],
    [c?.youtubeLink, faYoutube, "YouTube"],
  ].filter(([h]) => h);

  return (
    <>
      <PageBanner settingKey="contact_us" fallbackKey="about_us" title="Contact Us" titleFromSetting />

      <div className="contact-inner-section sp1">
        <div className="container">
          <div className="row align-items-center">
            <div className="col-lg-6">
              <div className="heading1">
                <h5 role="presentation">Contact Us</h5>
                <div className="space32" />
                <h2>Let’s Start the Conversation</h2>
                <div className="space24" />
                <p>{c?.description ?? ""}</p>
                <div className="space40" />
                <div className="number-address-area">
                  <div className="phone-number m-0">
                    <div className="img1">
                      <Svg name="phone" />
                    </div>
                    <div className="content">
                      <p>Phone Number</p>
                      <a href={`tel:${(c?.phone ?? "").replace(/\s+/g, "")}`}>{c?.phone ?? ""}</a>
                    </div>
                  </div>
                  <div className="phone-number m-0">
                    <div className="img1">
                      <Svg name="mail" />
                    </div>
                    <div className="content">
                      <p>Email Address</p>
                      <a href={`mailto:${c?.email ?? ""}`}>{c?.email ?? ""}</a>
                    </div>
                  </div>
                </div>
                {[c?.addressLine1, c?.addressLine2].filter(Boolean).map((line, k) => (
                  <div key={k}>
                    <div className={k ? "space10" : "space32"} />
                    <div className="number-address-area2">
                      <div className="phone-number">
                        <div className="img1">
                          <Svg name="pin" />
                        </div>
                        <div className="content">
                          <p style={ADDRESS_STYLE}>{line}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
                <div className="space40" />
                <div className="social">
                  <ul>
                    {socials.map(([href, icon, label]) => (
                      <li key={label}>
                        <a href={href} aria-label={label} target="_blank" rel="noopener noreferrer">
                          <Icon icon={icon} />
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
            <div className="col-lg-1" />
            <div className="col-lg-5">
              <div className="contact-form-area">
                <h2 className="h4-like">Get In Touch</h2>
                <FormShell action={submitContact} submitText="Send Now" rowClass="row" plain ariaLabel="Send us a message">
                  <Field plain col="col-lg-12" name="first_name" label="First Name" autoComplete="given-name" required />
                  <Field plain col="col-lg-12" name="last_name" label="Last Name" autoComplete="family-name" />
                  <Field plain col="col-lg-12" name="email" label="Email Address" type="email" autoComplete="email" required />
                  <Field plain col="col-lg-12" name="phone" label="Phone Number" type="tel" inputMode="tel" autoComplete="tel" />
                  <Field plain col="col-lg-12" name="message" label="Your Message" type="textarea" required />
                </FormShell>
              </div>
            </div>
          </div>
        </div>
      </div>

      {faqs.length ? (
        <div className="faq-section-area sp1">
          <div className="container">
            <div className="row">
              <div className="col-lg-6 m-auto">
                <div className="heading1 text-center space-margin60">
                  <h5 role="presentation">FAQ,s</h5>
                  <div className="space20" />
                  <h2>Frequently Asked Question</h2>
                </div>
              </div>
            </div>
            <div className="row">
              <div className="col-lg-10 m-auto">
                <div className="faq-area">
                  <Accordion id="accordionExample" items={faqs.map((f) => ({ title: f.question ?? "", body: <p>{f.answer ?? ""}</p> }))} />
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
