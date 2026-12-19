import type { Metadata } from "next";
import { PolicySection, TextPage } from "@/components/sections/text-page";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = {
  title: "Privacy policy",
  description: "What TyniTales collects, why, who helps us run the service, and how to delete your gifts and account.",
  alternates: { canonical: "/privacy" },
};

const UPDATED = "19 December 2026";

export default function PrivacyPage() {
  const { email } = siteConfig.contact;
  const mail = <a href={`mailto:${email}`}>{email}</a>;
  return (
    <TextPage
      eyebrow={`Last updated ${UPDATED}`}
      title="Privacy"
      accent="policy."
      intro={
        <p>
          TyniTales (tynitales.com) is run by Tushar Bahadur in India (“we”, “us”). This policy explains what we collect when
          you make or open a gift, why, and the choices you have. We keep it short and we don’t sell your data.
        </p>
      }
    >
      <PolicySection title="What we collect">
        <ul>
          <li>
            <strong>Your account.</strong> If you sign in with Google, we receive your name, email address and profile
            picture from Google. If you sign in with a code sent by email, we receive just your email address. If you
            pay for a gift without signing in, we create an account from the email address you type at checkout (we
            don’t check it then; you prove it’s yours when you sign in with it later), save the gift to it and email you
            the gift’s link. If that address already has an account, the gift is added to it.
          </li>
          <li>
            <strong>Your gifts.</strong> When you make a gift live, we store what’s in it: the names, text, photos, stickers
            and music choice you added, its link, and when it’s scheduled to open.
          </li>
          <li>
            <strong>Gift passwords.</strong> If you lock a gift, we store only a one-way scrambled (hashed) version of the
            password, never the password itself.
          </li>
          <li>
            <strong>Opens.</strong> We count how many times a gift is opened and when it was first and last opened, so you
            can see it. We don’t record who opened it.
          </li>
          <li>
            <strong>Payments.</strong> Razorpay processes payments. You enter your card, UPI or bank details in
            Razorpay’s own payment window, under Razorpay’s privacy policy; they never reach us. To start a payment we
            give Razorpay your email address (so it can send your receipt) and an internal account reference (so we can
            match the payment to your gift). We keep the Razorpay order and payment references, the amount and the date,
            to confirm your gift and handle refunds.
          </li>
          <li>
            <strong>Messages.</strong> If you contact us, we keep your email address and message so we can reply.
          </li>
          <li>
            <strong>Technical data.</strong> Like every website, our servers see basic request data (such as IP address and
            browser type) for security and to keep the site running. To stop abuse (like password guessing), we keep a
            scrambled version of your IP address for one day, never the address itself. We measure page speed with
            Vercel Speed Insights, which doesn’t use cookies or identify you.
          </li>
        </ul>
      </PolicySection>

      <PolicySection title="What stays on your device">
        <p>
          While you make a gift, it’s saved as a draft in your browser’s storage on your device, photos included. If
          you’re signed in, the draft is also saved to your account so you can open it on another device; only you can
          see it. Drafts are deleted when the gift goes live, when you delete them, or after 60 days untouched.
        </p>
      </PolicySection>

      <PolicySection title="How we use it">
        <ul>
          <li>To build, show and deliver your gift to the person you send it to</li>
          <li>To let you sign in, see your gifts and change them</li>
          <li>To take payments and issue refunds</li>
          <li>To answer your messages and help when something goes wrong</li>
          <li>To keep the service secure and prevent abuse</li>
        </ul>
        <p>We don’t use your gifts or photos for advertising, and we don’t sell or rent personal data to anyone.</p>
      </PolicySection>

      <PolicySection title="Who can see a gift">
        <p>
          A gift can be opened by anyone who has its link (and its password, if you set one). Photos in a live gift are
          stored at hard-to-guess web addresses so they can load in the gift. Gift pages are marked so search engines don’t
          index them, and we never list them publicly. Share your link only with people you want to see it.
        </p>
      </PolicySection>

      <PolicySection title="Services that help us run TyniTales">
        <ul>
          <li>
            <strong>Vercel</strong>: hosts the website
          </li>
          <li>
            <strong>Supabase</strong>: stores accounts, gifts and photos, and handles sign-in
          </li>
          <li>
            <strong>Google</strong>: “Sign in with Google”, and Google Analytics for visit counts (not on gift pages)
          </li>
          <li>
            <strong>Meta</strong> (Facebook, Instagram): measures how our ads perform (not on gift pages)
          </li>
          <li>
            <strong>Razorpay</strong>: payments and refunds
          </li>
          <li>
            <strong>Resend</strong>: sends sign-in codes, and delivers messages you send us through the contact form
          </li>
          <li>
            <strong>YouTube</strong>: plays a gift’s song, through its privacy-enhanced (no-cookie) player, when the person
            opening the gift presses play
          </li>
        </ul>
        <p>
          These providers process data for us under their own privacy policies, and some store it outside India
          (including in the United States). Razorpay and Google also act on their own account for payments and Google
          sign-in. We share only what each one needs to do its job. We may also disclose information if the law
          requires it.
        </p>
      </PolicySection>

      <PolicySection title="How long we keep it">
        <p>
          Live gifts stay online for good, until you delete them or your account. Account details are kept while your
          account exists. Drafts are deleted after 60 days without changes. Photos uploaded at a checkout that was never paid for are
          deleted after two days. Abuse-prevention records are kept for one
          day. When you delete your account, a record of any payments (amount, date and Razorpay’s reference) is kept,
          no longer linked to you, for as long as tax and accounting laws require. Messages are kept as long as needed to
          help you. Copies in our providers’ backups expire on their own schedule.
        </p>
      </PolicySection>

      <PolicySection title="Your choices and rights">
        <ul>
          <li>
            <strong>See your data:</strong> your profile shows your account details and gifts, under “Your data”
          </li>
          <li>
            <strong>Download it:</strong> “Download my data” on your profile gives you everything we hold about your
            account as a file
          </li>
          <li>
            <strong>Correct it:</strong> change your name and sign-off on your profile, and your gifts while they’re
            editable. To change your email address, write to us
          </li>
          <li>
            <strong>Delete it:</strong> delete your account from your profile; this deletes your gifts, drafts and their
            photos. To take down a single gift, email {mail}
          </li>
          <li>
            <strong>Withdraw consent:</strong> you can stop using TyniTales and delete your account at any time
          </li>
        </ul>
        <p>
          These rights apply under India’s Digital Personal Data Protection Act, 2023, and we extend them to everyone who
          uses TyniTales.
        </p>
        <p>
          <strong>Grievance officer:</strong> Tushar Bahadur, Founder, {mail}. We acknowledge every complaint within 48
          hours and aim to resolve it within one month. If you’re not satisfied, you can also complain to the Data
          Protection Board of India.
        </p>
      </PolicySection>

      <PolicySection title="Children">
        <p>
          You must be 18 or over to create an account and make gifts live. Gifts can be made <em>for</em> children, but
          don’t include a child’s photos or personal details without their parent or guardian’s okay.
        </p>
      </PolicySection>

      <PolicySection title="Cookies and storage">
        <p>
          We use only what the site needs to work: browser storage for your drafts and sign-in, a cookie that remembers a
          gift you’ve unlocked with its password, and small flags like whether you’ve seen the studio tour. We also
          use Google Analytics to count visits and see which pages people use, so we can make the site better. It sets
          its own cookies and tells us things like the pages you viewed, your rough location (city level) and your device
          type. We don’t send it your name, email, gift contents or gift links, we never track the gift pages your
          recipients open, and Google’s ad personalisation is turned off. With Google signals on, Google may also give
          us broad, anonymous estimates of our visitors’ age range, gender and interests, based on Google accounts
          whose owners allow it; we only ever see totals for groups of people, never anything about you. You can block it with Google’s opt-out
          add-on (tools.google.com/dlpage/gaoptout) or any tracker blocker, and the site works the same. Google, Razorpay
          and YouTube also set their own cookies when you use them (signing in with Google, paying, or playing a song).
        </p>
        <p className="mt-3">
          We also use the Meta Pixel and Meta’s Conversions API to see whether our ads on Facebook and Instagram lead to
          visits and purchases, and to show our ads to people likely to want them. When you visit our pages, view a
          template, start making a gift, go to pay, complete a purchase or send us a message, Meta receives that event
          along with your browser details and IP address. When we have them, we also send your email address, phone
          number and account id in scrambled (hashed) form so Meta can match the event to a Facebook or Instagram
          account. Meta’s cookies are set on our pages, but never on the gift pages your recipients open, and we never
          send Meta your gift’s contents, photos or names. You can limit this in your Facebook or Instagram ad settings,
          or block it with any tracker blocker, and the site works the same.
        </p>
      </PolicySection>

      <PolicySection title="If something goes wrong">
        <p>
          We protect your data with access controls, encryption in transit, and hashed passwords for gift locks. If a
          breach ever affects your personal data, we’ll tell you and the Data Protection Board of India as the law requires,
          and explain what happened and what to do.
        </p>
      </PolicySection>

      <PolicySection title="Changes and contact">
        <p>
          If we change this policy, we’ll update the date at the top, and tell you if the change is significant. Questions,
          requests or complaints: Tushar Bahadur (grievance officer), {mail}. We aim to reply within a few days.
        </p>
      </PolicySection>
    </TextPage>
  );
}
