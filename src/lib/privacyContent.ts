export const PRIVACY_CONTACT_EMAIL = 's6304199731@gmail.com';
export const PRIVACY_LAST_UPDATED = 'December 16, 2026';

export interface PrivacySection {
  title: string;
  body: string;
}

export const PRIVACY_SECTIONS: PrivacySection[] = [
  {
    title: '1. Information we collect',
    body: 'When you create a REELCONNECT account, we store your email address, display name, role (video editor or client), optional contact number, profile details (such as editing software, experience, video requirements, and optional profile photo URL), portfolio sample links, saved profiles, and 1-on-1 direct messages you send inside the app. We also record basic sign-in dates to help keep the marketplace active and prevent abuse.',
  },
  {
    title: '2. How your information is used',
    body: 'Your public profile (name, role, skills or project needs, and portfolio links) is displayed to other verified REELCONNECT members so editors and clients can discover each other and collaborate. Your email address and phone number are stored in a separate private record visible only to you and authorized administrators—they are never shown to other members unless you choose to share them in a message.',
  },
  {
    title: '3. Third-party services',
    body: 'REELCONNECT uses Google Firebase Authentication and Cloud Firestore to verify accounts and store marketplace data securely. If an editor adds external links (such as YouTube videos or portfolio images), opening or playing those links connects directly to the hosting site under its own privacy policy. We do not sell your personal information to third parties or display third-party ad trackers.',
  },
  {
    title: '4. Security & moderation',
    body: 'All accounts require email verification before accessing the directory or messaging. Passwords are handled and encrypted directly by Firebase Authentication and are never stored in plain text or readable by REELCONNECT administrators. Administrators may deactivate or remove accounts that violate marketplace guidelines.',
  },
  {
    title: '5. Deleting your account & data',
    body: 'You can permanently delete your account at any time directly inside the app by opening your profile, scrolling to Account & privacy, and tapping Delete account. After confirming your identity, your public profile, portfolio samples, saved favorites, private contact record, and sign-in account are permanently removed. Messages already delivered inside a 1-on-1 conversation may remain visible to the other participant unless removed by contacting support.',
  },
  {
    title: '6. Contact us',
    body: `If you have questions about this Privacy Policy, want to report an issue, or need help removing shared conversation data, email us at ${PRIVACY_CONTACT_EMAIL}.`,
  },
];
