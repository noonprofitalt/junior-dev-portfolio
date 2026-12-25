import { QuestionData, TestTrack, CEFRLevel, QuestionSection } from '@/types/assessment';
import {
  DULSCO_QB1_QUESTIONS,
  DULSCO_QB2_QUESTIONS,
  isDulscoTrack,
  resolveDulscoBank
} from './questions-dulsco';

// --- PSEUDO-RANDOM DETERMINISTIC NUMBER GENERATOR ---
function hashToken(token: string): number {
  let h = 2166136261;
  for (let i = 0; i < token.length; i++) {
    h ^= token.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function createRng(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

// --- TRACK RESOLVER FOR CUSTOM STAFF INPUTS ---
export function resolveTrack(inputTrack?: string): TestTrack {
  if (!inputTrack) return 'GENERAL';
  const clean = inputTrack.trim().toLowerCase();

  if (
    /\b(construct|construction|weld|welder|welding|factory|electric|electrician|plumb|plumber|mechanic|mechanical|mason|masonry|carpenter|industrial|industry|warehouse|steelfixer)\b/i.test(clean)
  ) {
    return 'INDUSTRIAL';
  }

  if (
    /\b(nurse|nursing|healthcare|elderly|patient|caregiver|caregiving|medical|clinic|firstaid)\b/i.test(clean) ||
    clean.includes('elder care') ||
    clean.includes('home care')
  ) {
    return 'HEALTHCARE';
  }

  if (
    /\b(hotel|waiter|waitress|cook|chef|bartender|cleaning|cleaner|housekeeping|housekeeper|hospitality|dining|culinary|banquet|restaurant|resort)\b/i.test(clean)
  ) {
    return 'HOSPITALITY';
  }

  if (
    /\b(driver|driving|truck|trucker|forklift|courier|transport|vehicle|logistics|chauffeur)\b/i.test(clean)
  ) {
    return 'DRIVING';
  }

  if (
    /\b(farm|farmer|farming|agriculture|agricultural|crop|harvest|harvesting|greenhouse|orchard|horticulture|plantation)\b/i.test(clean)
  ) {
    return 'AGRICULTURE';
  }

  return 'GENERAL';
}

// ============================================================================
// UNIVERSAL WORKPLACE QUESTION REPOSITORY (AUTHENTIC & JARGON-FREE)
// ============================================================================

export const UNIVERSAL_EXAM_QUESTIONS: Record<QuestionSection, QuestionData[]> = {
  // --------------------------------------------------------------------------
  // PART 1: GRAMMAR & SENTENCE MECHANICS (25 MARKS)
  // --------------------------------------------------------------------------
  GRAMMAR: [
    {
      id: 'exam-g-01',
      section: 'GRAMMAR',
      cefrTier: 'A1',
      marks: 2,
      prompt: 'Complete the sentence with the correct word:\n\n"Every morning, our team supervisor _______ the daily shift attendance at 8:00 AM."',
      options: ['checks', 'checking', 'check', 'are check'],
      correctAnswer: 0,
      explanation: 'Simple present with third-person singular (our supervisor) requires "checks".'
    },
    {
      id: 'exam-g-02',
      section: 'GRAMMAR',
      cefrTier: 'A2',
      marks: 3,
      prompt: 'Choose the correct past tense verb for reporting completed work:\n\n"Yesterday, the afternoon shift workers _______ all the storage boxes before leaving the building."',
      options: ['counted', 'counts', 'is counting', 'will count'],
      correctAnswer: 0,
      explanation: '"Yesterday" indicates finished past time, requiring simple past "counted".'
    },
    {
      id: 'exam-g-03',
      section: 'GRAMMAR',
      cefrTier: 'A2',
      marks: 4,
      prompt: 'Select the polite request when asking a coworker for assistance:\n\n"Excuse me, _______ you please show me where the staff break room is located?"',
      options: ['could', 'should', 'must', 'ought'],
      correctAnswer: 0,
      explanation: '"Could you please..." is the standard polite modal for asking a favor or question.'
    },
    {
      id: 'exam-g-04',
      section: 'GRAMMAR',
      cefrTier: 'B1',
      marks: 5,
      prompt: 'Choose the correct form of the verb for ongoing workplace duration:\n\n"Mr. Silva _______ for this company for three years, and he still manages the main reception desk."',
      options: ['has worked', 'works', 'worked', 'is work'],
      correctAnswer: 0,
      explanation: 'Action started in the past and continues into the present, requiring present perfect "has worked".'
    },
    {
      id: 'exam-g-05',
      section: 'GRAMMAR',
      cefrTier: 'B2',
      marks: 5,
      prompt: 'Select the correct sentence describing a condition that did not happen:\n\n"If the manager _______ the delivery order yesterday afternoon, we would have unloaded the truck this morning."',
      options: ['had signed', 'signed', 'would sign', 'has signed'],
      correctAnswer: 0,
      explanation: 'Third conditional for an unreal past situation requires the past perfect "had signed".'
    },
    {
      id: 'exam-g-06',
      section: 'GRAMMAR',
      cefrTier: 'C1',
      marks: 6,
      prompt: 'Choose the most formal and professionally accurate sentence structure:\n\n"Under no circumstances _______ without wearing the approved protective safety helmet and boots."',
      options: [
        'may employees enter the working area',
        'employees can enter the working area',
        'did employees entered the working area',
        'employees are entering the working area'
      ],
      correctAnswer: 0,
      explanation: 'Negative introductory phrases like "Under no circumstances" trigger inversion: "may employees enter".'
    }
  ],

  // --------------------------------------------------------------------------
  // PART 2: PRACTICAL WORKPLACE VOCABULARY (25 MARKS)
  // --------------------------------------------------------------------------
  VOCABULARY: [
    {
      id: 'exam-v-01',
      section: 'VOCABULARY',
      cefrTier: 'A1',
      marks: 2,
      prompt: 'What does a bright green door sign with a white running person and the word "EXIT" mean?',
      options: [
        'The emergency door to leave the building safely',
        'The place where staff buy meals and coffee',
        'The private office of the company director',
        'A room where tools and spare parts are kept'
      ],
      correctAnswer: 0,
      explanation: 'Green EXIT signs indicate designated emergency exits.'
    },
    {
      id: 'exam-v-02',
      section: 'VOCABULARY',
      cefrTier: 'A2',
      marks: 3,
      prompt: 'Which word best describes the protective clothing workers must wear on duty (boots, gloves, hard hat)?',
      options: ['Safety gear', 'Fancy clothes', 'Casual wear', 'Sports uniform'],
      correctAnswer: 0,
      explanation: '"Safety gear" (or PPE) refers to protective items worn to prevent workplace injury.'
    },
    {
      id: 'exam-v-03',
      section: 'VOCABULARY',
      cefrTier: 'A2',
      marks: 4,
      prompt: 'What should a worker do if a yellow triangular sign on the floor says "CAUTION - WET FLOOR"?',
      options: [
        'Walk slowly and carefully to avoid slipping and falling',
        'Run quickly to get across the floor faster',
        'Wash the floor with more cold water',
        'Ignore the sign and keep walking normally'
      ],
      correctAnswer: 0,
      explanation: 'A wet floor sign warns people of slip hazards; one must walk carefully.'
    },
    {
      id: 'exam-v-04',
      section: 'VOCABULARY',
      cefrTier: 'B1',
      marks: 5,
      prompt: 'Choose the best word to describe reporting an urgent problem to a higher authority:\n\n"If water starts leaking near electrical wires, you must _______ the problem to the building manager immediately."',
      options: ['escalate', 'hide', 'postpone', 'forget'],
      correctAnswer: 0,
      explanation: '"Escalate" means to refer an urgent or dangerous issue to a supervisor or higher authority.'
    },
    {
      id: 'exam-v-05',
      section: 'VOCABULARY',
      cefrTier: 'B2',
      marks: 5,
      prompt: 'What does it mean when a hotel or workplace offers "complimentary" transport for its staff or guests?',
      options: [
        'The transport is provided completely free of charge',
        'You must pay an expensive extra ticket fee upon arrival',
        'The bus is reserved only for government police officers',
        'The transport service has been cancelled due to bad weather'
      ],
      correctAnswer: 0,
      explanation: '"Complimentary" means provided as a free service with no extra cost.'
    },
    {
      id: 'exam-v-06',
      section: 'VOCABULARY',
      cefrTier: 'C1',
      marks: 6,
      prompt: 'Choose the most appropriate professional business term:\n\n"Every year, European workplace labor authorities conduct a formal _______ of safety records and working hour logs to ensure legal compliance."',
      options: ['audit', 'rumor', 'dispute', 'hesitation'],
      correctAnswer: 0,
      explanation: 'An "audit" is the official examination and verification of operational or safety records.'
    }
  ],

  // --------------------------------------------------------------------------
  // PART 3: WORKPLACE READING & CASE STUDIES (25 MARKS)
  // --------------------------------------------------------------------------
  READING: [
    // Case Study A: Company Shift & Attendance Policy
    {
      id: 'exam-r-01',
      section: 'READING',
      cefrTier: 'A2',
      marks: 3,
      caseStudyTitle: 'Case Study 1: Company Shift & Attendance Policy',
      passage: 'COMPANY NOTICE: SHIFT ATTENDANCE & BADGE PROTOCOL\n\nAll staff members must arrive at least 10 minutes before their scheduled shift and scan their photo ID badge at the main staff turnstile. If you are unable to report to work due to sickness, you must telephone your shift supervisor at least two hours before your shift begins. Text messages and WhatsApp messages are not accepted as official absence notices. Any employee who arrives more than 15 minutes late without prior supervisor approval must sign the late entry register at the security desk.',
      prompt: 'According to the company notice, how must an employee report an absence due to sickness?',
      options: [
        'By calling the shift supervisor on the telephone at least 2 hours before the shift',
        'By sending a quick WhatsApp text message to a coworker',
        'By writing a letter and posting it through the mail',
        'By waiting until the next day to inform reception'
      ],
      correctAnswer: 0,
      explanation: 'The policy states: "you must telephone your shift supervisor at least two hours before your shift begins."'
    },
    {
      id: 'exam-r-02',
      section: 'READING',
      cefrTier: 'B1',
      marks: 4,
      caseStudyTitle: 'Case Study 1: Company Shift & Attendance Policy',
      passage: 'COMPANY NOTICE: SHIFT ATTENDANCE & BADGE PROTOCOL\n\nAll staff members must arrive at least 10 minutes before their scheduled shift and scan their photo ID badge at the main staff turnstile. If you are unable to report to work due to sickness, you must telephone your shift supervisor at least two hours before your shift begins. Text messages and WhatsApp messages are not accepted as official absence notices. Any employee who arrives more than 15 minutes late without prior supervisor approval must sign the late entry register at the security desk.',
      prompt: 'What must an employee do if they arrive 20 minutes late without prior permission?',
      options: [
        'Sign the late entry register at the security desk',
        'Go directly home without working that day',
        'Pay an immediate cash penalty to security',
        'Wait outside the gate until the afternoon shift'
      ],
      correctAnswer: 0,
      explanation: 'The notice states that employees arriving more than 15 minutes late "must sign the late entry register at the security desk."'
    },
    {
      id: 'exam-r-03',
      section: 'READING',
      cefrTier: 'B2',
      marks: 5,
      caseStudyTitle: 'Case Study 1: Company Shift & Attendance Policy',
      passage: 'COMPANY NOTICE: SHIFT ATTENDANCE & BADGE PROTOCOL\n\nAll staff members must arrive at least 10 minutes before their scheduled shift and scan their photo ID badge at the main staff turnstile. If you are unable to report to work due to sickness, you must telephone your shift supervisor at least two hours before your shift begins. Text messages and WhatsApp messages are not accepted as official absence notices. Any employee who arrives more than 15 minutes late without prior supervisor approval must sign the late entry register at the security desk.',
      prompt: 'What is the main purpose of this company notice?',
      options: [
        'To establish clear rules for punctuality, badge scanning, and official sick leave notification',
        'To announce a schedule of wage increases and annual bonuses',
        'To introduce new managers joining the company next month',
        'To invite employees to a company celebration lunch'
      ],
      correctAnswer: 0,
      explanation: 'The notice clarifies shift arrival times, scanning badges, and strict sickness reporting protocols.'
    },

    // Case Study B: Emergency Fire Safety & Evacuation Protocol
    {
      id: 'exam-r-04',
      section: 'READING',
      cefrTier: 'A2',
      marks: 3,
      caseStudyTitle: 'Case Study 2: Workplace Fire Safety Protocol',
      passage: 'HEALTH & SAFETY DIRECTIVE: EMERGENCY FIRE EVACUATION\n\nWhen the continuous emergency siren sounds, all workers must immediately turn off heavy machinery, leave personal bags behind, and follow the illuminated green exit signs. Walk calmly down the stairs; do not use elevators or material hoists under any circumstances. Once outside, report directly to Assembly Point C in the south parking lot and answer your name when the roll call is read. Do not re-enter the building until the Safety Officer announces that it is safe to do so.',
      prompt: 'What must employees do with heavy machinery when the fire alarm siren sounds?',
      options: [
        'Turn it off immediately',
        'Keep it running at full power',
        'Move it into the elevators',
        'Clean it with water and soap'
      ],
      correctAnswer: 0,
      explanation: 'The protocol clearly states: "all workers must immediately turn off heavy machinery".'
    },
    {
      id: 'exam-r-05',
      section: 'READING',
      cefrTier: 'B1',
      marks: 4,
      caseStudyTitle: 'Case Study 2: Workplace Fire Safety Protocol',
      passage: 'HEALTH & SAFETY DIRECTIVE: EMERGENCY FIRE EVACUATION\n\nWhen the continuous emergency siren sounds, all workers must immediately turn off heavy machinery, leave personal bags behind, and follow the illuminated green exit signs. Walk calmly down the stairs; do not use elevators or material hoists under any circumstances. Once outside, report directly to Assembly Point C in the south parking lot and answer your name when the roll call is read. Do not re-enter the building until the Safety Officer announces that it is safe to do so.',
      prompt: 'Where must all staff gather after leaving the building during a fire alarm?',
      options: [
        'At Assembly Point C in the south parking lot',
        'Inside the staff cafeteria on floor two',
        'Near the elevator doors in the main lobby',
        'In their personal cars on the public street'
      ],
      correctAnswer: 0,
      explanation: 'The text specifies gathering at: "Assembly Point C in the south parking lot".'
    },
    {
      id: 'exam-r-06',
      section: 'READING',
      cefrTier: 'C1',
      marks: 6,
      caseStudyTitle: 'Case Study 2: Workplace Fire Safety Protocol',
      passage: 'HEALTH & SAFETY DIRECTIVE: EMERGENCY FIRE EVACUATION\n\nWhen the continuous emergency siren sounds, all workers must immediately turn off heavy machinery, leave personal bags behind, and follow the illuminated green exit signs. Walk calmly down the stairs; do not use elevators or material hoists under any circumstances. Once outside, report directly to Assembly Point C in the south parking lot and answer your name when the roll call is read. Do not re-enter the building until the Safety Officer announces that it is safe to do so.',
      prompt: 'Why are workers strictly prohibited from re-entering the building immediately after an alarm stops?',
      options: [
        'Because the building may still be hazardous until officially inspected and declared safe by the Safety Officer',
        'Because the front entrance doors are locked every afternoon for cleaning',
        'Because staff must wait until the next morning to resume work',
        'Because security guards need to search all personal backpacks first'
      ],
      correctAnswer: 0,
      explanation: 'Re-entry is prohibited until the Safety Officer inspects and formally declares it safe.'
    }
  ],

  // --------------------------------------------------------------------------
  // PART 4: AUDIO LISTENING SCENARIOS (25 MARKS)
  // --------------------------------------------------------------------------
  LISTENING: [
    {
      id: 'exam-l-01',
      section: 'LISTENING',
      cefrTier: 'A1',
      marks: 2,
      audioScript: 'Good morning, team. Today the staff cafeteria will open at twelve o\'clock and close at one-thirty.',
      prompt: 'Listen to the supervisor announcement. What time does the cafeteria open today?',
      options: ['At 12:00', 'At 1:30', 'At 11:00', 'At 2:00'],
      correctAnswer: 0,
      explanation: 'The speaker states: "open at twelve o\'clock".'
    },
    {
      id: 'exam-l-02',
      section: 'LISTENING',
      cefrTier: 'A2',
      marks: 3,
      audioScript: 'Attention all staff. Please note that maintenance work on Terminal B will take place from two to four PM today. Please redirect all delivery trucks to Gate number four.',
      prompt: 'Listen to the supervisor announcement. Which gate should delivery trucks use during maintenance?',
      options: ['Gate 4', 'Gate 2', 'Gate 14', 'Main Entrance'],
      correctAnswer: 0,
      explanation: 'The speaker explicitly instructs: "redirect all delivery trucks to Gate number four."'
    },
    {
      id: 'exam-l-03',
      section: 'LISTENING',
      cefrTier: 'A2',
      marks: 4,
      audioScript: 'Good morning. This is room three hundred and twelve calling. Could you please send two extra clean towels and a bottle of drinking water to my room?',
      prompt: 'Listen to the guest telephone call. What room number is the caller in, and what do they request?',
      options: [
        'Room 312; two extra clean towels and drinking water',
        'Room 320; a hot breakfast tray',
        'Room 213; an extra blanket and pillows',
        'Room 302; a taxi to the airport'
      ],
      correctAnswer: 0,
      explanation: 'The caller states room 312 and asks for two towels and drinking water.'
    },
    {
      id: 'exam-l-04',
      section: 'LISTENING',
      cefrTier: 'B1',
      marks: 5,
      audioScript: 'Hello, this is David from Human Resources calling for Mrs. Fernando. Your medical clearance certificate has been approved. Please bring two passport photos and your original birth certificate to our office tomorrow before eleven in the morning.',
      prompt: 'What documents does David ask Mrs. Fernando to bring tomorrow morning before 11:00 AM?',
      options: [
        'Two passport photos and her original birth certificate',
        'Her university diploma and bank statements',
        'Three recommendation letters and medical receipts',
        'Her national identity card and driver license'
      ],
      correctAnswer: 0,
      explanation: 'David specifies: "two passport photos and your original birth certificate".'
    },
    {
      id: 'exam-l-05',
      section: 'LISTENING',
      cefrTier: 'B2',
      marks: 5,
      audioScript: 'Attention all department leaders. Because of an inventory discrepancy in storage bay seven, all outbound goods shipments are temporarily paused for forty-five minutes. Shift leaders must manually scan pallets A and C immediately.',
      prompt: 'Why are outbound shipments paused, and what immediate action is required from shift leaders?',
      options: [
        'Inventory discrepancy in bay 7; shift leaders must manually scan pallets A and C',
        'Severe rainfall; all outdoor workers must take shelter in the canteen',
        'Computer system power cut; all offices must restart their computers',
        'Road accident outside; workers must wait for traffic police'
      ],
      correctAnswer: 0,
      explanation: 'The announcement cites an inventory discrepancy in bay 7 requiring manual scan of pallets A and C.'
    },
    {
      id: 'exam-l-06',
      section: 'LISTENING',
      cefrTier: 'C1',
      marks: 6,
      audioScript: 'Emergency security broadcast. A high-pressure steam valve leak has been detected in utility tunnel four. All technicians must immediately isolate fuel supply lines, evacuate zone D calmly through stairwell two, and report to the southern security muster point. Do not attempt manual valve repairs without certified breathing gear.',
      prompt: 'What instructions are given regarding the steam leak in utility tunnel 4?',
      options: [
        'Isolate fuel supply lines, evacuate zone D via stairwell 2, and do not attempt repairs without breathing gear',
        'Spray water on the steam pipe and continue normal operations',
        'Call the city fire brigade and remain standing inside utility tunnel 4',
        'Wait forty-five minutes before turning off the power'
      ],
      correctAnswer: 0,
      explanation: 'The broadcast directs technicians to isolate fuel lines, evacuate zone D via stairwell 2, and avoid repairs without breathing apparatus.'
    }
  ]
};

// ============================================================================
// STANDARDIZED 24-QUESTION 100-MARK SEEDED GENERATOR
// ============================================================================

/**
 * Builds the standardized 24-question (100-mark) examination for a candidate:
 * - 6 Grammar questions (25 marks)
 * - 6 Vocabulary questions (25 marks)
 * - 6 Reading questions across 2 case studies (25 marks)
 * - 6 Listening questions across realistic scenarios (25 marks)
 * Total: 24 questions = 100 marks!
 * 
 * Shuffles options deterministically using candidate token seed so:
 * 1. Different candidates get different option order (A/B/C/D) to prevent cheating.
 * 2. The exact same candidate always gets the exact same questions on refresh.
 * 3. Server grading matches the candidate's exact option permutation.
 */
export function getSeededQuestions(inputTrack?: string, candidateToken?: string): QuestionData[] {
  const seed = candidateToken ? hashToken(candidateToken) : 1337;
  const rng = createRng(seed);

  // Helper: Seeded shuffle array
  function seededShuffle<T>(array: T[]): T[] {
    const copy = [...array];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  // Dedicated DULSCO English Level 2 Track (QB1 / QB2 — 35 Questions, 50 Marks)
  if (isDulscoTrack(inputTrack)) {
    const bank = resolveDulscoBank(inputTrack, candidateToken);
    const sourceBank = bank === 'QB2' ? DULSCO_QB2_QUESTIONS : DULSCO_QB1_QUESTIONS;
    return sourceBank.map((q) => {
      const originalCorrectText = q.options[q.correctAnswer];
      const shuffledOptions = seededShuffle(q.options);
      const newCorrectIndex = shuffledOptions.indexOf(originalCorrectText);
      return {
        ...q,
        options: shuffledOptions,
        correctAnswer: newCorrectIndex >= 0 ? newCorrectIndex : 0
      };
    });
  }

  // Combine the 4 standardized sections in strict exam order (Grammar -> Vocab -> Reading -> Listening)
  const fullExamSuite: QuestionData[] = [
    ...UNIVERSAL_EXAM_QUESTIONS.GRAMMAR,
    ...UNIVERSAL_EXAM_QUESTIONS.VOCABULARY,
    ...UNIVERSAL_EXAM_QUESTIONS.READING,
    ...UNIVERSAL_EXAM_QUESTIONS.LISTENING
  ];

  // Shuffling option positions for each question while keeping track of correct answer
  const preparedQuestions: QuestionData[] = fullExamSuite.map((q) => {
    const originalCorrectText = q.options[q.correctAnswer];
    const shuffledOptions = seededShuffle(q.options);
    const newCorrectIndex = shuffledOptions.indexOf(originalCorrectText);

    return {
      ...q,
      options: shuffledOptions,
      correctAnswer: newCorrectIndex >= 0 ? newCorrectIndex : 0
    };
  });

  return preparedQuestions;
}

export const DEFAULT_QUESTIONS: QuestionData[] = [
  ...UNIVERSAL_EXAM_QUESTIONS.GRAMMAR,
  ...UNIVERSAL_EXAM_QUESTIONS.VOCABULARY,
  ...UNIVERSAL_EXAM_QUESTIONS.READING,
  ...UNIVERSAL_EXAM_QUESTIONS.LISTENING
];
