import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import campaigns from '@/components/landing/campaigns';
import HRMeetupForm from '@/components/landing/hr/HRMeetupForm';
import '@/components/landing/hr/HRMeetup.css';
import ClaudeThankYou from '@/components/landing/claude/ClaudeThankYou';
import ClaudeMeeting3ThankYou from '@/components/landing/claude/ClaudeMeeting3ThankYou';
import OfficeThankYou from '@/components/landing/office/OfficeThankYou';

export default function ThankYou() {
  const { pathname } = useLocation();
  const campaign = Object.keys(campaigns).find(k => campaigns[k].thankYou === pathname) || sessionStorage.getItem('workies_lead_campaign');
  useEffect(() => { document.title = 'תודה | Workies'; }, []);
  if (campaign === 'office') return <OfficeThankYou />;
  if (campaign === 'claude_marketing') return <ClaudeThankYou />;
  if (campaign === 'claude_marketing_3') return <ClaudeMeeting3ThankYou />;
  return <main dir="rtl" lang="he" className="min-h-screen bg-background text-foreground font-body flex items-center justify-center p-6">
    <section className="w-full max-w-lg rounded-2xl border bg-card p-8 text-center space-y-4">
      <p className="text-primary font-bold text-xl">Workies</p>
      <h1 className="text-3xl font-bold">תודה על הפנייה!</h1>
      <p className="text-muted-foreground">הפרטים התקבלו ונשמרו.</p>
      {campaign === 'hr_meetup' && <div className="hr-page text-right"><HRMeetupForm /></div>}
    </section>
  </main>;
}