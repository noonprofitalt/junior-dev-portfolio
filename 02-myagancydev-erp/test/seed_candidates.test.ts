import { test, expect } from 'vitest';
import { CandidateService } from '../services/candidateService';
import { WorkflowStage, StageStatus, Country } from '../types';

const firstNames = ['John', 'Jane', 'Michael', 'Emma', 'David', 'Sarah', 'James', 'Emily', 'Robert', 'Olivia', 'William', 'Sophia', 'Joseph', 'Isabella', 'Charles', 'Mia', 'Thomas', 'Charlotte', 'Daniel', 'Amelia'];
const lastNames = ['Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis', 'Rodriguez', 'Martinez', 'Hernandez', 'Lopez', 'Gonzalez', 'Wilson', 'Anderson', 'Thomas', 'Taylor', 'Moore', 'Jackson', 'Martin'];

const stages = Object.values(WorkflowStage);
const stageStatuses = Object.values(StageStatus);
const countries = Object.values(Country);

const getRandomItem = <T>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];

const generatePhone = () => `+947${Math.floor(Math.random() * 90000000) + 10000000}`;
const generateNIC = () => `${Math.floor(Math.random() * 900000000) + 100000000}V`;

const jobRoles = ['Software Engineer', 'Construction Worker', 'Nurse', 'Cleaner', 'Driver', 'Electrician', 'Plumber', 'Chef', 'Waitress', 'Security Guard'];

test('Seed 30 Test Candidates', async () => {
    console.log('Seeding 30 test candidates...');
    let successCount = 0;

    for (let i = 0; i < 30; i++) {
        const firstName = getRandomItem(firstNames);
        const lastName = getRandomItem(lastNames);
        const fullName = `${firstName} ${lastName}`;
        const stage = getRandomItem(stages);
        const role = getRandomItem(jobRoles);
        
        try {
            const candidate = await CandidateService.createCandidate({
                name: fullName,
                firstName: firstName,
                surname: lastName,
                email: `${firstName.toLowerCase()}.${lastName.toLowerCase()}${i}@example.com`,
                phone: generatePhone(),
                nic: generateNIC(),
                dob: `19${Math.floor(Math.random() * 30) + 70}-0${Math.floor(Math.random() * 9) + 1}-1${Math.floor(Math.random() * 9)}`,
                gender: Math.random() > 0.5 ? 'Male' : 'Female',
                stage: stage,
                stageStatus: getRandomItem(stageStatuses),
                professionalProfile: {
                    jobRoles: [role],
                    experienceYears: Math.floor(Math.random() * 10) + 1,
                    skills: ['Communication', 'Teamwork', role],
                    education: []
                },
                preferredCountries: [getRandomItem(countries), getRandomItem(countries)],
                profileCompletionStatus: 'COMPLETE' as any,
                profileCompletionPercentage: Math.floor(Math.random() * 50) + 50,
                registrationSource: 'FULL_FORM' as any
            });

            if (candidate) {
                console.log(`Created [${i + 1}/30]: ${candidate.name} - ${candidate.stage}`);
                successCount++;

                if (Math.random() > 0.5 && [WorkflowStage.APPLIED, WorkflowStage.VERIFIED, WorkflowStage.OFFER_RECEIVED].includes(stage)) {
                    await CandidateService.addComment(candidate.id, 'System API', 'Candidate successfully onboarded through bulk seed script.', true);
                }
            }
        } catch (error) {
            console.error(`Failed to create candidate ${i + 1}:`, error);
        }
    }
    
    console.log(`\nSeed completed! Successfully added ${successCount} candidates.`);
    expect(successCount).toBeGreaterThan(0);
}, 60000); // 60s timeout
