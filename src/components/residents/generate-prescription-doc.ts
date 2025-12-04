
import { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, BorderStyle, HeadingLevel, AlignmentType } from "docx";
import { saveAs } from "file-saver";
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import type { Resident, User, EvolutionNote, Center } from "@/lib/types";

// We keep a separate, more detailed age calculation for the document.
const calculatePreciseAge = (birthDate: string): string => {
   if (!birthDate || !/^\d{4}-\d{2}-\d{2}/.test(birthDate)) {
    return 'N/A';
  }
  try {
    const today = new Date();
    const birthDateObj = new Date(birthDate);

    const todayUTC = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()));
    const birthDateUTC = new Date(Date.UTC(birthDateObj.getUTCFullYear(), birthDateObj.getUTCMonth(), birthDateObj.getUTCDate() + 1));
    
    if (isNaN(birthDateUTC.getTime())) {
       return 'Fecha inválida';
    }

    let years = todayUTC.getUTCFullYear() - birthDateUTC.getUTCFullYear();
    let months = todayUTC.getUTCMonth() - birthDateUTC.getUTCMonth();
    let days = todayUTC.getUTCDate() - birthDateUTC.getUTCDate();

    if (days < 0) {
      months--;
      const prevMonth = new Date(todayUTC.getUTCFullYear(), todayUTC.getUTCMonth(), 0);
      days += prevMonth.getDate();
    }
    if (months < 0) {
      years--;
      months += 12;
    }

    return `${years} años, ${months} meses y ${days} días`;
  } catch (error) {
    return 'N/A';
  }
}

export const generatePrescriptionDoc = async (resident: Resident, doctor: User, note: EvolutionNote, center: Center | null) => {
    
    const ageText = calculatePreciseAge(resident.personalInfo.birthDate);
    const centerName = center?.name || 'Centro de Asilo';

    const createSection = (title: string, content: string | undefined): Paragraph[] => {
        const paragraphs = [];
        paragraphs.push(new Paragraph({
            children: [new TextRun({ text: title, bold: true, allCaps: true, size: 22 })], // 11pt
            spacing: { before: 200, after: 100 }
        }));
        const contentLines = (content || 'No especificado.').split('\n');
        contentLines.forEach(line => {
            paragraphs.push(new Paragraph({
                children: [new TextRun({ text: line, size: 20 })], // 10pt
                spacing: { after: 80 }
            }));
        });
        return paragraphs;
    }
    
    const doc = new Document({
        sections: [{
            children: [
                new Table({
                    width: { size: 100, type: WidthType.PERCENTAGE },
                    borders: {
                        top: { style: BorderStyle.NONE }, bottom: { style: BorderStyle.NONE },
                        left: { style: BorderStyle.NONE }, right: { style: BorderStyle.NONE },
                        insideHorizontal: { style: BorderStyle.NONE }, insideVertical: { style: BorderStyle.NONE },
                    },
                    rows: [
                        new TableRow({
                            children: [
                                new TableCell({
                                    children: [
                                        new Paragraph({ text: `Médico tratante: ${centerName}`, style: "header" }),
                                        new Paragraph({ text: `Cédula: ${doctor.cedula || '00000'}`, style: "header" }),
                                        new Paragraph({ text: `Especialidad: ${doctor.specialty || 'Geriatría'}`, style: "header" }),
                                    ],
                                    width: { size: 50, type: WidthType.PERCENTAGE },
                                }),
                                new TableCell({
                                    children: [
                                        new Paragraph({ text: `Paciente: ${resident.personalInfo.name} ${resident.personalInfo.lastName}`, alignment: AlignmentType.RIGHT, style: "header" }),
                                        new Paragraph({ text: `Expediente: ${resident.id}`, alignment: AlignmentType.RIGHT, style: "header" }),
                                        new Paragraph({ text: `Edad: ${ageText}`, alignment: AlignmentType.RIGHT, style: "header" }),
                                    ],
                                     width: { size: 50, type: WidthType.PERCENTAGE },
                                }),
                            ],
                        }),
                    ],
                }),
                new Paragraph({
                    text: 'Nota de evolución',
                    heading: HeadingLevel.HEADING_1,
                    alignment: AlignmentType.CENTER,
                    spacing: { before: 300, after: 300 },
                }),
                ...createSection('SUBJETIVO', note.subjetivo),
                ...createSection('OBJETIVO', note.objetivo),
                ...createSection('DIAGNÓSTICO', note.diagnosis),
                ...createSection('PRONÓSTICO', note.pronostico),
                ...createSection('TRATAMIENTO E INDICACIONES MÉDICAS', note.tratamiento),
                new Paragraph({ text: `Dr. ${doctor.name}`, spacing: { before: 400 } }),
                new Paragraph({ text: `Ced. Prof. ${doctor.cedula || 'N/A'}` }),
                 new Paragraph({
                    children: [new TextRun({ text: "___________________________", size: 24 })],
                    alignment: AlignmentType.CENTER,
                    spacing: { before: 800, after: 100 },
                }),
                new Paragraph({
                    children: [new TextRun({ text: "Firma del Médico", size: 20 })],
                    alignment: AlignmentType.CENTER,
                }),
                 new Paragraph({
                    text: centerName,
                    alignment: AlignmentType.CENTER,
                    spacing: { before: 1200 },
                }),

            ],
             styles: {
                paragraphStyles: [{
                    id: 'header',
                    name: 'Header Style',
                    basedOn: 'Normal',
                    next: 'Normal',
                    run: { size: 20 },
                    paragraph: { spacing: { after: 60 } }
                }]
             }
        }],
    });

    const blob = await Packer.toBlob(doc);
    saveAs(blob, `receta-${resident.personalInfo.lastName}-${format(new Date(), 'yyyy-MM-dd')}.docx`);
}
