export const metadata = {
  title: "Privacy Policy | Who's Down",
  description: "Privacy Policy for Who's Down campus social app",
};

export default function PrivacyPage() {
  return (
    <div className="max-w-2xl">
      <h1 className="text-3xl font-bold mb-2">Privacy Policy</h1>
      <p className="text-sm text-muted-foreground mb-8">
        Effective Date: March 2025 | Last Updated: March 2025
      </p>

      <div className="space-y-8">
        {/* Intro */}
        <section>
          <p className="text-foreground">
            Who's Down is a student-built campus social app. This Privacy Policy explains what information we collect, how we use it, who we share it with, and your rights.
          </p>
          <p className="text-foreground mt-4">
            We believe in transparency. We collect the minimum data needed to run the app, and we don't sell your data. This policy is real and honest about what happens to your information.
          </p>
        </section>

        {/* What We Collect */}
        <section>
          <h2 className="text-2xl font-bold mb-4">1. What We Collect</h2>

          <div className="space-y-4">
            <div>
              <h3 className="text-lg font-semibold mb-2">Account Information</h3>
              <p className="text-foreground mb-2">When you sign up:</p>
              <ul className="list-disc list-inside space-y-1 text-foreground ml-2">
                <li>Email address (university email, verified)</li>
                <li>Display name (what other users see)</li>
                <li>Username (unique identifier)</li>
                <li>Profile photo (optional)</li>
                <li>Bio or description (optional)</li>
              </ul>
            </div>

            <div>
              <h3 className="text-lg font-semibold mb-2">Content You Create</h3>
              <p className="text-foreground mb-2">We store:</p>
              <ul className="list-disc list-inside space-y-1 text-foreground ml-2">
                <li>Posts and updates you publish</li>
                <li>Events you create</li>
                <li>Comments and replies</li>
                <li>Images and media you upload</li>
                <li>Timestamps and metadata (when you posted, from where)</li>
              </ul>
            </div>

            <div>
              <h3 className="text-lg font-semibold mb-2">Usage Data</h3>
              <p className="text-foreground mb-2">We automatically collect:</p>
              <ul className="list-disc list-inside space-y-1 text-foreground ml-2">
                <li>Pages and features you access</li>
                <li>Time spent on the app</li>
                <li>Links you click</li>
                <li>Search queries</li>
                <li>Interaction data (likes, follows, comments on posts)</li>
              </ul>
              <p className="text-foreground mt-2 text-sm">This data is collected via app analytics and Supabase access logs.</p>
            </div>

            <div>
              <h3 className="text-lg font-semibold mb-2">Device & Browser Information</h3>
              <p className="text-foreground mb-2">Standard web logs include:</p>
              <ul className="list-disc list-inside space-y-1 text-foreground ml-2">
                <li>IP address</li>
                <li>Device type (phone, tablet, computer)</li>
                <li>Browser type and version</li>
                <li>Operating system</li>
                <li>Referrer (how you found us)</li>
              </ul>
            </div>
          </div>
        </section>

        {/* How We Use It */}
        <section>
          <h2 className="text-2xl font-bold mb-4">2. How We Use Your Data</h2>
          <p className="text-foreground mb-3">We use your information to:</p>
          <ul className="list-disc list-inside space-y-2 text-foreground ml-2">
            <li><span className="font-semibold">Operate the Service:</span> Run Who's Down, authenticate you, display your posts and activity</li>
            <li><span className="font-semibold">Notifications:</span> Send push notifications or emails about events, comments, or interactions (only if you opt in)</li>
            <li><span className="font-semibold">Content moderation:</span> Review reports, detect spam, enforce the Terms of Service</li>
            <li><span className="font-semibold">Prevent abuse:</span> Detect and stop hacking, fraud, harassment, and other ToS violations</li>
            <li><span className="font-semibold">Improve the app:</span> Understand how the app is used, identify bugs, plan new features</li>
            <li><span className="font-semibold">Legal compliance:</span> Respond to legal requests and comply with laws</li>
          </ul>
        </section>

        {/* Who We Share With */}
        <section>
          <h2 className="text-2xl font-bold mb-4">3. Who We Share Your Data With</h2>

          <div className="space-y-4">
            <div>
              <h3 className="text-lg font-semibold mb-2">Service Providers</h3>
              <p className="text-foreground mb-2">We use third-party services that may access your data:</p>

              <div className="space-y-3 ml-4">
                <div className="p-3 rounded bg-muted/30 border border-border">
                  <p className="font-semibold text-sm">Supabase</p>
                  <p className="text-sm text-foreground mt-1">
                    Database and authentication provider. Stores your account data, posts, and events. Read{" "}
                    <a href="https://supabase.com/privacy" target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">
                      Supabase's Privacy Policy
                    </a>
                  </p>
                </div>

                <div className="p-3 rounded bg-muted/30 border border-border">
                  <p className="font-semibold text-sm">Vercel</p>
                  <p className="text-sm text-foreground mt-1">
                    Web hosting and deployment. Sees access logs and usage data. Read{" "}
                    <a href="https://vercel.com/legal/privacy" target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">
                      Vercel's Privacy Policy
                    </a>
                  </p>
                </div>

                <div className="p-3 rounded bg-muted/30 border border-border">
                  <p className="font-semibold text-sm">Resend</p>
                  <p className="text-sm text-foreground mt-1">
                    Email delivery for transactional messages (password resets, verification codes, notifications). Only receives your email address. Read{" "}
                    <a href="https://resend.com/legal/privacy" target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">
                      Resend's Privacy Policy
                    </a>
                  </p>
                </div>

                <div className="p-3 rounded bg-muted/30 border border-border">
                  <p className="font-semibold text-sm">Google Perspective API</p>
                  <p className="text-sm text-foreground mt-1">
                    Content moderation tool that analyzes post text for toxicity, harassment, and abuse. Only receives text content, not personal information. Read{" "}
                    <a href="https://support.google.com/perspectiveapi/answer/9090891" target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">
                      Google's Data Handling Terms
                    </a>
                  </p>
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-lg font-semibold mb-2">Public Data</h3>
              <p className="text-foreground">
                Your username, display name, profile photo, posts, events, and comments are visible to all app users. Do not post information you want to keep private.
              </p>
            </div>

            <div>
              <h3 className="text-lg font-semibold mb-2">Legal Requests</h3>
              <p className="text-foreground">
                We may disclose your data if required by law (court order, subpoena, law enforcement request). We will attempt to notify you unless legally prohibited.
              </p>
            </div>

            <div>
              <h3 className="text-lg font-semibold mb-2">What We Don't Do</h3>
              <ul className="list-disc list-inside space-y-2 text-foreground ml-2">
                <li>We do NOT sell your data to advertisers or data brokers</li>
                <li>We do NOT share your data with marketers without your permission</li>
                <li>We do NOT use your data for targeted advertising (currently)</li>
                <li>If this changes in the future, we will notify you and allow you to opt out</li>
              </ul>
            </div>
          </div>
        </section>

        {/* Cookies */}
        <section>
          <h2 className="text-2xl font-bold mb-4">4. Cookies & Local Storage</h2>
          <p className="text-foreground mb-3">
            Who's Down uses minimal cookies and local storage. We use:
          </p>
          <ul className="list-disc list-inside space-y-2 text-foreground ml-2">
            <li><span className="font-semibold">Supabase Auth Cookie:</span> Keeps you logged in. Deleted when you log out.</li>
            <li><span className="font-semibold">Theme Preference:</span> Stores your light/dark mode choice in local storage.</li>
          </ul>
          <p className="text-foreground mt-4">
            We do not use tracking pixels, third-party analytics cookies, or advertisement cookies. Your privacy is the default.
          </p>
        </section>

        {/* Data Retention */}
        <section>
          <h2 className="text-2xl font-bold mb-4">5. Data Retention</h2>
          <p className="text-foreground mb-3">
            <span className="font-semibold">While your account is active:</span> We keep all your account data, posts, events, and activity logs.
          </p>
          <p className="text-foreground mb-3">
            <span className="font-semibold">After account deletion:</span> Your account data is deleted immediately, but we retain:
          </p>
          <ul className="list-disc list-inside space-y-2 text-foreground ml-2">
            <li>Log data and access records for 30 days (for security and abuse detection)</li>
            <li>Cached copies of public posts for up to 30 days</li>
            <li>Deleted posts may still appear in search indexes for up to 7 days</li>
            <li>We permanently delete your data after 30 days</li>
          </ul>
          <p className="text-foreground mt-4">
            <span className="font-semibold">Legal holds:</span> If we receive a legal request, we may retain data longer as required by law.
          </p>
        </section>

        {/* Your Rights */}
        <section>
          <h2 className="text-2xl font-bold mb-4">6. Your Rights</h2>
          <p className="text-foreground mb-3">
            You have the right to:
          </p>
          <ul className="list-disc list-inside space-y-2 text-foreground ml-2">
            <li><span className="font-semibold">Access:</span> Request a copy of your personal data</li>
            <li><span className="font-semibold">Correct:</span> Ask us to fix inaccurate data</li>
            <li><span className="font-semibold">Delete:</span> Request deletion of your account and data (see Section 7)</li>
            <li><span className="font-semibold">Opt out:</span> Disable notifications and marketing emails</li>
          </ul>
          <p className="text-foreground mt-4">
            To exercise these rights, email legal@whosdown.app with details. We'll respond within 30 days.
          </p>
        </section>

        {/* Account Deletion */}
        <section>
          <h2 className="text-2xl font-bold mb-4">7. Deleting Your Account</h2>
          <p className="text-foreground mb-3">
            You can delete your Who's Down account anytime through the app settings.
          </p>
          <p className="text-foreground mb-3">
            <span className="font-semibold">What happens when you delete:</span>
          </p>
          <ul className="list-disc list-inside space-y-2 text-foreground ml-2">
            <li>Your profile is immediately hidden</li>
            <li>Your username becomes unavailable for 30 days (then available for new users)</li>
            <li>Your posts remain on the platform but are attributed to "[deleted account]"</li>
            <li>Your account data, email, and profile information are permanently deleted</li>
            <li>We retain server logs for 30 days for security, then delete</li>
          </ul>
          <p className="text-foreground mt-4">
            Note: Content you've posted may have been shared or screenshot. We can't recover that.
          </p>
        </section>

        {/* FERPA */}
        <section>
          <h2 className="text-2xl font-bold mb-4">8. FERPA Notice</h2>
          <p className="text-foreground">
            Who's Down is not an official university system and does not access academic records or FERPA-protected information. We only collect information you voluntarily provide. FERPA does not apply to Who's Down. If you have questions about your university's handling of educational records, contact your university's Registrar.
          </p>
        </section>

        {/* Children */}
        <section>
          <h2 className="text-2xl font-bold mb-4">9. Children & COPPA</h2>
          <p className="text-foreground mb-3">
            Who's Down is designed for users 18 and older. We do not knowingly collect personal information from children under 13.
          </p>
          <p className="text-foreground mb-3">
            If we become aware that we have collected data from someone under 13, we will immediately delete it. If you believe we have done so, contact legal@whosdown.app.
          </p>
          <p className="text-foreground">
            We comply with the Children's Online Privacy Protection Act (COPPA) and take child safety seriously.
          </p>
        </section>

        {/* Security */}
        <section>
          <h2 className="text-2xl font-bold mb-4">10. Security</h2>
          <p className="text-foreground mb-3">
            We use reasonable security measures to protect your data:
          </p>
          <ul className="list-disc list-inside space-y-2 text-foreground ml-2">
            <li><span className="font-semibold">HTTPS:</span> All data in transit is encrypted</li>
            <li><span className="font-semibold">Supabase encryption:</span> Data at rest is encrypted by Supabase</li>
            <li><span className="font-semibold">Access controls:</span> Only necessary team members can access data</li>
            <li><span className="font-semibold">No passwords stored:</span> Passwords are hashed by Supabase Auth</li>
          </ul>
          <p className="text-foreground mt-4">
            However, no security is perfect. If you suspect a breach, contact legal@whosdown.app immediately.
          </p>
        </section>

        {/* Changes */}
        <section>
          <h2 className="text-2xl font-bold mb-4">11. Changes to This Privacy Policy</h2>
          <p className="text-foreground mb-3">
            We may update this Privacy Policy. Material changes will be announced in-app or via email.
          </p>
          <p className="text-foreground">
            Your continued use of Who's Down means you accept the updated policy. We recommend reviewing this page periodically.
          </p>
        </section>

        {/* Contact */}
        <section>
          <h2 className="text-2xl font-bold mb-4">12. Contact Us</h2>
          <p className="text-foreground mb-3">
            Questions about this Privacy Policy or your data? Contact:
          </p>
          <div className="p-4 rounded bg-muted/50 border border-border">
            <p className="font-semibold text-foreground">Who's Down Legal</p>
            <p className="text-foreground mt-2">
              Email:{" "}
              <a href="mailto:legal@whosdown.app" className="text-accent hover:underline">
                legal@whosdown.app
              </a>
            </p>
          </div>
          <p className="text-foreground mt-4">
            We'll respond to privacy requests within 30 days.
          </p>
        </section>
      </div>

      <div className="mt-12 pt-8 border-t border-border">
        <p className="text-xs text-muted-foreground">
          This Privacy Policy is a real legal document intended for Who's Down. It describes actual practices and is honest about data handling. However, it is not a substitute for professional legal advice. The operator should review this with a lawyer before significant changes or expansion to new features.
        </p>
      </div>
    </div>
  );
}
