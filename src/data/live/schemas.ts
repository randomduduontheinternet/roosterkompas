import { z } from 'zod';

export const idSchema = z
  .union([z.number(), z.string()])
  .transform((value) => String(value));

export const numberLikeSchema = z
  .union([z.number(), z.string()])
  .transform((value) => {
    const number = typeof value === 'string' ? Number(value.replace(',', '.')) : value;
    return Number.isFinite(number) ? number : null;
  });

export const boolLikeSchema = z
  .union([z.boolean(), z.number(), z.string()])
  .transform((value) => {
    if (typeof value === 'boolean') return value;
    if (typeof value === 'number') return value !== 0;
    return ['true', '1', 'ja', 'yes'].includes(value.toLowerCase());
  });

export const textLikeSchema = z
  .union([z.string(), z.number()])
  .transform((value) => String(value));

export const subjectRefSchema = z
  .object({
    Id: idSchema.optional(),
    Naam: textLikeSchema.optional().nullable(),
    Afkorting: textLikeSchema.optional().nullable(),
    Omschrijving: textLikeSchema.optional().nullable(),
    Volgnr: numberLikeSchema.optional().nullable(),
  })
  .passthrough();

export type RawSubjectRef = z.infer<typeof subjectRefSchema>;

export const personRefSchema = z
  .object({
    Id: idSchema.optional(),
    Naam: textLikeSchema.optional().nullable(),
    Docentcode: textLikeSchema.optional().nullable(),
  })
  .passthrough();

export const roomRefSchema = z
  .object({
    Naam: textLikeSchema.optional().nullable(),
  })
  .passthrough();

export const appointmentSchema = z
  .object({
    Id: idSchema,
    Start: textLikeSchema.optional().nullable(),
    Einde: textLikeSchema.optional().nullable(),
    LesuurVan: numberLikeSchema.optional().nullable(),
    LesuurTotMet: numberLikeSchema.optional().nullable(),
    DuurtHeleDag: boolLikeSchema.optional().nullable(),
    Omschrijving: textLikeSchema.optional().nullable(),
    Lokatie: textLikeSchema.optional().nullable(),
    Status: numberLikeSchema.optional().nullable(),
    Type: numberLikeSchema.optional().nullable(),
    Subtype: numberLikeSchema.optional().nullable(),
    InfoType: numberLikeSchema.optional().nullable(),
    Inhoud: textLikeSchema.optional().nullable(),
    Aantekening: textLikeSchema.optional().nullable(),
    Afgerond: boolLikeSchema.optional().nullable(),
    Vakken: z.array(subjectRefSchema).optional().nullable(),
    Docenten: z.array(personRefSchema).optional().nullable(),
    Lokalen: z.array(roomRefSchema).optional().nullable(),
  })
  .passthrough();

export type RawAppointment = z.infer<typeof appointmentSchema>;

export const appointmentsEnvelopeSchema = z
  .object({
    Items: z.array(z.unknown()).optional(),
    items: z.array(z.unknown()).optional(),
  })
  .passthrough();

export const assignmentSchema = z
  .object({
    Id: idSchema,
    Titel: textLikeSchema.optional().nullable(),
    Vak: textLikeSchema.optional().nullable(),
    InleverenVoor: textLikeSchema.optional().nullable(),
    IngeleverdOp: textLikeSchema.optional().nullable(),
    Afgesloten: boolLikeSchema.optional().nullable(),
    Beoordeling: textLikeSchema.optional().nullable(),
    Omschrijving: textLikeSchema.optional().nullable(),
    StatusLaatsteOpdrachtVersie: numberLikeSchema.optional().nullable(),
  })
  .passthrough();

export type RawAssignment = z.infer<typeof assignmentSchema>;

export const studyGuideSchema = z
  .object({
    Id: idSchema,
    Titel: textLikeSchema.optional().nullable(),
    Omschrijving: textLikeSchema.optional().nullable(),
    Van: textLikeSchema.optional().nullable(),
    TotEnMet: textLikeSchema.optional().nullable(),
    IsZichtbaar: boolLikeSchema.optional().nullable(),
    InLeerlingArchief: boolLikeSchema.optional().nullable(),
  })
  .passthrough();

export type RawStudyGuide = z.infer<typeof studyGuideSchema>;

export const accountSchema = z
  .object({
    UuId: textLikeSchema.optional().nullable(),
    Persoon: z
      .object({
        Id: idSchema,
        Roepnaam: textLikeSchema.optional().nullable(),
        Tussenvoegsel: textLikeSchema.optional().nullable(),
        Achternaam: textLikeSchema.optional().nullable(),
        OfficieleVoornamen: textLikeSchema.optional().nullable(),
      })
      .passthrough(),
    Groep: z
      .array(
        z
          .object({
            Naam: textLikeSchema.optional().nullable(),
          })
          .passthrough(),
      )
      .optional()
      .nullable(),
  })
  .passthrough();

export type RawAccount = z.infer<typeof accountSchema>;

export const schoolyearSchema = z
  .object({
    Id: idSchema,
    Begin: textLikeSchema.optional().nullable(),
    Start: textLikeSchema.optional().nullable(),
    Einde: textLikeSchema.optional().nullable(),
    isHoofdAanmelding: boolLikeSchema.optional().nullable(),
  })
  .passthrough();

export const schoolyearsEnvelopeSchema = z
  .object({
    Items: z.array(z.unknown()).optional(),
    items: z.array(z.unknown()).optional(),
  })
  .passthrough();

export const gradeColumnSchema = z
  .object({
    Id: idSchema.optional(),
    KolomNaam: textLikeSchema.optional().nullable(),
    KolomKop: textLikeSchema.optional().nullable(),
    KolomOmschrijving: textLikeSchema.optional().nullable(),
    KolomSoort: numberLikeSchema.optional().nullable(),
    IsHerkansingKolom: boolLikeSchema.optional().nullable(),
  })
  .passthrough();

export const gradePeriodSchema = z
  .object({
    Id: idSchema.optional(),
    Naam: textLikeSchema.optional().nullable(),
    Einde: textLikeSchema.optional().nullable(),
  })
  .passthrough();

export const gradeSchema = z
  .object({
    CijferId: idSchema.optional(),
    CijferStr: textLikeSchema.optional().nullable(),
    Waarde: z
      .union([z.string(), z.number()])
      .optional()
      .nullable(),
    Weging: numberLikeSchema.optional().nullable(),
    DatumIngevoerd: textLikeSchema.optional().nullable(),
    TeltMee: boolLikeSchema.optional().nullable(),
    Vrijstelling: boolLikeSchema.optional().nullable(),
    VakOntheffing: boolLikeSchema.optional().nullable(),
    VakVrijstelling: boolLikeSchema.optional().nullable(),
    WerkInformatieOmschrijving: textLikeSchema.optional().nullable(),
    VakNaam: textLikeSchema.optional().nullable(),
    VakAfkorting: textLikeSchema.optional().nullable(),
    CijferKolom: gradeColumnSchema.optional().nullable(),
    CijferPeriode: gradePeriodSchema.optional().nullable(),
    Vak: z.union([subjectRefSchema, textLikeSchema]).optional().nullable(),
  })
  .passthrough();

export const gradeExtraInfoSchema = z
  .object({
    Weging: numberLikeSchema.optional().nullable(),
    WerkInformatieOmschrijving: textLikeSchema.optional().nullable(),
    KolomOmschrijving: textLikeSchema.optional().nullable(),
    WerkinformatieDatumIngevoerd: textLikeSchema.optional().nullable(),
  })
  .passthrough();
