import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { LeadSubmission } from '../lib/supabase';
import type { EmployerInquiry } from '../hooks/useEmployerInquiries';
import { getAgencyConfig } from './agencyConfig';
import { normalizeLeadSource } from './trafficTracker';
import { cleanText, cleanDistrict, formatPhone, escapeCSV } from './exportUtils';

const PRIMARY: [number, number, number] = [15, 23, 42];
const ACCENT: [number, number, number] = [30, 64, 175];

type DocWithAutoTable = jsPDF & { lastAutoTable: { finalY: number } };

function addHeader(doc: jsPDF, title: string) {
  const config = getAgencyConfig();
  doc.setFillColor(PRIMARY[0], PRIMARY[1], PRIMARY[2]);
  doc.rect(0, 0, 210, 40, 'F');
  doc.setFillColor(ACCENT[0], ACCENT[1], ACCENT[2]);
  doc.rect(0, 40, 210, 2, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  doc.text(config.name.toUpperCase(), 15, 18);

  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(200, 200, 200);
  doc.text(`GOVERNMENT LICENSED FOREIGN EMPLOYMENT AGENCY (${config.license})`, 15, 24);

  doc.setFontSize(13);
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.text(title, 15, 34);

  doc.setFontSize(8);
  doc.setTextColor(200, 200, 200);
  doc.text(`Generated: ${new Date().toLocaleDateString()} at ${new Date().toLocaleTimeString()}`, 145, 34);
}

function addFooter(doc: jsPDF, pageNum: number, totalPages: number) {
  const config = getAgencyConfig();
  const h = doc.internal.pageSize.height;
  doc.setFillColor(PRIMARY[0], PRIMARY[1], PRIMARY[2]);
  doc.rect(0, h - 16, 210, 16, 'F');
  doc.setFontSize(7);
  doc.setTextColor(180, 180, 180);
  doc.text(`CONFIDENTIAL: Official database export. ${config.name} (${config.license}).`, 15, h - 6);
  doc.setTextColor(255, 255, 255);
  doc.text(`Page ${pageNum} of ${totalPages}`, 185, h - 6);
}

// Bulk Candidate Report
export function generateBulkCandidateReport(leads: LeadSubmission[]) {
  const doc = new jsPDF();
  addHeader(doc, `CANDIDATE DATABASE REPORT (${leads.length} Records)`);

  const tableData = leads.map(l => {
    const cleanDist = cleanDistrict(l.city || l.district);
    const norm = normalizeLeadSource(l);
    const source = norm.platform === 'Other' && norm.platformName ? norm.platformName : norm.platform;
    return [
      `#${l.id}`,
      cleanText(`${(l.first_name || '').trim()} ${(l.last_name || '').trim()}`, '—'),
      cleanText(l.gender, '—'),
      formatPhone(l.phone),
      cleanText(l.job_category, 'General'),
      cleanDist,
      source,
      l.has_passport ? 'Yes' : 'No',
      l.status || 'New'
    ];
  });

  autoTable(doc, {
    startY: 48,
    head: [['Ref #', 'Candidate Name', 'Gender', 'Contact Phone', 'Job Role', 'District', 'Lead Source', 'Passport', 'Status']],
    body: tableData,
    theme: 'grid',
    headStyles: { fillColor: PRIMARY, textColor: 255, fontSize: 7, fontStyle: 'bold' },
    styles: { fontSize: 7, cellPadding: 2.2 },
    columnStyles: {
      0: { cellWidth: 14 },
      1: { cellWidth: 32 },
      7: { halign: 'center', cellWidth: 16 },
      8: { cellWidth: 20 }
    },
    didDrawPage: (data) => {
      if (data.pageNumber > 1) {
        addHeader(doc, 'CANDIDATE DATABASE REPORT (cont.)');
      }
    }
  });

  // Stats summary on last page
  const finalY = (doc as DocWithAutoTable).lastAutoTable.finalY + 12;
  const passportCount = leads.filter(l => l.has_passport).length;
  const expCount = leads.filter(l => l.has_experience).length;

  doc.setFontSize(10);
  doc.setTextColor(PRIMARY[0], PRIMARY[1], PRIMARY[2]);
  doc.setFont('helvetica', 'bold');
  doc.text('Summary Statistics', 15, finalY);

  autoTable(doc, {
    startY: finalY + 4,
    margin: { left: 15, right: 100 },
    theme: 'plain',
    styles: { fontSize: 8 },
    body: [
      ['Total Candidates', String(leads.length)],
      ['With Valid Passport', `${passportCount} (${leads.length > 0 ? Math.round((passportCount / leads.length) * 100) : 0}%)`],
      ['With Work Experience', `${expCount} (${leads.length > 0 ? Math.round((expCount / leads.length) * 100) : 0}%)`],
      ['New Applications', String(leads.filter(l => l.status === 'New').length)],
      ['Shortlisted', String(leads.filter(l => l.status === 'Shortlisted').length)],
      ['Hired / Placed', String(leads.filter(l => l.status === 'Hired').length)],
    ],
    columnStyles: {
      0: { fontStyle: 'bold', textColor: [100, 116, 139] },
    }
  });

  const totalPages = doc.internal.pages.length - 1;
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    addFooter(doc, i, totalPages);
  }

  doc.save(`Suhara_Candidates_Report_${new Date().toISOString().split('T')[0]}.pdf`);
}

// Employer Inquiry Report
export function generateEmployerReport(employers: EmployerInquiry[]) {
  const doc = new jsPDF();
  addHeader(doc, `EMPLOYER INQUIRIES REPORT (${employers.length} Records)`);

  const tableData = employers.map(e => [
    e.company,
    `${e.firstName} ${e.lastName}`,
    e.email,
    e.phone || '—',
    e.enquiryType === 'hire' ? 'Staffing' : e.enquiryType === 'partnership' ? 'Partnership' : 'General',
    e.status,
    new Date(e.date || e.created_at || Date.now()).toLocaleDateString()
  ]);

  autoTable(doc, {
    startY: 48,
    head: [['Company', 'Contact', 'Email', 'Phone', 'Type', 'Status', 'Date']],
    body: tableData,
    theme: 'grid',
    headStyles: { fillColor: [30, 64, 175], textColor: 255, fontSize: 7, fontStyle: 'bold' },
    styles: { fontSize: 7, cellPadding: 2.5 },
    columnStyles: {
      0: { cellWidth: 35, fontStyle: 'bold' },
      2: { cellWidth: 40 }
    }
  });

  const totalPages = doc.internal.pages.length - 1;
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    addFooter(doc, i, totalPages);
  }

  doc.save(`Suhara_Employers_Report_${new Date().toISOString().split('T')[0]}.pdf`);
}

// Employer CSV Export
export function exportEmployersToCSV(employers: EmployerInquiry[]) {
  if (employers.length === 0) return;

  const headers = [
    'Company Name',
    'Contact Person',
    'Email Address',
    'Contact Number',
    'Inquiry Type',
    'Message / Requirements',
    'Status',
    'Date Received'
  ];

  const rows = employers.map(e => {
    const contactName = cleanText(`${(e.firstName || '').trim()} ${(e.lastName || '').trim()}`, '—');
    const cleanPhone = formatPhone(e.phone);
    const cleanMsg = cleanText(e.message, '—');
    const inquiryLabel = e.enquiryType === 'hire' 
      ? 'Staffing / Recruitment' 
      : e.enquiryType === 'partnership' 
        ? 'Business Partnership' 
        : 'General Inquiry';
    const dateFormatted = e.date 
      ? new Date(e.date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) 
      : '—';

    return [
      escapeCSV(cleanText(e.company, '—')),
      escapeCSV(contactName),
      escapeCSV(cleanText(e.email, '—')),
      escapeCSV(cleanPhone),
      escapeCSV(inquiryLabel),
      escapeCSV(cleanMsg),
      escapeCSV(cleanText(e.status, 'New')),
      escapeCSV(dateFormatted)
    ];
  });

  const csvContent = [headers.map(h => escapeCSV(h)).join(','), ...rows.map(r => r.join(','))].join('\r\n');
  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `Suhara_Employer_Inquiries_${new Date().toISOString().split('T')[0]}.csv`);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
