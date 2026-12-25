import { SITE_URL } from '@/lib/env';
import type { OrgLandingPage } from './types';

const D = `${SITE_URL}/doctorslanding/`;
const LOREM = 'Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.';

const SAMPLE: Omit<OrgLandingPage, 'stats' | 'theme'> & { bio: string } = {
  bio: `${LOREM} Quis ipsum suspendisse ultrices gravida. Risus commodo viverra maecenas accumsan lacus vel facilisis.`,
  hero: {
    title: 'Caring health is important than all',
    text: `${LOREM} Quis ipsum suspendisse ultrices gravida.`,
    photoUrl: `${D}hero1.jpg`,
    background: { photoUrl: `${D}buildbydoctors.jpg` },
  },
  about: { photoUrl: `${D}DrAMusaSRCardiology.jpg`, points: ['Browse our website', 'Choose a service', 'Send a message'] },
  services: {
    text: 'We provide a full range of medical services, from consultation to diagnosis and treatment.',
    photoUrl: `${SITE_URL}/herofinal.jpeg`,
    items: [
      { name: 'Family medicine', text: 'Comprehensive medical care for adults and children: prevention, diagnostics, treatment.' },
      { name: 'Pediatrics', text: 'Caring for children\'s health from the first days of life: examinations, vaccinations, consultations.' },
      { name: "Women's health", text: 'Gynecological care, including planning, pregnancy care and preventive examinations.' },
      { name: 'Cardiology', text: 'Diagnosis and treatment of cardiovascular diseases with modern equipment.' },
      { name: 'Ultrasound & lab', text: 'Fast and accurate tests and ultrasound examinations in one visit.' },
    ],
  },
  experts: {
    text: 'Our team of experienced and compassionate doctors is here to provide you with the best possible care, every step of the way.',
    items: [
      { name: 'Dr. James Wilson', role: 'General physician', years: 10, about: LOREM, photoUrl: `${D}DrAMusaSRCardiology2.jpg` },
      { name: 'Dr. Emily Carter', role: 'Cardiologist', years: 8, about: LOREM, photoUrl: `${D}doc2.jpg` },
      { name: 'Dr. Michael Brown', role: 'Orthopedic surgeon', years: 12, about: LOREM, photoUrl: `${D}hero1.jpg` },
      { name: 'Dr. Sarah Davis', role: 'Pediatrician', years: 7, about: LOREM, photoUrl: `${D}doc3.jpg` },
      { name: 'Dr. Grace Cole', role: 'Gynecologist', years: 9, about: LOREM, photoUrl: `${D}hero3.jpg` },
    ],
  },
};

// fills empty sections with dummy content while developing, except the stats, which are optional; patients on the live site never see it
export function withSample(page: OrgLandingPage, bio: string) {
  if (!__DEV__) return { page, bio };
  const { hero, stats, about, services, experts } = page;
  return {
    bio: bio || SAMPLE.bio,
    page: {
      theme: page.theme,
      hero: { title: hero.title || SAMPLE.hero.title, text: hero.text || SAMPLE.hero.text, bookLabel: hero.bookLabel, moreLabel: hero.moreLabel, photoUrl: hero.photoUrl || SAMPLE.hero.photoUrl, background: hero.background.photoUrl ? hero.background : SAMPLE.hero.background },
      stats,
      about: { title: about.title, photoUrl: about.photoUrl || SAMPLE.about.photoUrl, points: about.points.length ? about.points : SAMPLE.about.points },
      services: services.items.length ? services : SAMPLE.services,
      experts: experts.items.length ? experts : SAMPLE.experts,
    },
  };
}
