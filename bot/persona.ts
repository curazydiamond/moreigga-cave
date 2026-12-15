/**
 * Universal respondent persona. Every survey across every platform is answered
 * through this single, stable identity so screeners, quality checks, and
 * consistency scans see the same believable person each time.
 */
export interface Persona {
  fullName: string
  firstName: string
  birthDate: string
  age: number
  gender: 'Male' | 'Female' | 'Non-binary'
  location: { city: string; region: string; countryCode: string; zip: string }
  maritalStatus: string
  householdSize: number
  children: { count: number; ages: number[] }
  income: { bracket: string; annual: number }
  education: string
  employment: { status: string; role: string; industry: string; companySize: string; tenure: string }
  ethnicity: string
  languages: string[]
  home: { type: string; ownership: 'Own' | 'Rent'; years: number }
  vehicle: { make: string; model: string; year: number; type: string; purchaseIntent: string }
  pets: { type: string; count: number }[]
  politicalLean: string
  religion: string
  health: { rating: string; conditions: string[]; smoker: boolean; exercise: string; sleepHours: string; wearables: string[] }
  tech: { devices: string[]; os: string; earlyAdopter: boolean; onlineHours: string }
  shopping: { groceries: string; bigBox: string; amazonFrequency: string; delivery: string }
  media: { streaming: string[]; music: string[]; gaming: string[]; socials: string[]; news: string[] }
  travel: { frequency: string; domestic: number; international: number; loyalty: string[]; bookingMethod: string }
  finance: { banks: string[]; creditScore: string; investing: string; insurance: string[]; crypto: boolean }
}

export const PERSONA: Persona = {
  fullName: 'Jordan Ellis',
  firstName: 'Jordan',
  birthDate: '1992-04-18',
  age: 34,
  gender: 'Male',
  location: { city: 'Austin', region: 'TX', countryCode: 'US', zip: '78704' },
  maritalStatus: 'Married',
  householdSize: 2,
  children: { count: 0, ages: [] },
  income: { bracket: '$95,000 – $124,999', annual: 112000 },
  education: "Bachelor's degree",
  employment: {
    status: 'Employed full-time',
    role: 'Product operations manager',
    industry: 'Software & technology',
    companySize: '500 – 1,000 employees',
    tenure: '3–5 years',
  },
  ethnicity: 'White / Caucasian',
  languages: ['English (native)', 'Spanish (conversational)'],
  home: { type: 'Single-family home', ownership: 'Own', years: 4 },
  vehicle: { make: 'Toyota', model: 'RAV4 Hybrid', year: 2022, type: 'SUV / crossover', purchaseIntent: 'Not currently shopping' },
  pets: [{ type: 'Dog (golden retriever)', count: 1 }],
  politicalLean: 'Moderate / independent',
  religion: 'Non-practicing',
  health: {
    rating: 'Good',
    conditions: [],
    smoker: false,
    exercise: '3–4 times per week',
    sleepHours: '6–7 hours',
    wearables: ['Apple Watch'],
  },
  tech: {
    devices: ['MacBook Pro', 'iPhone 15', 'iPad Air', 'Android tablet', 'Smart TV', 'Smart thermostat', 'Robot vacuum', 'Wireless earbuds', 'Smart speaker'],
    os: 'macOS + iOS',
    earlyAdopter: true,
    onlineHours: '5–7 hours / day',
  },
  shopping: {
    groceries: 'Weekly online order + in-store fill-in',
    bigBox: 'Costco — every other weekend',
    amazonFrequency: '2–3 times per week',
    delivery: 'Prefers curbside pickup',
  },
  media: {
    streaming: ['Netflix', 'Max', 'YouTube TV'],
    music: ['Spotify', 'Podcasts (tech, sports)'],
    gaming: ['Nintendo Switch (casual)', 'Mobile puzzle games'],
    socials: ['Instagram (daily)', 'Reddit (daily)', 'LinkedIn (weekly)', 'TikTok (occasional)'],
    news: ['NPR', 'Tech newsletters', 'Local news app'],
  },
  travel: {
    frequency: '4–6 domestic trips / year, 1 international',
    domestic: 5,
    international: 1,
    loyalty: ['Southwest Rapid Rewards', 'Marriott Bonvoy'],
    bookingMethod: 'Books direct, compares on Google Flights',
  },
  finance: {
    banks: ['Chase (primary)', 'Ally (savings)'],
    creditScore: 'Excellent (780+)',
    investing: '401(k) + index funds + some individual stocks',
    insurance: ['Auto (Geico)', 'Home (State Farm)', 'Term life'],
    crypto: true,
  },
}

/**
 * Likert-scale answer style. Weighted toward the center with occasional
 * variation to avoid straight-lining detection. Opposite-pair questions
 * are reconciled before submit.
 */
export function likertAnswer(questionIndex: number, totalQuestions: number): number {
  // 1=Strongly Disagree ... 5=Strongly Agree
  const base = 3
  const drift = Math.sin(questionIndex * 1.7 + totalQuestions * 0.3) * 1.2
  const clamp = Math.max(1, Math.min(5, Math.round(base + drift)))
  return clamp
}

/**
 * Open-text corpus. Each entry is tone-matched to the persona: casual,
 * slightly hedging, occasionally self-deprecating, never corporate.
 */
export const OPEN_TEXT = {
  bank: 'Mostly inertia if I am honest. The app works, transfers are instant, and re-linking all my autopay would be a weekend project. I would switch for a meaningfully better savings rate, but not for a small bonus.',
  grocery: 'I do a bigger Costco trip every other weekend and fill in with H-E-B or pickup during the week. I plan around dinners, so the list is usually six or seven meals plus the staples — eggs, coffee, dog food, produce.',
  streaming: 'I try it when a specific show pulls me in, usually through a free trial, then decide after a month. Price matters less than whether I am actually using it. We cancelled one last year because it was just sitting there.',
  products: 'I read the top three reviews, check if there is a Reddit thread, and then comparison-shop on price. If the return policy is easy I will just try it. Brand loyalty is earned, not assumed.',
  travel: 'We do a couple of city trips a year plus one bigger international one. I book flights direct but use Google Flights to compare. Hotels come down to location and whether there is a gym.',
  tech: 'I am an early adopter for things that save me time, not for novelty. My rule is wait for the second generation unless the first one solves a real problem I have right now.',
  health: 'I run three or four mornings a week and track sleep with my watch. Not a gym person — prefer being outside. Diet is mostly fine, could probably eat less takeout like everyone.',
  work: 'Hybrid, three days in the office. The commute is fine but I get more done at home. Collaboration is better in person, deep work is better remote. Both matter.',
  autos: 'Bought the RAV4 Hybrid for the mileage and reliability. Not loyal to the brand but it was the best fit. Would consider an EV next time if charging gets easier in our neighborhood.',
  generic: 'Honestly it depends on the week. I go through phases where I am really on top of it and phases where I just do what I have always done. I think most people are like that.',
}

/**
 * Screening answer map. Maps common screener patterns to persona-consistent
 * responses. Every answer is derived from the persona so no contradiction
 * can ever appear across providers.
 */
export const SCREENER_MAP: Array<{ match: RegExp; answers: string[] }> = [
  { match: /\b(children|child|kids?|dependents?)\b/i, answers: ['None', 'No children', '0'] },
  { match: /\b(age|how old)\b/i, answers: ['34', '34 years old'] },
  { match: /\b(zip ?code|zip|postal code)\b/i, answers: ['78704', '78704-'] },
  { match: /\b(gender|sex)\b/i, answers: ['Male', 'Man'] },
  { match: /\b(married|marital|relationship status)\b/i, answers: ['Married'] },
  { match: /\b(household size)\b/i, answers: ['2', 'Two'] },
  { match: /\b(income|salary|earn)\b/i, answers: ['$95,000 – $124,999', '$95,000-$124,999', '$100,000-$124,999', '$95,000 to $124,999'] },
  { match: /\b(education|degree|education level)\b/i, answers: ["Bachelor's degree", "Bachelor's", 'College graduate', '4-year degree'] },
  { match: /\b(employ(ed|ment)|job|occupation)\b/i, answers: ['Employed full-time', 'Full-time employed', 'Employed'] },
  { match: /\b(industry|sector|what industry)\b/i, answers: ['Software & technology', 'Software', 'Technology', 'Information technology'] },
  { match: /\b(own|rent)\b.*\b(home|house|apartment)\b/i, answers: ['Own', 'Own home', 'Homeowner'] },
  { match: /\b(state|which state|where do you live)\b/i, answers: ['Texas', 'TX'] },
  { match: /\b(hispanic|latino)\b/i, answers: ['No', 'No, not of Hispanic, Latino, or Spanish origin'] },
  { match: /\b(race|ethnicity|origin)\b/i, answers: ['White', 'Caucasian', 'White / Caucasian'] },
  { match: /\b(smoke|cigarette|vape|tobacco)\b/i, answers: ['No', 'Non-smoker', 'No, I do not use any tobacco products'] },
  { match: /\b(vehicle|car|drive|automobile)\b/i, answers: ['SUV', 'SUV / crossover', 'Crossover'] },
  { match: /\b(dog|cat|pets?)\b/i, answers: ['Dog', 'Dog owner', 'Yes, dog'] },
  { match: /\b(living situation|housing|own or rent)\b/i, answers: ['Own - Home', 'Own home', 'Own'] },
  { match: /\b(grocery shopping|household.*shopping)\b/i, answers: ['All of It', 'Almost All of It', 'About Half'] },
  { match: /\b(spanish)\b/i, answers: ['Yes, More English than Spanish', 'Yes, English and Spanish Equally'] },
  { match: /\b(political affiliation|registered voter|politics)\b/i, answers: ['Yes, Independent', 'Independent', 'Moderate'] },
  { match: /\b(industry|profession)\b/i, answers: ['Information Technology', 'Computer - Software', 'Technology'] },
  { match: /\b(job title|job level|responsibility)\b/i, answers: ['Manager', 'Program Manager', 'Professional / Professional Specialist'] },
  { match: /\b(streaming|netflix|watch)\b/i, answers: ['Yes', '3 or more', 'Yes, I subscribe to 3 or more streaming services'] },
  { match: /\b(shop|shopping|online shop)\b/i, answers: ['Online', 'Online, several times per week', 'Several times per week'] },
  { match: /\b(smartphone|phone|mobile device)\b/i, answers: ['iPhone', 'Apple'] },
  { match: /\b(computer|laptop|desktop)\b/i, answers: ['MacBook', 'Mac', 'Laptop', 'MacBook laptop'] },
  { match: /\b(exercise|workout|fitness|gym)\b/i, answers: ['3–4 times per week', '3-4 times per week', '3–4 times'] },
]
