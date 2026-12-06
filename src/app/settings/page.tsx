import { AccountSettings } from '@/components/account/account-settings';
import { ReferralSettings } from '@/components/account/referral-settings';
import { SettingsHeading, SettingsPreferences } from '@/components/account/settings-preferences';
import { OnboardingBanner } from '@/components/onboarding/onboarding-banner';
import { PageTransition } from '@/components/layout/page-transition';
import { titleMetadata } from '@/lib/page-titles';
import { referralSigningKey } from '@/lib/referral-link';

export async function generateMetadata() {
  return { ...(await titleMetadata('settings')), robots: { index: false, follow: false } };
}

export default function SettingsPage() {
  return (
    <PageTransition>
      <>
        <SettingsHeading />
        <AccountSettings />
        <ReferralSettings enabled={Boolean(referralSigningKey())} />
        <OnboardingBanner />
        <SettingsPreferences />
      </>
    </PageTransition>
  );
}
