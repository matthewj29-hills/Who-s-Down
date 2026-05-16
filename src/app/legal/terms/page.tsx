export const metadata = {
  title: "Terms of Service | Who's Down",
  description: "Terms of Service for Who's Down campus social app",
};

export default function TermsPage() {
  return (
    <div className="max-w-2xl">
      <h1 className="text-3xl font-bold mb-2">Terms of Service</h1>
      <p className="text-sm text-muted-foreground mb-8">
        Effective Date: March 2025 | Last Updated: March 2025
      </p>

      <div className="space-y-8">
        {/* Intro */}
        <section>
          <p className="text-foreground">
            Welcome to Who's Down, a campus social app for college students. These Terms of Service ("Terms") govern your use of the Who's Down app, website, and related services (the "Service"). By accessing or using Who's Down, you agree to be bound by these Terms.
          </p>
          <p className="text-foreground mt-4">
            Who's Down is currently operated by a student founder. We are not officially affiliated with any university or college, unless explicitly stated. We'll be transparent about what we collect, how we operate, and what rules we enforce.
          </p>
        </section>

        {/* Eligibility */}
        <section>
          <h2 className="text-2xl font-bold mb-4">1. Eligibility</h2>
          <p className="text-foreground mb-3">
            You may only use Who's Down if:
          </p>
          <ul className="list-disc list-inside space-y-2 text-foreground ml-2">
            <li>You are at least 18 years old or the age of majority in your jurisdiction</li>
            <li>You have a valid university email address (currently @wfu.edu; expanding to other campuses)</li>
            <li>You are not prohibited from receiving services under the laws of the United States or the laws of your jurisdiction</li>
            <li>You have not been banned from Who's Down for violating these Terms</li>
          </ul>
        </section>

        {/* Account Rules */}
        <section>
          <h2 className="text-2xl font-bold mb-4">2. Your Account</h2>
          <p className="text-foreground mb-3">
            When you create an account:
          </p>
          <ul className="list-disc list-inside space-y-2 text-foreground ml-2">
            <li><span className="font-semibold">One account per person:</span> You may only have one account. Using multiple accounts to evade moderation or deceive other users is prohibited.</li>
            <li><span className="font-semibold">No impersonation:</span> You must not pretend to be someone else, including university staff, other students, or public figures.</li>
            <li><span className="font-semibold">Keep credentials private:</span> You are responsible for maintaining the confidentiality of your password and account. You are responsible for all activity under your account.</li>
            <li><span className="font-semibold">Accurate information:</span> You must provide truthful, accurate information when creating your account.</li>
          </ul>
          <p className="text-foreground mt-4">
            If you discover unauthorized access to your account, notify us immediately at legal@whosdown.app.
          </p>
        </section>

        {/* Acceptable Use */}
        <section>
          <h2 className="text-2xl font-bold mb-4">3. Acceptable Use Policy</h2>
          <p className="text-foreground mb-3">
            You agree not to use Who's Down to:
          </p>
          <ul className="list-disc list-inside space-y-2 text-foreground ml-2">
            <li><span className="font-semibold">Harass, threaten, or abuse:</span> Harass, bully, threaten, intimidate, or harm any person</li>
            <li><span className="font-semibold">Hate speech:</span> Post content that attacks people based on race, ethnicity, national origin, religion, caste, sexual orientation, sex, gender, gender identity, or serious disease/disability</li>
            <li><span className="font-semibold">Illegal content:</span> Share content that violates any law, including child sexual abuse material, non-consensual intimate images, or instructions for illegal activities</li>
            <li><span className="font-semibold">Spam:</span> Post repetitive, unsolicited content, affiliate links, or engage in commercial solicitation without permission</li>
            <li><span className="font-semibold">Self-harm content:</span> Post content promoting, encouraging, or providing instructions for suicide or self-harm</li>
            <li><span className="font-semibold">Doxxing:</span> Share others' private information (phone numbers, home addresses, social security numbers, etc.) without consent</li>
            <li><span className="font-semibold">NSFW/Adult content:</span> Post sexually explicit images, nudity, or pornography (exceptions: educational, artistic, or medical context as determined by moderation team)</li>
            <li><span className="font-semibold">Misinformation:</span> Deliberately spread false information designed to deceive (especially about events, safety, or health)</li>
            <li><span className="font-semibold">Hacking or abuse:</span> Attempt to hack the Service, reverse-engineer it, or gain unauthorized access</li>
            <li><span className="font-semibold">Impersonation:</span> Impersonate others to deceive or defraud</li>
          </ul>
        </section>

        {/* User Content */}
        <section>
          <h2 className="text-2xl font-bold mb-4">4. Your Content</h2>
          <p className="text-foreground mb-3">
            <span className="font-semibold">You own your content.</span> You retain all ownership rights to any posts, comments, images, events, or other content you create on Who's Down ("User Content").
          </p>
          <p className="text-foreground mb-3">
            <span className="font-semibold">License to us:</span> By posting User Content, you grant Who's Down a worldwide, non-exclusive, royalty-free license to display, distribute, and reproduce your content on the Service. This license lets us show your posts to other users, store backups, and operate the Service.
          </p>
          <p className="text-foreground mb-3">
            <span className="font-semibold">We can remove content:</span> We may remove, hide, or disable any User Content that violates these Terms or applicable law, at any time and without notice.
          </p>
          <p className="text-foreground">
            <span className="font-semibold">You are responsible:</span> You are responsible for any consequences that result from User Content you post, including legal liability. Do not post content you don't have the right to share.
          </p>
        </section>

        {/* Moderation */}
        <section>
          <h2 className="text-2xl font-bold mb-4">5. Content Moderation</h2>
          <p className="text-foreground mb-3">
            Who's Down moderates user-generated content to maintain a safe community. We use a mix of automated tools and human review.
          </p>
          <p className="text-foreground mb-3">
            <span className="font-semibold">Enforcement:</span> If we determine content violates these Terms, we may:
          </p>
          <ul className="list-disc list-inside space-y-2 text-foreground ml-2">
            <li>Hide or remove the content</li>
            <li>Temporarily suspend your account (24 hours to 7 days)</li>
            <li>Permanently ban your account for severe violations (harassment, CSAM, threats, hate speech)</li>
          </ul>
          <p className="text-foreground mt-4">
            <span className="font-semibold">Notice and appeals:</span> We will not always notify you before enforcement. However, if your account is suspended or banned, you can appeal by emailing legal@whosdown.app with details about your situation. We'll review your appeal and respond within 7 days.
          </p>
        </section>

        {/* IP & DMCA */}
        <section>
          <h2 className="text-2xl font-bold mb-4">6. Intellectual Property & DMCA</h2>
          <p className="text-foreground mb-3">
            Who's Down respects intellectual property rights. If you believe your copyrighted work has been infringed, you may send a notice to legal@whosdown.app with:
          </p>
          <ul className="list-disc list-inside space-y-2 text-foreground ml-2">
            <li>Your name and contact information</li>
            <li>Description of the copyrighted work</li>
            <li>URL or description of where the infringing content appears</li>
            <li>A statement that you believe in good faith the use is not authorized</li>
            <li>Your signature (physical or digital) and the date</li>
          </ul>
          <p className="text-foreground mt-4">
            We will investigate valid claims and remove infringing content or suspend accounts as appropriate. Repeat infringers will be banned.
          </p>
        </section>

        {/* Privacy */}
        <section>
          <h2 className="text-2xl font-bold mb-4">7. Privacy</h2>
          <p className="text-foreground">
            Your use of Who's Down is governed by our Privacy Policy. Please review the{" "}
            <a href="/legal/privacy" className="text-accent hover:underline">
              Privacy Policy
            </a>{" "}
            to understand our practices regarding data collection and use.
          </p>
        </section>

        {/* Disclaimers */}
        <section>
          <h2 className="text-2xl font-bold mb-4">8. Disclaimers</h2>
          <p className="text-foreground mb-3">
            <span className="font-semibold">Not affiliated with universities:</span> Who's Down is not officially affiliated with, endorsed by, or operated by any university or college. We are a student-built project. Any partnership or integration with a university will be clearly disclosed.
          </p>
          <p className="text-foreground mb-3">
            <span className="font-semibold">Student-operated:</span> Who's Down is created and operated by a student. We are not a company and do not have the legal/compliance infrastructure of a major platform. We will do our best to operate fairly and safely, but acknowledge we have limitations.
          </p>
          <p className="text-foreground">
            <span className="font-semibold">Use at your own risk:</span> Who's Down is provided "as is" without warranties of any kind. We do not guarantee uptime, data security, or accuracy of content moderation. Use the Service at your own risk.
          </p>
        </section>

        {/* Liability */}
        <section>
          <h2 className="text-2xl font-bold mb-4">9. Limitation of Liability</h2>
          <p className="text-foreground mb-3">
            To the maximum extent permitted by law:
          </p>
          <ul className="list-disc list-inside space-y-2 text-foreground ml-2">
            <li>We are not liable for any indirect, incidental, special, or consequential damages (lost profits, lost data, reputational harm, etc.)</li>
            <li>Our total liability to you for any claim is limited to the amount you paid us (which is $0)</li>
            <li>Some jurisdictions do not allow limitation of liability; these provisions apply to the extent permitted by law</li>
          </ul>
        </section>

        {/* Termination */}
        <section>
          <h2 className="text-2xl font-bold mb-4">10. Termination</h2>
          <p className="text-foreground mb-3">
            <span className="font-semibold">We can terminate:</span> We may suspend or permanently terminate your account for violating these Terms, at any time and without notice. Severe violations (threats, CSAM, doxxing, hate speech) will result in immediate termination.
          </p>
          <p className="text-foreground mb-3">
            <span className="font-semibold">You can delete your account:</span> You may delete your account anytime through the app settings. When you delete your account:
          </p>
          <ul className="list-disc list-inside space-y-2 text-foreground ml-2">
            <li>Your profile and account data are deleted</li>
            <li>Your posts and comments are hidden from the feed</li>
            <li>We retain certain data for legal compliance (see Privacy Policy)</li>
          </ul>
        </section>

        {/* Changes */}
        <section>
          <h2 className="text-2xl font-bold mb-4">11. Changes to These Terms</h2>
          <p className="text-foreground mb-3">
            We may modify these Terms at any time. We will notify you of material changes through the app or by email. Your continued use of Who's Down after changes means you accept the new Terms.
          </p>
        </section>

        {/* Governing Law */}
        <section>
          <h2 className="text-2xl font-bold mb-4">12. Governing Law</h2>
          <p className="text-foreground">
            These Terms are governed by and construed in accordance with the laws of the State of North Carolina, USA, without regard to its conflict of law principles. You agree to submit to the exclusive jurisdiction of the courts located in North Carolina.
          </p>
        </section>

        {/* Contact */}
        <section>
          <h2 className="text-2xl font-bold mb-4">13. Contact</h2>
          <p className="text-foreground">
            Questions about these Terms? Contact us at:{" "}
            <a href="mailto:legal@whosdown.app" className="text-accent hover:underline font-semibold">
              legal@whosdown.app
            </a>
          </p>
        </section>
      </div>

      <div className="mt-12 pt-8 border-t border-border">
        <p className="text-xs text-muted-foreground">
          These Terms are a real legal document intended for use by Who's Down. They are based on best practices for campus social apps and student-built projects. However, they are not a substitute for professional legal advice. The operator of Who's Down recommends reviewing these with a lawyer before major changes or expansion.
        </p>
      </div>
    </div>
  );
}
