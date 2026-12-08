// Builds the Supabase sign-in email templates in supabase/templates/ from one layout.
//   node scripts/build-email-templates.mjs
// Local Supabase reads them through supabase/config.jsonc. For the live project, paste each
// file into Dashboard → Authentication → Emails → Templates (see docs/SUPABASE_SETUP.md).
//
// Email HTML is its own dialect: tables for layout, inline styles, no web fonts, no CSS
// variables. Gmail, Outlook and Apple Mail all render this the same way.
// {{ .ConfirmationURL }}, {{ .Token }}, {{ .Email }} are filled in by Supabase.
import { writeFileSync, mkdirSync } from "node:fs";

const C = { paper: "#F7F2EA", card: "#FFFFFF", ink: "#1E1419", ink2: "#5C4A53", plum: "#8A2F6B", line: "#E6DCD0", tint: "#F4ECF1" };
const SITE = "https://nbbcil.org";
const serif = "Georgia, 'Times New Roman', serif";
const sans = "-apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

function layout({ preheader, heading, intro, button, codeIntro, after }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<title>${heading}</title>
</head>
<body style="margin:0;padding:0;background:${C.paper};">
<!-- Inbox preview text -->
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${preheader}&#8199;&#65279;&#847;&#8199;&#65279;&#847;&#8199;&#65279;&#847;&#8199;&#65279;&#847;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${C.paper};">
  <tr><td align="center" style="padding:32px 16px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:520px;">

      <tr><td align="center" style="padding-bottom:20px;">
        <a href="${SITE}" style="text-decoration:none;"><img src="${SITE}/assets/church/brand/nbbc-logo-email.png" width="64" height="64" alt="New Birth Baptist Church" style="display:block;border:0;font-family:${serif};font-size:16px;color:${C.plum};"></a>
      </td></tr>

      <tr><td style="background:${C.card};border:1px solid ${C.line};border-radius:8px;padding:36px 32px;">
        <h1 style="margin:0 0 12px;font-family:${serif};font-size:26px;line-height:1.25;font-weight:normal;color:${C.ink};">${heading}</h1>
        <p style="margin:0 0 28px;font-family:${sans};font-size:16px;line-height:1.6;color:${C.ink2};">${intro}</p>

        <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
          <td style="border-radius:999px;background:${C.plum};">
            <a href="{{ .ConfirmationURL }}" style="display:inline-block;padding:14px 28px;font-family:${sans};font-size:16px;font-weight:600;color:#FFFFFF;text-decoration:none;border-radius:999px;">${button}</a>
          </td>
        </tr></table>

        <p style="margin:32px 0 10px;font-family:${sans};font-size:15px;line-height:1.6;color:${C.ink2};">${codeIntro}</p>
        <p style="margin:0 0 28px;padding:14px 0;background:${C.tint};border-radius:6px;text-align:center;font-family:'SFMono-Regular',Consolas,Menlo,monospace;font-size:28px;letter-spacing:8px;font-weight:600;color:${C.ink};">{{ .Token }}</p>

        <p style="margin:0;font-family:${sans};font-size:14px;line-height:1.6;color:${C.ink2};">${after}</p>
      </td></tr>

      <tr><td style="padding:20px 8px 0;font-family:${sans};font-size:12px;line-height:1.6;color:${C.ink2};text-align:center;">
        If the button doesn&rsquo;t work, copy this link into your browser:<br>
        <a href="{{ .ConfirmationURL }}" style="color:${C.plum};word-break:break-all;">{{ .ConfirmationURL }}</a>
      </td></tr>

      <tr><td style="padding:24px 8px 0;font-family:${sans};font-size:12px;line-height:1.6;color:${C.ink2};text-align:center;">
        <strong style="color:${C.ink};">New Birth Baptist Church</strong> &middot; Raising Fruitful Disciples<br>
        5, Olateru Street, off Haruna Bus-stop, Ikorodu, Lagos<br>
        <a href="${SITE}" style="color:${C.plum};">nbbcil.org</a>
      </td></tr>

    </table>
  </td></tr>
</table>
</body>
</html>
`;
}

const ignore = "If you didn&rsquo;t ask for this, you can ignore this email. Nobody can sign in without it.";

const templates = {
  // Existing members (and everyone, when the project doesn't require email confirmation)
  magic_link: {
    subject: "Your sign-in link for New Birth",
    html: layout({
      preheader: "Tap to sign in, or use the code inside. It expires in an hour.",
      heading: "Sign in to New Birth",
      intro: "Tap the button to sign in on this device. Your highlights, notes and reading plans will be there waiting.",
      button: "Sign in",
      codeIntro: "Opened this on a different phone or app? Type this code on the sign-in page instead:",
      after: `The link and code work once and expire in an hour. ${ignore}`,
    }),
  },
  // First sign-in, when the project requires the address to be confirmed
  confirmation: {
    subject: "Welcome to New Birth: confirm your email",
    html: layout({
      preheader: "One tap to finish creating your account.",
      heading: "Welcome to New Birth",
      intro: "Confirm your email to finish creating your account. After that, your highlights, notes and reading plans stay with you on any device.",
      button: "Confirm and sign in",
      codeIntro: "Opened this on a different phone or app? Type this code on the sign-in page instead:",
      after: `The link and code work once and expire in an hour. If you didn&rsquo;t try to create an account, you can ignore this email and nothing more will happen.`,
    }),
  },
};

mkdirSync("supabase/templates", { recursive: true });
for (const [name, t] of Object.entries(templates)) {
  writeFileSync(`supabase/templates/${name}.html`, t.html);
  console.log(`supabase/templates/${name}.html  (subject: ${t.subject})`);
}
