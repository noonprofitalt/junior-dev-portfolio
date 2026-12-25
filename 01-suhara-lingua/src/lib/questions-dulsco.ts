import { QuestionData } from '@/types/assessment';

export interface WritingTopic {
  id: string;
  title: string;
  prompt: string;
}

export const DULSCO_QB1_WRITING_TOPICS: WritingTopic[] = [
  {
    id: 'dulsco-qb1-t1',
    title: 'Topic 1 — Favourite Movie',
    prompt: 'Write about your favourite movie and explain why you like it in detail.'
  },
  {
    id: 'dulsco-qb1-t2',
    title: 'Topic 2 — Favourite Sport',
    prompt: 'Write about your favourite sport and explain why you like it in detail.'
  },
  {
    id: 'dulsco-qb1-t3',
    title: 'Topic 3 — Favourite Place',
    prompt: 'Write about your favourite place and explain why you like it in detail.'
  }
];

export const DULSCO_QB2_WRITING_TOPICS: WritingTopic[] = [
  {
    id: 'qb2-t1',
    title: 'Topic 1 — Favourite Food',
    prompt: 'Write about your favourite food and explain why you like it in detail.'
  },
  {
    id: 'qb2-t2',
    title: 'Topic 2 — Favourite Fruit',
    prompt: 'Write about your favourite fruit and explain why you like it in detail.'
  },
  {
    id: 'qb2-t3',
    title: 'Topic 3 — Favourite Dress',
    prompt: 'Write about your favourite dress and explain why you like it in detail.'
  }
];

// ============================================================================
// DULSCO – English Level 2 Assessment, QB1 V1 Nov 2021 (Section 1: 20M, Section 2: 10M)
// ============================================================================
export const DULSCO_QB1_QUESTIONS: QuestionData[] = [
  {
    id: 'dulsco-qb1-q01',
    section: 'VOCABULARY',
    cefrTier: 'A1',
    marks: 1,
    visualId: 'books-5',
    prompt: 'Look at the picture and select the correct answer:',
    options: ['Three pens', 'Six papers', 'Five books'],
    correctAnswer: 2,
    explanation: 'There are 5 colorful books shown in the illustration.'
  },
  {
    id: 'dulsco-qb1-q02',
    section: 'VOCABULARY',
    cefrTier: 'A1',
    marks: 1,
    visualId: 'cars-3',
    prompt: 'Count the items in the picture and choose the correct answer:',
    options: ['Five bus', 'Seven cycle', 'Three cars'],
    correctAnswer: 2,
    explanation: 'There are 3 cars in the picture.'
  },
  {
    id: 'dulsco-qb1-q03',
    section: 'VOCABULARY',
    cefrTier: 'A1',
    marks: 1,
    visualId: 'houses-8',
    prompt: 'Count the buildings shown below:',
    options: ['Eight houses', 'Four burgers', 'Two sandwiches'],
    correctAnswer: 0,
    explanation: 'There are 8 houses shown.'
  },
  {
    id: 'dulsco-qb1-q04',
    section: 'VOCABULARY',
    cefrTier: 'A1',
    marks: 1,
    visualId: 'cameras-7',
    prompt: 'How many items are shown in the picture?',
    options: ['Ten lenses', 'Nine videos', 'Seven cameras'],
    correctAnswer: 2,
    explanation: 'There are 7 cameras shown.'
  },
  {
    id: 'dulsco-qb1-q05',
    section: 'VOCABULARY',
    cefrTier: 'A1',
    marks: 1,
    visualId: 'sandwiches-2',
    prompt: 'Complete the label for the picture:\n\n"_______ sandwiches"',
    options: ['Two', 'One', 'Six'],
    correctAnswer: 0,
    explanation: 'There are 2 sandwiches shown.'
  },
  {
    id: 'dulsco-qb1-q06',
    section: 'VOCABULARY',
    cefrTier: 'A1',
    marks: 1,
    visualId: 'book-single',
    prompt: 'What is shown in this picture?',
    options: ['a book', 'a paper', 'a scale'],
    correctAnswer: 0,
    explanation: 'The picture shows an open book.'
  },
  {
    id: 'dulsco-qb1-q07',
    section: 'VOCABULARY',
    cefrTier: 'A1',
    marks: 1,
    visualId: 'camera-single',
    prompt: 'Identify the object in the picture:',
    options: ['a camera', 'a photo', 'a battery'],
    correctAnswer: 0,
    explanation: 'The object shown is a camera.'
  },
  {
    id: 'dulsco-qb1-q08',
    section: 'VOCABULARY',
    cefrTier: 'A1',
    marks: 1,
    visualId: 'bag-single',
    prompt: 'Identify the item in the picture:',
    options: ['a bottle', 'a bag', 'a wallet'],
    correctAnswer: 1,
    explanation: 'The picture shows a shoulder bag.'
  },
  {
    id: 'dulsco-qb1-q09',
    section: 'VOCABULARY',
    cefrTier: 'A1',
    marks: 1,
    visualId: 'phone-single',
    prompt: 'What is shown in the picture?',
    options: ['a charger', 'a telegram', 'a phone'],
    correctAnswer: 2,
    explanation: 'The picture shows a telephone.'
  },
  {
    id: 'dulsco-qb1-q10',
    section: 'VOCABULARY',
    cefrTier: 'A1',
    marks: 1,
    visualId: 'car-single',
    prompt: 'Identify the vehicle shown:',
    options: ['a bus', 'a car', 'a bike'],
    correctAnswer: 1,
    explanation: 'The vehicle shown is a car.'
  },
  {
    id: 'dulsco-qb1-q11',
    section: 'VOCABULARY',
    cefrTier: 'A2',
    marks: 1,
    visualId: 'clock-3',
    prompt: 'What time does the clock show?',
    options: ["It's 6 o'clock", "It's 9 o'clock", "It's 3 o'clock"],
    correctAnswer: 2,
    explanation: 'The short hour hand points to 3 and the minute hand points to 12 (3:00).'
  },
  {
    id: 'dulsco-qb1-q12',
    section: 'GRAMMAR',
    cefrTier: 'A2',
    marks: 1,
    prompt: 'Choose the correct word to complete the sentence:\n\n"_______ is an artist."',
    options: ['The', 'He', 'I'],
    correctAnswer: 1,
    explanation: '"He" matches the singular verb "is".'
  },
  {
    id: 'dulsco-qb1-q13',
    section: 'GRAMMAR',
    cefrTier: 'A2',
    marks: 1,
    prompt: 'Choose the correct pronoun:\n\n"_______ loves computers."',
    options: ['She', 'Him', 'Her'],
    correctAnswer: 0,
    explanation: 'Subject pronoun "She" is required before the verb "loves".'
  },
  {
    id: 'dulsco-qb1-q14',
    section: 'GRAMMAR',
    cefrTier: 'A2',
    marks: 1,
    prompt: 'Complete the question:\n\n"_______ do you live?"',
    options: ['From', 'Where', 'When'],
    correctAnswer: 1,
    explanation: '"Where do you live?" asks about a place/location.'
  },
  {
    id: 'dulsco-qb1-q15',
    section: 'GRAMMAR',
    cefrTier: 'A2',
    marks: 1,
    prompt: 'Complete the sentence:\n\n"Dubai is _______ favourite city."',
    options: ['my', 'yours', 'them'],
    correctAnswer: 0,
    explanation: 'Possessive determiner "my" modifies "favourite city".'
  },
  {
    id: 'dulsco-qb1-q16',
    section: 'GRAMMAR',
    cefrTier: 'A2',
    marks: 1,
    visualId: 'dialogue-photo',
    prompt: 'Choose the best word to complete the conversation:',
    options: ["There're", 'There', 'This'],
    correctAnswer: 2,
    explanation: '"This is my favourite family photo" refers to the photo being held.'
  },
  {
    id: 'dulsco-qb1-q17',
    section: 'GRAMMAR',
    cefrTier: 'A2',
    marks: 1,
    visualId: 'dialogue-boss',
    prompt: 'Choose the best word to complete the conversation:',
    options: ['then', 'that', 'than'],
    correctAnswer: 1,
    explanation: '"Who\'s that?" asks to identify a person.'
  },
  {
    id: 'dulsco-qb1-q18',
    section: 'VOCABULARY',
    cefrTier: 'A2',
    marks: 1,
    visualId: 'sign-left',
    prompt: 'What does this road sign mean?',
    options: ['Turn left', 'Turn right', 'Go straight'],
    correctAnswer: 0,
    explanation: 'The arrow points to the left: Turn left.'
  },
  {
    id: 'dulsco-qb1-q19',
    section: 'VOCABULARY',
    cefrTier: 'A2',
    marks: 1,
    visualId: 'sign-straight',
    prompt: 'What does this road sign mean?',
    options: ['Turn left', 'Turn right', 'Go straight'],
    correctAnswer: 2,
    explanation: 'The arrow points straight ahead: Go straight.'
  },
  {
    id: 'dulsco-qb1-q20',
    section: 'GRAMMAR',
    cefrTier: 'A2',
    marks: 1,
    prompt: 'Complete the question:\n\n"_______ are you doing?"',
    options: ['How long', 'What', 'When'],
    correctAnswer: 1,
    explanation: '"What are you doing?" is the standard question.'
  },
  // --- SECTION 2: READING COMPREHENSION (10 MARKS = 5 x 2 MARKS) ---
  {
    id: 'dulsco-qb1-q21',
    section: 'READING',
    cefrTier: 'A2',
    marks: 2,
    caseStudyTitle: 'Section 2: Reading Comprehension — Sara',
    visualId: 'sara-dogs',
    passage: 'Sara has two pets. She has 2 dogs. Her dogs are Spark and Tom. Spark is black and Tom is brown. Sara takes them to the park. She runs and plays with them. They have fun.',
    prompt: 'What is the name of the lady in this story?',
    options: ['Sara', 'Spark', 'Tom'],
    correctAnswer: 0,
    explanation: 'The story begins: "Sara has two pets."'
  },
  {
    id: 'dulsco-qb1-q22',
    section: 'READING',
    cefrTier: 'A2',
    marks: 2,
    caseStudyTitle: 'Section 2: Reading Comprehension — Sara',
    visualId: 'sara-dogs',
    passage: 'Sara has two pets. She has 2 dogs. Her dogs are Spark and Tom. Spark is black and Tom is brown. Sara takes them to the park. She runs and plays with them. They have fun.',
    prompt: 'What kind of pet does Sara have?',
    options: ['Car', 'Dog', 'Bird'],
    correctAnswer: 1,
    explanation: 'The passage states: "She has 2 dogs."'
  },
  {
    id: 'dulsco-qb1-q23',
    section: 'READING',
    cefrTier: 'A2',
    marks: 2,
    caseStudyTitle: 'Section 2: Reading Comprehension — Sara',
    visualId: 'sara-dogs',
    passage: 'Sara has two pets. She has 2 dogs. Her dogs are Spark and Tom. Spark is black and Tom is brown. Sara takes them to the park. She runs and plays with them. They have fun.',
    prompt: 'What do Sara and the dogs do at the park?',
    options: ['Run & play', 'Sit', 'Talk'],
    correctAnswer: 0,
    explanation: 'The passage says: "She runs and plays with them."'
  },
  {
    id: 'dulsco-qb1-q24',
    section: 'READING',
    cefrTier: 'A2',
    marks: 2,
    caseStudyTitle: 'Section 2: Reading Comprehension — Sara',
    visualId: 'sara-dogs',
    passage: 'Sara has two pets. She has 2 dogs. Her dogs are Spark and Tom. Spark is black and Tom is brown. Sara takes them to the park. She runs and plays with them. They have fun.',
    prompt: 'Where does Sara take her pets?',
    options: ['Museum', 'School', 'Park'],
    correctAnswer: 2,
    explanation: 'The passage states: "Sara takes them to the park."'
  },
  {
    id: 'dulsco-qb1-q25',
    section: 'READING',
    cefrTier: 'A2',
    marks: 2,
    caseStudyTitle: 'Section 2: Reading Comprehension — Sara',
    visualId: 'sara-dogs',
    passage: 'Sara has two pets. She has 2 dogs. Her dogs are Spark and Tom. Spark is black and Tom is brown. Sara takes them to the park. She runs and plays with them. They have fun.',
    prompt: "What are the names of Sara's dogs?",
    options: ['Spark & Tom', 'Mike & Tyson', 'Puma & Koko'],
    correctAnswer: 0,
    explanation: 'The passage says: "Her dogs are Spark and Tom."'
  },
  // --- PART 3: INTERACTIVE PRACTICAL SITUATIONS & EVERYDAY LISTENING (20 MARKS = 10 x 2 MARKS) ---
  {
    id: 'dulsco-qb1-q26',
    section: 'VOCABULARY',
    cefrTier: 'A2',
    marks: 2,
    visualId: 'clock-430',
    prompt: 'Look at the clock. What time is it?',
    options: ["It's four o'clock", "It's half past four", "It's quarter to four"],
    correctAnswer: 1,
    explanation: 'The minute hand is on 6 (30 minutes) and the hour hand is past 4: Half past four.'
  },
  {
    id: 'dulsco-qb1-q27',
    section: 'VOCABULARY',
    cefrTier: 'A2',
    marks: 2,
    visualId: 'sign-no-smoking',
    prompt: 'You see this sign on a workplace wall. What does it mean?',
    options: ['No smoking here', 'Smoking area ahead', 'Fire exit only'],
    correctAnswer: 0,
    explanation: 'A cigarette inside a red prohibition circle means No Smoking.'
  },
  {
    id: 'dulsco-qb1-q28',
    section: 'VOCABULARY',
    cefrTier: 'A2',
    marks: 2,
    visualId: 'sign-exit',
    prompt: 'What does this green sign show?',
    options: ['Waiting room', 'Way out / Exit', 'No entry'],
    correctAnswer: 1,
    explanation: 'The green EXIT sign marks the safe way out of a building.'
  },
  {
    id: 'dulsco-qb1-q29',
    section: 'GRAMMAR',
    cefrTier: 'A2',
    marks: 2,
    prompt: 'Choose the polite response when someone says "Thank you for your help":',
    options: ["You're welcome", 'Yes, give me', 'I am going'],
    correctAnswer: 0,
    explanation: '"You\'re welcome" is the standard polite reply to "Thank you".'
  },
  {
    id: 'dulsco-qb1-q30',
    section: 'GRAMMAR',
    cefrTier: 'A2',
    marks: 2,
    prompt: 'You buy a sandwich for £4 and a bottle of water for £2. How much do you pay in total?',
    options: ['£5', '£6', '£8'],
    correctAnswer: 1,
    explanation: '£4 + £2 = £6.'
  },
  {
    id: 'dulsco-qb1-q31',
    section: 'LISTENING',
    cefrTier: 'A2',
    marks: 2,
    audioUrl: '/audio/dulsco/dulsco-qb1-q31.mp3',
    audioScript: 'Good morning! Please turn left at the reception desk, and take the lift to the second floor.',
    prompt: 'Listen to the announcement. Which floor should you go to?',
    options: ['First floor', 'Second floor', 'Third floor'],
    correctAnswer: 1,
    explanation: 'The speaker says: "take the lift to the second floor."'
  },
  {
    id: 'dulsco-qb1-q32',
    section: 'LISTENING',
    cefrTier: 'A2',
    marks: 2,
    audioUrl: '/audio/dulsco/dulsco-qb1-q32.mp3',
    audioScript: 'Excuse me, the morning bus to the airport leaves at eight fifteen from Platform 3.',
    prompt: 'Listen to the travel desk. Which platform does the bus leave from?',
    options: ['Platform 2', 'Platform 3', 'Platform 8'],
    correctAnswer: 1,
    explanation: 'The announcement states Platform 3.'
  },
  {
    id: 'dulsco-qb1-q33',
    section: 'LISTENING',
    cefrTier: 'A2',
    marks: 2,
    audioUrl: '/audio/dulsco/dulsco-qb1-q33.mp3',
    audioScript: 'Hello team. Lunch break today is from twelve thirty to one fifteen. Please be back at your station on time.',
    prompt: 'Listen to the supervisor. When does the lunch break start?',
    options: ['12:00', '12:30', '1:15'],
    correctAnswer: 1,
    explanation: 'Lunch break is from 12:30 (twelve thirty) to 1:15.'
  },
  {
    id: 'dulsco-qb1-q34',
    section: 'LISTENING',
    cefrTier: 'A2',
    marks: 2,
    audioUrl: '/audio/dulsco/dulsco-qb1-q34.mp3',
    audioScript: 'Hi, could you bring two cold bottles of water and one hot tea to Table 5, please?',
    prompt: 'Listen to the customer. How many bottles of water did they order?',
    options: ['One', 'Two', 'Five'],
    correctAnswer: 1,
    explanation: 'The customer asked for "two cold bottles of water".'
  },
  {
    id: 'dulsco-qb1-q35',
    section: 'LISTENING',
    cefrTier: 'A2',
    marks: 2,
    audioUrl: '/audio/dulsco/dulsco-qb1-q35.mp3',
    audioScript: 'Please remember to wear your blue safety vest before entering the loading area.',
    prompt: 'Listen to the safety message. What colour safety vest must you wear?',
    options: ['Red', 'Blue', 'Yellow'],
    correctAnswer: 1,
    explanation: 'The message asks you to wear your blue safety vest.'
  }
];

// ============================================================================
// DULSCO – English Level 2 Assessment, QB2 V1 Nov 2021 (Section 1: 20M, Section 2: 10M)
// ============================================================================
export const DULSCO_QB2_QUESTIONS: QuestionData[] = [
  {
    id: 'dulsco-qb2-q01',
    section: 'VOCABULARY',
    cefrTier: 'A1',
    marks: 1,
    prompt: 'Identify the number 19:',
    options: ['Nine', 'Nineteen', 'Twenty-nine'],
    correctAnswer: 1,
    explanation: '19 is written as "Nineteen".'
  },
  {
    id: 'dulsco-qb2-q02',
    section: 'VOCABULARY',
    cefrTier: 'A1',
    marks: 1,
    prompt: 'Identify the number 70:',
    options: ['Seven', 'Seventeen', 'Seventy'],
    correctAnswer: 2,
    explanation: '70 is written as "Seventy".'
  },
  {
    id: 'dulsco-qb2-q03',
    section: 'GRAMMAR',
    cefrTier: 'A2',
    marks: 1,
    prompt: 'Complete the sentence:\n\n"Do you like listening _______ music?"',
    options: ['to', 'do', 'the'],
    correctAnswer: 0,
    explanation: 'The verb "listen" takes the preposition "to" ("listening to music").'
  },
  {
    id: 'dulsco-qb2-q04',
    section: 'GRAMMAR',
    cefrTier: 'A2',
    marks: 1,
    prompt: 'Complete the question:\n\n"What _______ do you get up?"',
    options: ["time's", 'time', 'how'],
    correctAnswer: 1,
    explanation: '"What time do you get up?" asks about the hour.'
  },
  {
    id: 'dulsco-qb2-q05',
    section: 'VOCABULARY',
    cefrTier: 'A1',
    marks: 1,
    visualId: 'bananas-3',
    prompt: 'Count the fruit in the picture:',
    options: ['Two bananas', 'One banana', 'Three bananas'],
    correctAnswer: 2,
    explanation: 'There are 3 yellow bananas shown.'
  },
  {
    id: 'dulsco-qb2-q06',
    section: 'VOCABULARY',
    cefrTier: 'A1',
    marks: 1,
    visualId: 'tomatoes-4',
    prompt: 'Count the vegetables in the picture:',
    options: ['Five tomatoes', 'Four tomatoes', 'Three tomatoes'],
    correctAnswer: 1,
    explanation: 'There are 4 red tomatoes shown.'
  },
  {
    id: 'dulsco-qb2-q07',
    section: 'VOCABULARY',
    cefrTier: 'A2',
    marks: 1,
    visualId: 'nurse-single',
    prompt: 'Identify the profession shown in the picture:',
    options: ['Nurse', 'Cleaner', 'Doctor'],
    correctAnswer: 0,
    explanation: 'The picture shows a nurse in uniform holding a syringe.'
  },
  {
    id: 'dulsco-qb2-q08',
    section: 'VOCABULARY',
    cefrTier: 'A2',
    marks: 1,
    visualId: 'pilot-single',
    prompt: 'Identify the profession shown in the picture:',
    options: ['Lawyer', 'Pilot', 'Dentist'],
    correctAnswer: 1,
    explanation: 'The picture shows an airline pilot in uniform.'
  },
  {
    id: 'dulsco-qb2-q09',
    section: 'VOCABULARY',
    cefrTier: 'A2',
    marks: 1,
    visualId: 'clock-5',
    prompt: 'What time does the clock show?',
    options: ["It's five o'clock", "It's half past five", "It's quarter to five"],
    correctAnswer: 0,
    explanation: 'The hour hand points to 5 and the minute hand points to 12 (5:00).'
  },
  {
    id: 'dulsco-qb2-q10',
    section: 'VOCABULARY',
    cefrTier: 'A2',
    marks: 1,
    visualId: 'watching-tv',
    prompt: 'What is the person doing in the picture?',
    options: ['Running', 'Cooking', 'Watching TV'],
    correctAnswer: 2,
    explanation: 'The person is sitting on a sofa watching television.'
  },
  {
    id: 'dulsco-qb2-q11',
    section: 'VOCABULARY',
    cefrTier: 'A2',
    marks: 1,
    visualId: 'running-person',
    prompt: 'What activity is shown in the picture?',
    options: ['Cycling', 'Running', 'Reading'],
    correctAnswer: 1,
    explanation: 'The person in the picture is running.'
  },
  {
    id: 'dulsco-qb2-q12',
    section: 'VOCABULARY',
    cefrTier: 'A2',
    marks: 1,
    visualId: 'clock-9',
    prompt: 'What time does the clock show?',
    options: ["It's 6 o'clock", "It's 9 o'clock", "It's 3 o'clock"],
    correctAnswer: 1,
    explanation: 'The hour hand points to 9 and the minute hand points to 12 (9:00).'
  },
  {
    id: 'dulsco-qb2-q13',
    section: 'GRAMMAR',
    cefrTier: 'A2',
    marks: 1,
    prompt: 'Complete the question:\n\n"_______ do you live with?"',
    options: ['Where', 'Who', 'When'],
    correctAnswer: 1,
    explanation: '"Who do you live with?" asks about people.'
  },
  {
    id: 'dulsco-qb2-q14',
    section: 'GRAMMAR',
    cefrTier: 'A2',
    marks: 1,
    prompt: 'Complete the question:\n\n"_______ you go out on Friday evening?"',
    options: ['Do', 'The', 'Him'],
    correctAnswer: 0,
    explanation: 'Present simple question with "you" starts with "Do".'
  },
  {
    id: 'dulsco-qb2-q15',
    section: 'GRAMMAR',
    cefrTier: 'A2',
    marks: 1,
    prompt: 'Complete the question:\n\n"Where _______ your parents born?"',
    options: ['were', 'is', 'from'],
    correctAnswer: 0,
    explanation: 'Plural subject "your parents" takes past tense "were".'
  },
  {
    id: 'dulsco-qb2-q16',
    section: 'GRAMMAR',
    cefrTier: 'A2',
    marks: 1,
    prompt: 'Complete the question:\n\n"Where _______ her father work?"',
    options: ['to', 'done', 'did'],
    correctAnswer: 2,
    explanation: 'Past simple question uses auxiliary "did".'
  },
  {
    id: 'dulsco-qb2-q17',
    section: 'GRAMMAR',
    cefrTier: 'A2',
    marks: 1,
    visualId: 'dialogue-glasses',
    prompt: 'Choose the best word to complete the shop conversation:',
    options: ['Caps', 'Glasses', 'Papers'],
    correctAnswer: 1,
    explanation: 'The customer is holding drinking glasses.'
  },
  {
    id: 'dulsco-qb2-q18',
    section: 'GRAMMAR',
    cefrTier: 'A2',
    marks: 1,
    visualId: 'dialogue-lamp',
    prompt: 'Choose the best word to complete the shop conversation:',
    options: ['Lamp', 'Bat', 'Table'],
    correctAnswer: 0,
    explanation: 'The shopkeeper is showing a lamp.'
  },
  {
    id: 'dulsco-qb2-q19',
    section: 'VOCABULARY',
    cefrTier: 'A2',
    marks: 1,
    visualId: 'sign-left',
    prompt: 'What does this road sign mean?',
    options: ['Turn left', 'Turn right', 'Go straight'],
    correctAnswer: 0,
    explanation: 'The arrow points to the left: Turn left.'
  },
  {
    id: 'dulsco-qb2-q20',
    section: 'VOCABULARY',
    cefrTier: 'A2',
    marks: 1,
    visualId: 'sign-straight',
    prompt: 'What does this road sign mean?',
    options: ['Turn left', 'Turn right', 'Go straight'],
    correctAnswer: 2,
    explanation: 'The arrow points straight ahead: Go straight.'
  },
  // --- SECTION 2: READING COMPREHENSION (10 MARKS = 5 x 2 MARKS) ---
  {
    id: 'dulsco-qb2-q21',
    section: 'READING',
    cefrTier: 'A2',
    marks: 2,
    caseStudyTitle: 'Section 2: Reading Comprehension — The New Bicycle',
    visualId: 'bicycle-red',
    passage: 'Sam has a new bicycle. It is bright red and shiny. It was a gift from his uncle. He hid it behind a bush to surprise him. When Sam looked behind the bush and saw the bicycle, he jumped for joy. It was just what he wanted; he gave his uncle a big hug. He loves his new bicycle and he loves his uncle.',
    prompt: 'What colour is the bicycle?',
    options: ['Green', 'Blue', 'Red'],
    correctAnswer: 2,
    explanation: 'The story states: "It is bright red and shiny."'
  },
  {
    id: 'dulsco-qb2-q22',
    section: 'READING',
    cefrTier: 'A2',
    marks: 2,
    caseStudyTitle: 'Section 2: Reading Comprehension — The New Bicycle',
    visualId: 'bicycle-red',
    passage: 'Sam has a new bicycle. It is bright red and shiny. It was a gift from his uncle. He hid it behind a bush to surprise him. When Sam looked behind the bush and saw the bicycle, he jumped for joy. It was just what he wanted; he gave his uncle a big hug. He loves his new bicycle and he loves his uncle.',
    prompt: 'Who was it a gift from?',
    options: ['Brother', 'Uncle', 'Father'],
    correctAnswer: 1,
    explanation: 'The story says: "It was a gift from his uncle."'
  },
  {
    id: 'dulsco-qb2-q23',
    section: 'READING',
    cefrTier: 'A2',
    marks: 2,
    caseStudyTitle: 'Section 2: Reading Comprehension — The New Bicycle',
    visualId: 'bicycle-red',
    passage: 'Sam has a new bicycle. It is bright red and shiny. It was a gift from his uncle. He hid it behind a bush to surprise him. When Sam looked behind the bush and saw the bicycle, he jumped for joy. It was just what he wanted; he gave his uncle a big hug. He loves his new bicycle and he loves his uncle.',
    prompt: 'What did Sam give his uncle?',
    options: ['a big hug', 'a big letter', 'a big kiss'],
    correctAnswer: 0,
    explanation: 'The story says: "he gave his uncle a big hug."'
  },
  {
    id: 'dulsco-qb2-q24',
    section: 'READING',
    cefrTier: 'A2',
    marks: 2,
    caseStudyTitle: 'Section 2: Reading Comprehension — The New Bicycle',
    visualId: 'bicycle-red',
    passage: 'Sam has a new bicycle. It is bright red and shiny. It was a gift from his uncle. He hid it behind a bush to surprise him. When Sam looked behind the bush and saw the bicycle, he jumped for joy. It was just what he wanted; he gave his uncle a big hug. He loves his new bicycle and he loves his uncle.',
    prompt: 'What did Sam do when he saw the bicycle?',
    options: ['Cried', 'Jumped of joy', 'Ran away'],
    correctAnswer: 1,
    explanation: 'The story says: "he jumped for joy."'
  },
  {
    id: 'dulsco-qb2-q25',
    section: 'READING',
    cefrTier: 'A2',
    marks: 2,
    caseStudyTitle: 'Section 2: Reading Comprehension — The New Bicycle',
    visualId: 'bicycle-red',
    passage: 'Sam has a new bicycle. It is bright red and shiny. It was a gift from his uncle. He hid it behind a bush to surprise him. When Sam looked behind the bush and saw the bicycle, he jumped for joy. It was just what he wanted; he gave his uncle a big hug. He loves his new bicycle and he loves his uncle.',
    prompt: 'Where was it hidden?',
    options: ['behind a car', 'behind a bush', 'behind a van'],
    correctAnswer: 1,
    explanation: 'The story says: "He hid it behind a bush to surprise him."'
  },
  // --- PART 3: INTERACTIVE PRACTICAL SITUATIONS & EVERYDAY LISTENING (20 MARKS = 10 x 2 MARKS) ---
  {
    id: 'dulsco-qb2-q26',
    section: 'VOCABULARY',
    cefrTier: 'A2',
    marks: 2,
    visualId: 'clock-645',
    prompt: 'Look at the clock. What time is it?',
    options: ["It's quarter past six", "It's half past six", "It's quarter to seven"],
    correctAnswer: 2,
    explanation: 'The minute hand is on 9 (45 minutes), which is 15 minutes before 7: Quarter to seven.'
  },
  {
    id: 'dulsco-qb2-q27',
    section: 'VOCABULARY',
    cefrTier: 'A2',
    marks: 2,
    visualId: 'sign-right',
    prompt: 'What does this blue road sign mean?',
    options: ['Turn left', 'Turn right', 'Go straight'],
    correctAnswer: 1,
    explanation: 'The white arrow turns to the right: Turn right.'
  },
  {
    id: 'dulsco-qb2-q28',
    section: 'VOCABULARY',
    cefrTier: 'A2',
    marks: 2,
    visualId: 'sign-no-smoking',
    prompt: 'Where you see this sign, what are you NOT allowed to do?',
    options: ['Park a car', 'Smoke', 'Take photos'],
    correctAnswer: 1,
    explanation: 'The red crossed circle over a cigarette means No Smoking.'
  },
  {
    id: 'dulsco-qb2-q29',
    section: 'GRAMMAR',
    cefrTier: 'A2',
    marks: 2,
    prompt: 'Choose the best sentence to ask for help politely:',
    options: ['Excuse me, can you help me?', 'Give me help fast.', 'Where you help?'],
    correctAnswer: 0,
    explanation: '"Excuse me, can you help me?" is polite and grammatically correct.'
  },
  {
    id: 'dulsco-qb2-q30',
    section: 'GRAMMAR',
    cefrTier: 'A2',
    marks: 2,
    prompt: 'A cap costs £7. You pay with a £10 note. How much change should you get?',
    options: ['£2', '£3', '£4'],
    correctAnswer: 1,
    explanation: '£10 − £7 = £3 change.'
  },
  {
    id: 'dulsco-qb2-q31',
    section: 'LISTENING',
    cefrTier: 'A2',
    marks: 2,
    audioUrl: '/audio/dulsco/dulsco-qb2-q31.mp3',
    audioScript: 'Attention passengers. Flight 204 to Dubai is now boarding at Gate 7.',
    prompt: 'Listen to the airport announcement. Which gate is boarding?',
    options: ['Gate 4', 'Gate 7', 'Gate 10'],
    correctAnswer: 1,
    explanation: 'Flight 204 is boarding at Gate 7.'
  },
  {
    id: 'dulsco-qb2-q32',
    section: 'LISTENING',
    cefrTier: 'A2',
    marks: 2,
    audioUrl: '/audio/dulsco/dulsco-qb2-q32.mp3',
    audioScript: 'Good afternoon! The pharmacy is next to the supermarket, just across from the post office.',
    prompt: 'Listen to the directions. What is the pharmacy next to?',
    options: ['The hospital', 'The supermarket', 'The train station'],
    correctAnswer: 1,
    explanation: 'The speaker says: "The pharmacy is next to the supermarket."'
  },
  {
    id: 'dulsco-qb2-q33',
    section: 'LISTENING',
    cefrTier: 'A2',
    marks: 2,
    audioUrl: '/audio/dulsco/dulsco-qb2-q33.mp3',
    audioScript: 'Hello, my name is Nimal. I start my morning shift at seven o clock and finish at three.',
    prompt: 'Listen to Nimal. What time does his shift start?',
    options: ['6:00', '7:00', '3:00'],
    correctAnswer: 1,
    explanation: 'Nimal says he starts his morning shift at 7:00.'
  },
  {
    id: 'dulsco-qb2-q34',
    section: 'LISTENING',
    cefrTier: 'A2',
    marks: 2,
    audioUrl: '/audio/dulsco/dulsco-qb2-q34.mp3',
    audioScript: 'Please put the clean towels inside the white cupboard in Room 12.',
    prompt: 'Listen to the instruction. Which room needs the clean towels?',
    options: ['Room 2', 'Room 12', 'Room 20'],
    correctAnswer: 1,
    explanation: 'The speaker says Room 12.'
  },
  {
    id: 'dulsco-qb2-q35',
    section: 'LISTENING',
    cefrTier: 'A2',
    marks: 2,
    audioUrl: '/audio/dulsco/dulsco-qb2-q35.mp3',
    audioScript: 'This green bag costs twenty-five pounds, and the black shoes cost thirty pounds.',
    prompt: 'Listen to the shop assistant. How much does the green bag cost?',
    options: ['£20', '£25', '£30'],
    correctAnswer: 1,
    explanation: 'The green bag costs £25 (twenty-five pounds).'
  }
];

export function isDulscoTrack(track?: string): boolean {
  if (!track) return false;
  const upper = track.toUpperCase();
  return upper === 'DULSCO_L2' || upper === 'DULSCO_L2_QB1' || upper === 'DULSCO_L2_QB2' || upper.includes('DULSCO');
}

export function resolveDulscoBank(track?: string, token?: string): 'QB1' | 'QB2' {
  const upper = (track || '').toUpperCase();
  if (upper === 'DULSCO_L2_QB1' || upper.includes('QB1')) return 'QB1';
  if (upper === 'DULSCO_L2_QB2' || upper.includes('QB2')) return 'QB2';
  // Deterministic assignment based on token hash so candidates get a balanced mix of QB1 & QB2
  if (token) {
    let sum = 0;
    for (let i = 0; i < token.length; i++) sum += token.charCodeAt(i);
    return sum % 2 === 0 ? 'QB1' : 'QB2';
  }
  return 'QB1';
}

export function getDulscoWritingTopics(track?: string, token?: string): WritingTopic[] {
  return resolveDulscoBank(track, token) === 'QB2'
    ? DULSCO_QB2_WRITING_TOPICS
    : DULSCO_QB1_WRITING_TOPICS;
}

export function formatTrackLabel(track?: string): string {
  const upper = (track || 'GENERAL').toUpperCase();
  if (upper === 'DULSCO_L2_QB1') return 'DULSCO English Level 2 (QB1)';
  if (upper === 'DULSCO_L2_QB2') return 'DULSCO English Level 2 (QB2)';
  if (upper === 'DULSCO_L2' || upper.includes('DULSCO')) return 'DULSCO English Level 2';
  if (upper === 'HOSPITALITY') return 'Hotel & Caregiving';
  if (upper === 'INDUSTRIAL') return 'Construction & Industry';
  if (upper === 'HEALTHCARE') return 'Healthcare & Caregiving';
  if (upper === 'DRIVING') return 'Transport & Driving';
  if (upper === 'AGRICULTURE') return 'Agriculture & Farming';
  if (upper === 'GENERAL') return 'General Workplace English';
  return track || 'General Workplace English';
}
