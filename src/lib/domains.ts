import { DomainId } from "./types";

export interface DomainConfig {
  id: DomainId;
  name: string;
  active: boolean;
  headline: string;
  subheadline: string;
  openingPrompt: string;
  exampleUtterance: string;
  categoryLabels: {
    waitingTime: string;
    doctorExperience: string;
    receptionAndAdmin: string;
    nursingStaff: string;
    cleanliness: string;
    facilities: string;
  };
  privacyNote: string;
}

export const DOMAIN_CONFIGS: Record<DomainId, DomainConfig> = {
  hospital: {
    id: "hospital",
    name: "Hospital & Healthcare",
    active: true,
    headline: "Tell us about your hospital experience.",
    subheadline: "Speak naturally in Hindi, English or Hinglish. I'll guide you.",
    openingPrompt:
      "Namaste! Tell me how your hospital visit went today — what went well, or anything that felt frustrating. Feel free to speak in Hindi, English, or Hinglish.",
    exampleUtterance:
      "Doctor achhe the, lekin mujhe almost 40 minutes wait karna pada. Reception par bhi kisi ne proper guide nahi kiya.",
    categoryLabels: {
      waitingTime: "Waiting Time",
      doctorExperience: "Doctor / Clinical",
      receptionAndAdmin: "Reception & Admin",
      nursingStaff: "Nursing Staff",
      cleanliness: "Cleanliness",
      facilities: "Facilities",
    },
    privacyNote:
      "Service-experience feedback only. Please do not share your name, phone number, medical record number, or clinical diagnoses.",
  },
  restaurant: {
    id: "restaurant",
    name: "Restaurants & Dining",
    active: false,
    headline: "Tell us about your dining experience.",
    subheadline: "Speak naturally in Hindi, English or Hinglish. I'll guide you.",
    openingPrompt:
      "Hi! How was your meal and service today? Speak naturally in your own language.",
    exampleUtterance:
      "Food quality achhi thi, but order aane mein 35 minutes lag gaye.",
    categoryLabels: {
      waitingTime: "Service Speed",
      doctorExperience: "Food & Quality",
      receptionAndAdmin: "Host & Billing",
      nursingStaff: "Table Staff",
      cleanliness: "Hygiene",
      facilities: "Ambience & Seating",
    },
    privacyNote: "Anonymous service feedback only. Do not share personal payment details.",
  },
  ecommerce: {
    id: "ecommerce",
    name: "E-Commerce & Delivery",
    active: false,
    headline: "Tell us about your order experience.",
    subheadline: "Speak naturally in any language.",
    openingPrompt: "How did your recent order and delivery go?",
    exampleUtterance: "Product mast tha par delivery 2 din late aayi.",
    categoryLabels: {
      waitingTime: "Delivery Speed",
      doctorExperience: "Product Quality",
      receptionAndAdmin: "Customer Support",
      nursingStaff: "Delivery Partner",
      cleanliness: "Packaging",
      facilities: "App & Checkout",
    },
    privacyNote: "Anonymous service feedback only.",
  },
  banking: {
    id: "banking",
    name: "Banking & Finance",
    active: false,
    headline: "Tell us about your banking experience.",
    subheadline: "Speak naturally in any language.",
    openingPrompt: "How was your branch visit or support interaction today?",
    exampleUtterance: "Staff helpful tha, lekin KYC counter par line bahut lambi thi.",
    categoryLabels: {
      waitingTime: "Queue & Turnaround",
      doctorExperience: "Advisory & Resolution",
      receptionAndAdmin: "Desk & Documentation",
      nursingStaff: "Branch Staff",
      cleanliness: "Branch Upkeep",
      facilities: "ATM & Digital Access",
    },
    privacyNote: "Do not share account numbers, PINs, or OTPs.",
  },
  airline: {
    id: "airline",
    name: "Airlines & Travel",
    active: false,
    headline: "Tell us about your flight experience.",
    subheadline: "Speak naturally in any language.",
    openingPrompt: "How was your check-in, boarding, and flight experience?",
    exampleUtterance: "Crew bahut polite thi, bas baggage belt par kaafi delay hua.",
    categoryLabels: {
      waitingTime: "Delays & Boarding",
      doctorExperience: "In-Flight Experience",
      receptionAndAdmin: "Check-in Counter",
      nursingStaff: "Cabin Crew",
      cleanliness: "Cabin Cleanliness",
      facilities: "Seating & Baggage",
    },
    privacyNote: "Do not share passport numbers or PNR details.",
  },
  school: {
    id: "school",
    name: "Schools & Education",
    active: false,
    headline: "Tell us about your campus experience.",
    subheadline: "Speak naturally in any language.",
    openingPrompt: "How has your experience been with classes and campus support?",
    exampleUtterance: "Teachers supportive hain, lekin transport timing improve ho sakti hai.",
    categoryLabels: {
      waitingTime: "Schedules & Timings",
      doctorExperience: "Teaching & Curriculum",
      receptionAndAdmin: "Admin & Communication",
      nursingStaff: "Support Staff",
      cleanliness: "Campus Hygiene",
      facilities: "Classrooms & Labs",
    },
    privacyNote: "Do not share student ID numbers or personal addresses.",
  },
};

export const ACTIVE_DOMAIN: DomainConfig = DOMAIN_CONFIGS.hospital;
