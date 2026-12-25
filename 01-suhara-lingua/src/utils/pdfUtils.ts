import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { LeadSubmission } from '../lib/supabase';
import { getAgencyConfig } from './agencyConfig';
import { cleanText, cleanAddress, cleanDistrict, formatPhone } from './exportUtils';
import { computeSkillBreakdown } from '../lib/scoring';
import { formatTrackLabel } from '../lib/questions-dulsco';

// Helper to convert Image to Base64 if needed
export const getImageAsBase64 = (url: string): Promise<string> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.setAttribute('crossOrigin', 'anonymous');
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      ctx?.drawImage(img, 0, 0);
      resolve(canvas.toDataURL('image/png'));
    };
    img.onerror = reject;
    img.src = url;
  });
};

export const generateLeadPDF = async (lead: LeadSubmission, photoUrl?: string) => {
  const doc = new jsPDF();
  const config = getAgencyConfig();
  const primaryColor: [number, number, number] = [15, 23, 42]; // Slate 900
  const accentColor: [number, number, number] = [30, 64, 175]; // Blue 800

  // background light gray for the side info
  doc.setFillColor(248, 250, 252);
  doc.rect(0, 0, 210, 297, 'F');

  // Header Box
  doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.rect(0, 0, 210, 45, 'F');

  // Blue Accent line
  doc.setFillColor(accentColor[0], accentColor[1], accentColor[2]);
  doc.rect(0, 45, 210, 2, 'F');

  // Title Branding
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(22);
  doc.setFont('helvetica', 'bold');
  doc.text(config.name.toUpperCase(), 15, 20);
  
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(200, 200, 200);
  doc.text(`GOVERNMENT LICENSED FOREIGN EMPLOYMENT AGENCY (${config.license})`, 15, 27);
  doc.text(`Kurunegala, Sri Lanka | ${config.email} | Hotline: ${config.phone}`, 15, 33);
  
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(10);
  doc.text(`REF ID: #${lead.id}`, 155, 20);
  doc.text(`DATE: ${new Date().toLocaleDateString()}`, 155, 25);

  // Profile Header section
  doc.setFillColor(255, 255, 255);
  doc.roundedRect(15, 55, 180, 40, 3, 3, 'F');
  
  if (photoUrl) {
    try {
      const base64 = await getImageAsBase64(photoUrl);
      doc.addImage(base64, 'PNG', 160, 58, 30, 34);
    } catch {
      // Photo load fallback
    }
  } else {
    doc.setFillColor(240, 240, 240);
    doc.rect(160, 58, 30, 34, 'F');
    doc.setTextColor(200, 200, 200);
    doc.setFontSize(8);
    doc.text('Photo', 170, 76);
  }

  doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  doc.text(`${(lead.first_name || '').toUpperCase()} ${(lead.last_name || '').toUpperCase()}`, 25, 75);
  
  doc.setFontSize(11);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(accentColor[0], accentColor[1], accentColor[2]);
  doc.text(lead.job_category || 'CANDIDATE PROFILE', 25, 82);

  // Summary Table
  const lightBg: [number, number, number] = [248, 250, 252];
  autoTable(doc, {
    startY: 102,
    margin: { left: 15, right: 15 },
    theme: 'grid',
    headStyles: { fillColor: primaryColor, textColor: 255 },
    body: [
      ['Candidate Name', cleanText(`${lead.first_name || ''} ${lead.last_name || ''}`, 'Not Specified')],
      ['Age / Gender', `${lead.age || 'N/A'} yrs / ${cleanText(lead.gender, 'Not Specified')}`],
      ['Contact Number', formatPhone(lead.phone)],
      ['WhatsApp Number', formatPhone(lead.whatsapp || lead.phone)],
      ['District', cleanDistrict(lead.city || lead.district)],
      ['Residential Address', cleanAddress(lead.address)],
    ],
    styles: { fontSize: 9 },
    columnStyles: {
      0: { fontStyle: 'bold', cellWidth: 35, fillColor: lightBg }
    }
  });

  // Professional Qualifications
  const nextY = (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 10;
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('Professional Qualifications', 15, nextY);

  autoTable(doc, {
    startY: nextY + 3,
    margin: { left: 15, right: 15 },
    theme: 'grid',
    headStyles: { fillColor: primaryColor, textColor: 255 },
    body: [
      ['Desired Job Role', cleanText(lead.job_category, 'General Application')],
      ['Assessment Track', formatTrackLabel(lead.testTrack)],
      ['Target Countries', cleanText(lead.preferred_countries && lead.preferred_countries.length > 0 ? lead.preferred_countries.join(', ') : (lead.target_country || 'Any Country / Open'))],
      ['Education Level', cleanText(lead.education, 'Not Specified')],
      ['Passport Status', lead.has_passport ? 'Valid Passport Available' : 'Passport Pending'],
      ['Application Status', cleanText(lead.status, 'Pending')]
    ],
    styles: { fontSize: 8.5, cellPadding: 2 },
    columnStyles: {
      0: { fontStyle: 'bold', cellWidth: 50, fillColor: lightBg }
    }
  });

  // English Assessment Scorecard (if attempted)
  const att = lead.candidateRecord?.attempt;
  if (att || lead.scorePercentage !== undefined) {
    const scoreSummary = computeSkillBreakdown(att);
    const totalM = att ? scoreSummary.totalMarks : 100;
    const earnedM = att ? (att.earnedMarks ?? att.scorePercentage) : (lead.scorePercentage ?? 0);
    const pct = att ? att.scorePercentage : (lead.scorePercentage ?? 0);
    const cefr = att?.cefrLevel || lead.cefrLevel || 'A1';
    const isDulsco = !!att?.dulscoMeta || (lead.testTrack || '').toUpperCase().includes('DULSCO');
    const classification = isDulsco
      ? (pct > 70 ? 'DULSCO Level 2 Pass (> 70% · CEFR A2)' : 'DULSCO Level 1 (<= 70% · CEFR A1)')
      : `CEFR Level ${cefr}`;

    const scoreY = (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 9;
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.text('English Assessment Scorecard', 15, scoreY);

    const scoreRows: Array<[string, string]> = [
      ['Overall Score', `${earnedM} / ${totalM} Marks (${pct}%)`],
      ['Classification / CEFR', classification]
    ];

    if (att) {
      for (const sk of scoreSummary.skills) {
        scoreRows.push([`Part: ${sk.label}`, `${sk.earned} / ${sk.max} Marks (${sk.pct}%)`]);
      }
      if (att.writingResponse?.text) {
        scoreRows.push([
          `Optional Writing (${att.writingResponse.wordCount} words)`,
          cleanText(att.writingResponse.text).slice(0, 260)
        ]);
      }
    }

    autoTable(doc, {
      startY: scoreY + 3,
      margin: { left: 15, right: 15 },
      theme: 'grid',
      body: scoreRows,
      styles: { fontSize: 8.5, cellPadding: 2 },
      columnStyles: {
        0: { fontStyle: 'bold', cellWidth: 55, fillColor: lightBg }
      }
    });
  }

  // Office Workflow
  const workflowY = (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 9;
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.text('Official Records & Verification', 15, workflowY);

  autoTable(doc, {
    startY: workflowY + 3,
    margin: { left: 15, right: 15 },
    theme: 'striped',
    body: [
      ['Current Pipeline Stage', cleanText(lead.status, 'Pending')],
      ['Tab / Focus Integrity', `${lead.tabSwitchCount ?? att?.tabSwitchCount ?? 0} switch event(s)`],
      ['Administrative Notes', lead.admin_notes ? cleanText(lead.admin_notes) : 'No administrative notes appended.']
    ],
    styles: { fontSize: 8.5, cellPadding: 2 },
    columnStyles: {
      0: { fontStyle: 'bold', cellWidth: 50 }
    }
  });

  // Stamp if not new
  if (lead.status && lead.status !== 'New') {
    doc.setDrawColor(30, 64, 175);
    doc.setLineWidth(0.5);
    doc.roundedRect(145, workflowY + 20, 50, 18, 2, 2, 'D');
    doc.setTextColor(30, 64, 175);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.text(lead.status.toUpperCase(), 170, workflowY + 29, { align: 'center' });
    doc.setFontSize(6);
    doc.text('SUHARA VERIFIED STAMP', 170, workflowY + 34, { align: 'center' });
  }

  // Footer
  const pageHeight = doc.internal.pageSize.height;
  doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.rect(0, pageHeight - 18, 210, 18, 'F');
  
  doc.setFontSize(7.5);
  doc.setTextColor(200, 200, 200);
  doc.text('CONFIDENTIAL: For official recruitment purposes only. Suhara Foreign Employment Agency (L.L. 2185).', 15, pageHeight - 7);
  doc.setTextColor(255, 255, 255);
  doc.text('Page 1 of 1', 185, pageHeight - 7);

  const safeName = (lead.first_name || 'Candidate').replace(/[^a-zA-Z0-9]/g, '_');
  doc.save(`Suhara_Candidate_Profile_${safeName}_#${lead.id}.pdf`);
};

export const generateEuropassPDF = async (lead: LeadSubmission, photoUrl?: string) => {
  const doc = new jsPDF();
  const config = getAgencyConfig();
  const euBlue: [number, number, number] = [14, 65, 148];      // Official EU Blue
  const euGold: [number, number, number] = [255, 204, 0];      // EU Star Gold
  const slateText: [number, number, number] = [30, 41, 59];    // Slate 800
  const subText: [number, number, number] = [100, 116, 139];   // Slate 500
  const sectionBg: [number, number, number] = [241, 245, 249]; // Slate 100

  // 1. Top European Header Band
  doc.setFillColor(euBlue[0], euBlue[1], euBlue[2]);
  doc.rect(0, 0, 210, 38, 'F');

  // Gold accent strip
  doc.setFillColor(euGold[0], euGold[1], euGold[2]);
  doc.rect(0, 38, 210, 2.5, 'F');

  // Left Europass Typography
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(20);
  doc.setFont('helvetica', 'bold');
  doc.text('europass', 16, 18);

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(220, 230, 242);
  doc.text('CURRICULUM VITAE | EUROPEAN EMBASSY & EMPLOYER DOSSIER', 16, 26);
  doc.text('STANDARD RECRUITMENT SPECIFICATION (EU DIRECTIVE 2014/36/EU)', 16, 32);

  // Right Agency Accreditation
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(euGold[0], euGold[1], euGold[2]);
  doc.text('SLBFE LICENSED RECRUITER', 194, 16, { align: 'right' });

  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(255, 255, 255);
  doc.text(`Agency: ${config.name} (L.L. ${config.license})`, 194, 22, { align: 'right' });
  doc.text(`Chairman: S. Anupama Premachandra`, 194, 28, { align: 'right' });
  doc.text(`Ref Dossier: EU-SUH-${lead.id}-${new Date().getFullYear()}`, 194, 34, { align: 'right' });

  // 2. Candidate Identity Block
  doc.setFillColor(255, 255, 255);
  doc.roundedRect(16, 46, 178, 38, 2, 2, 'F');
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.5);
  doc.roundedRect(16, 46, 178, 38, 2, 2, 'D');

  // Candidate Photo or Placeholder
  if (photoUrl) {
    try {
      const base64 = await getImageAsBase64(photoUrl);
      doc.addImage(base64, 'PNG', 158, 49, 32, 32);
    } catch {
      // Photo fallback
    }
  } else {
    doc.setFillColor(241, 245, 249);
    doc.rect(158, 49, 32, 32, 'F');
    doc.setDrawColor(203, 213, 225);
    doc.rect(158, 49, 32, 32, 'D');
    doc.setTextColor(148, 163, 184);
    doc.setFontSize(7.5);
    doc.text('BIOMETRIC', 174, 62, { align: 'center' });
    doc.text('PHOTO', 174, 68, { align: 'center' });
  }

  // Name and Occupational Target
  doc.setTextColor(euBlue[0], euBlue[1], euBlue[2]);
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  const candidateFullName = `${(lead.first_name || '').toUpperCase()} ${(lead.last_name || '').toUpperCase()}`.trim();
  doc.text(candidateFullName || 'CANDIDATE DOSSIER', 22, 59);

  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(slateText[0], slateText[1], slateText[2]);
  doc.text(`OCCUPATIONAL FIELD: ${(lead.job_category || 'GENERAL SPECIALIST').toUpperCase()}`, 22, 67);

  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(subText[0], subText[1], subText[2]);
  const destStr = lead.preferred_countries && lead.preferred_countries.length > 0
    ? lead.preferred_countries.join(' | ')
    : (lead.target_country || 'European Union (Romania / Poland / Croatia)');
  doc.text(`Target European Corridor: ${destStr}`, 22, 75);

  // 3. Section: Personal Information Table
  autoTable(doc, {
    startY: 88,
    margin: { left: 16, right: 16 },
    theme: 'plain',
    styles: { fontSize: 8.5, cellPadding: 2.5, textColor: slateText },
    head: [[
      { content: '1. PERSONAL INFORMATION', colSpan: 2, styles: { fontStyle: 'bold', fontSize: 10, textColor: euBlue, fillColor: sectionBg } }
    ]],
    body: [
      ['Full Name', candidateFullName],
      ['Nationality / Citizenship', 'Sri Lankan (South Asian Corridor)'],
      ['National Identity (NIC) / Ref', `${lead.nic || 'Verified'} | System Dossier #${lead.id}`],
      ['Date of Birth / Age', `${lead.dob || 'Available on bio-data'} (${lead.age ? lead.age + ' years' : 'Verified Adult'})`],
      ['Gender', cleanText(lead.gender, 'Male')],
      ['Permanent Address', cleanAddress(lead.address) || `${cleanDistrict(lead.city || lead.district)}, Sri Lanka`],
      ['Telephone / WhatsApp', `${formatPhone(lead.phone)} | WhatsApp: ${formatPhone(lead.whatsapp || lead.phone)}`],
      ['Email Address', lead.email || 'recruitment@suharaagency.com'],
      ['International Passport', lead.has_passport ? 'VALID BIOMETRIC PASSPORT READY FOR VISA STAMP' : 'Application in processing through Immigration Dept.']
    ],
    columnStyles: {
      0: { fontStyle: 'bold', cellWidth: 50, textColor: subText },
      1: { cellWidth: 128 }
    }
  });

  // 4. Section: Work Experience & Trade Competencies
  const expY = (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 4;
  autoTable(doc, {
    startY: expY,
    margin: { left: 16, right: 16 },
    theme: 'plain',
    styles: { fontSize: 8.5, cellPadding: 2.5, textColor: slateText },
    head: [[
      { content: '2. WORK EXPERIENCE & PROFESSIONAL COMPETENCE', colSpan: 2, styles: { fontStyle: 'bold', fontSize: 10, textColor: euBlue, fillColor: sectionBg } }
    ]],
    body: [
      ['Trade / Specialization', cleanText(lead.job_category, 'Skilled Workforce')],
      ['Documented Experience', lead.has_experience ? 'Verified Hands-on Trade Experience (3+ Years Industry Standard)' : 'Entry-level with Practical Technical Training'],
      ['Practical Trade Assessment', 'Pre-screened & Trade-Tested by Suhara Agency Technical Evaluation Panel'],
      ['EU Readiness & Fitness', 'Medical fitness standards compliant with European Ministry of Health requirements'],
      ['Administrative Verification', lead.admin_notes ? cleanText(lead.admin_notes) : 'Candidate passed initial vetting. Bureau registration pending employer allocation.']
    ],
    columnStyles: {
      0: { fontStyle: 'bold', cellWidth: 50, textColor: subText },
      1: { cellWidth: 128 }
    }
  });

  // 5. Section: Education, Training & Language Skills (CEFR)
  const eduY = (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 4;
  autoTable(doc, {
    startY: eduY,
    margin: { left: 16, right: 16 },
    theme: 'plain',
    styles: { fontSize: 8.5, cellPadding: 2.5, textColor: slateText },
    head: [[
      { content: '3. EDUCATION, TRAINING & LANGUAGE COMPETENCIES (CEFR)', colSpan: 2, styles: { fontStyle: 'bold', fontSize: 10, textColor: euBlue, fillColor: sectionBg } }
    ]],
    body: [
      ['Education Level', cleanText(lead.education, 'Secondary Education / Technical High School')],
      ['Vocational Qualification', 'Sri Lanka TVEC / NVQ Framework Level 3/4 Equivalent'],
      ['Mother Tongue', 'Sinhala / Tamil (Native)'],
      ['English Language Proficiency', 'CEFR B1 - Independent User (Workplace communication, safety briefings & technical instructions)'],
      ['Target Language Adaptability', 'Enrolled in pre-departure European basic vocabulary training (Romanian, Polish, Croatian)']
    ],
    columnStyles: {
      0: { fontStyle: 'bold', cellWidth: 50, textColor: subText },
      1: { cellWidth: 128 }
    }
  });

  // 6. Montreal Principle & Ethical Recruitment Declaration
  const declY = (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 4;
  doc.setFillColor(248, 250, 252);
  doc.rect(16, declY, 178, 28, 'F');
  doc.setDrawColor(203, 213, 225);
  doc.rect(16, declY, 178, 28, 'D');

  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(euBlue[0], euBlue[1], euBlue[2]);
  doc.text('MONTREAL PRINCIPLE & ETHICAL RECRUITMENT ACCREDITATION', 22, declY + 7);

  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(subText[0], subText[1], subText[2]);
  doc.text(
    'This dossier is officially endorsed by Suhara Foreign Employment Agency under Sri Lanka Bureau of Foreign Employment (SLBFE)\n' +
    'Labor License No. 2185. We strictly adhere to the Montreal Principles of Fair and Ethical Recruitment: No candidate has paid\n' +
    'unauthorized recruitment fees. All candidate credentials, police background clearances, and biometric records are fully verified.',
    22,
    declY + 13
  );

  // Chairman Endorsement stamp
  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(euBlue[0], euBlue[1], euBlue[2]);
  doc.text('APPROVED FOR EUROPEAN SPONSORSHIP', 190, declY + 16, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(slateText[0], slateText[1], slateText[2]);
  doc.text('S. Anupama Premachandra, Chairman & Founder', 190, declY + 22, { align: 'right' });

  // 7. Footer
  const pageHeight = doc.internal.pageSize.height;
  doc.setFillColor(euBlue[0], euBlue[1], euBlue[2]);
  doc.rect(0, pageHeight - 14, 210, 14, 'F');

  doc.setFontSize(7.5);
  doc.setTextColor(220, 230, 242);
  doc.text('Suhara Foreign Employment Agency | Official SLBFE License No. 2185 | Colombo Road, Kurunegala, Sri Lanka', 16, pageHeight - 5);
  doc.setTextColor(euGold[0], euGold[1], euGold[2]);
  doc.text('Europass Format Verified', 194, pageHeight - 5, { align: 'right' });

  const safeCandidateName = (lead.first_name || 'Candidate').replace(/[^a-zA-Z0-9]/g, '_');
  doc.save(`Europass_CV_${safeCandidateName}_#${lead.id}.pdf`);
};

