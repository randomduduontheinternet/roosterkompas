import { describe, expect, it } from 'vitest';

import { MagisterSchemaError } from '../../auth/errors';
import type { RawAppointment } from './schemas';
import {
  buildLiveSnapshot,
  buildSubjects,
  extractGradeRecords,
  liveSubjectId,
  mapAppointments,
  mapAssignments,
  mapGrades,
  mapStudyGuides,
  parseAppointmentItems,
  type SubjectSeed,
} from './mappers';

const NOW = new Date('2026-01-12T08:00:00.000Z');

function appointment(overrides: Record<string, unknown>): RawAppointment {
  return {
    Id: 1,
    Start: '2026-01-12T08:30:00',
    Einde: '2026-01-12T09:20:00',
    Type: 13,
    Status: 1,
    InfoType: 0,
    DuurtHeleDag: false,
    Omschrijving: 'Nederlands',
    Lokatie: 'Lokaal 12',
    Vakken: [{ Id: 10, Afkorting: 'NE', Omschrijving: 'Nederlands' }],
    Docenten: [{ Naam: 'Mevr. De Vries' }],
    Lokalen: [{ Naam: 'A12' }],
    ...overrides,
  } as unknown as RawAppointment;
}

describe('afspraken mappen', () => {
  it('mapt een les met uitval, lokaal en docent', () => {
    const seeds = new Map<string, SubjectSeed>();
    const result = mapAppointments(
      [
        appointment({
          Status: 4,
          Vakken: [{ Id: 10, Afkorting: 'NE', Omschrijving: 'Nederlands' }],
        }),
      ],
      seeds,
      NOW,
    );

    expect(result.lessons).toHaveLength(1);
    expect(result.lessons[0]).toMatchObject({
      subjectId: liveSubjectId('10'),
      room: 'A12',
      teacher: 'Mevr. De Vries',
      status: 'cancelled',
      changeNote: 'Les uitgevallen',
    });
    expect(result.homework).toHaveLength(0);
    expect(result.tests).toHaveLength(0);
    expect(seeds.size).toBe(1);
  });

  it('mapt huiswerk met deadline en schat studietijd', () => {
    const seeds = new Map<string, SubjectSeed>();
    const result = mapAppointments(
      [
        appointment({
          Id: 2,
          InfoType: 1,
          Omschrijving: 'Hoofdstuk 4 lezen',
          Inhoud: 'Lees paragraaf 4.1 en 4.2 en maak opdracht 8.',
          Einde: '2026-01-13T23:59:00',
        }),
      ],
      seeds,
      NOW,
    );

    expect(result.homework).toHaveLength(1);
    expect(result.homework[0]?.title).toBe('Hoofdstuk 4 lezen');
    expect(result.homework[0]?.estimatedMinutes).toBeGreaterThanOrEqual(15);
    expect(new Date(result.homework[0]?.due ?? 0).getDate()).toBe(13);
    expect(result.lessons).toHaveLength(1);
  });

  it('maakt HTML in de huiswerkomschrijving leesbare tekst', () => {
    const result = mapAppointments(
      [
        appointment({
          Id: 22,
          InfoType: 1,
          Omschrijving: 'Muziek &amp; drama',
          Inhoud: '<p>Meenemen:</p><P><br></p><p>-Pen</p>',
          Einde: '2026-01-13T23:59:00',
        }),
      ],
      new Map(),
      NOW,
    );

    expect(result.homework[0]?.title).toBe('Muziek & drama');
    expect(result.homework[0]?.description).toBe('Meenemen:\n\n-Pen');
    expect(result.homework[0]?.description).not.toContain('<');
  });

  it('mapt toetsen, splitst stof en dedupliceert', () => {
    const seeds = new Map<string, SubjectSeed>();
    const result = mapAppointments(
      [
        appointment({
          Id: 3,
          Type: 103,
          InfoType: 2,
          Omschrijving: 'Proefwerk H4',
          Inhoud: 'Woordjes\nGrammatica; Leesvaardigheid',
        }),
        appointment({
          Id: 3,
          Type: 103,
          InfoType: 2,
          Omschrijving: 'Proefwerk H4',
          Inhoud: 'Woordjes\nGrammatica; Leesvaardigheid',
        }),
      ],
      seeds,
      NOW,
    );

    expect(result.tests).toHaveLength(1);
    expect(result.tests[0]).toMatchObject({
      title: 'Proefwerk H4',
      weight: 2,
      weightEstimated: true,
    });
    expect(result.tests[0]?.topics.map((topic) => topic.label)).toEqual([
      'Woordjes',
      'Grammatica',
      'Leesvaardigheid',
    ]);
    expect(result.lessons).toHaveLength(0);
  });

  it('negeert persoonlijke afspraken zonder vak als les', () => {
    const seeds = new Map<string, SubjectSeed>();
    const result = mapAppointments(
      [
        appointment({
          Id: 4,
          Type: 1,
          Vakken: [],
          Omschrijving: 'Tandarts',
        }),
      ],
      seeds,
      NOW,
    );

    expect(result.lessons).toHaveLength(0);
    expect(seeds.size).toBe(0);
  });

  it('leest zowel Items als een losse array en slaat onbekende records over', () => {
    const items = parseAppointmentItems({
      Items: [appointment({ Id: 5 }), { onzin: true }],
    });
    expect(items).toHaveLength(1);

    expect(parseAppointmentItems([appointment({ Id: 6 })])).toHaveLength(1);

    expect(() => parseAppointmentItems([{ onzin: true }])).toThrow(
      MagisterSchemaError,
    );
  });
});

describe('cijfers mappen', () => {
  const gradeEnvelope = {
    CijferOverzicht: {
      CijferVakken: [
        {
          Vak: { Id: 10, Afkorting: 'NE', Omschrijving: 'Nederlands' },
          Cijfers: [
            {
              CijferId: 100,
              CijferStr: '7,5',
              Weging: 2,
              DatumIngevoerd: '2026-01-09',
              CijferKolom: { Id: 9, KolomNaam: 'Proefwerk H3' },
            },
            {
              CijferId: 101,
              CijferStr: '6,0',
              Weging: 1,
              DatumIngevoerd: '2026-01-10',
              CijferKolom: { Id: 10, KolomNaam: 'SO woordjes' },
            },
          ],
        },
      ],
    },
  };

  it('leest geneste CijferVakken en parseert kommagetallen', () => {
    const records = extractGradeRecords(gradeEnvelope);
    expect(records).toHaveLength(2);

    const seeds = new Map<string, SubjectSeed>();
    const result = mapGrades(gradeEnvelope, {}, seeds, NOW);

    expect(result.grades).toHaveLength(2);
    expect(result.grades[0]).toMatchObject({
      value: 7.5,
      weight: 2,
      description: 'Proefwerk H3',
      kind: 'toets',
      subjectId: liveSubjectId('10'),
    });
    expect(result.grades[1]?.value).toBe(6);
    expect(seeds.get('10')?.name).toBe('Nederlands');
  });

  it('gebruikt opgehaalde wegingen als de kolomweging ontbreekt', () => {
    const items = {
      Items: [
        {
          CijferId: 102,
          CijferStr: '8,1',
          DatumIngevoerd: '2026-01-11',
          CijferKolom: { Id: 77, KolomNaam: 'Praktische opdracht' },
          Vak: { Id: 11, Afkorting: 'BI', Omschrijving: 'Biologie' },
        },
      ],
    };
    const result = mapGrades(items, { '77': 3 }, new Map(), NOW);

    expect(result.grades[0]?.weight).toBe(3);
    expect(result.grades[0]?.kind).toBe('praktijk');
  });

  it('slaat vrijstellingen over en dedupliceert dubbele cijfers', () => {
    const items = {
      Items: [
        {
          CijferId: 103,
          CijferStr: '7,0',
          Weging: 1,
          DatumIngevoerd: '2026-01-11',
          Vrijstelling: true,
          CijferKolom: { Id: 1, KolomNaam: 'Vrijstelling' },
          Vak: { Id: 10, Omschrijving: 'Nederlands' },
        },
        {
          CijferId: 104,
          CijferStr: '6,8',
          Weging: 1,
          DatumIngevoerd: '2026-01-11',
          CijferKolom: { Id: 2, KolomNaam: 'Toets' },
          Vak: { Id: 10, Omschrijving: 'Nederlands' },
        },
        {
          CijferId: 104,
          CijferStr: '6,8',
          Weging: 1,
          DatumIngevoerd: '2026-01-11',
          CijferKolom: { Id: 2, KolomNaam: 'Toets' },
          Vak: { Id: 10, Omschrijving: 'Nederlands' },
        },
      ],
    };
    const result = mapGrades(items, {}, new Map(), NOW);
    expect(result.grades).toHaveLength(1);
  });

  it('leest Waarde, KolomKop en vaknamen met Afkorting/Naam', () => {
    const items = {
      Items: [
        {
          CijferId: 'alias-1',
          Waarde: 7.8,
          CijferKolom: { Id: 88, KolomKop: 'PO hoofdstuk 2' },
          WerkInformatieOmschrijving: 'Praktische opdracht',
          DatumIngevoerd: '2026-01-08',
          Vak: { Afkorting: 'EC', Naam: 'Economie' },
        },
        {
          CijferId: 'alias-2',
          CijferStr: '',
          Waarde: '6,5',
          DatumIngevoerd: '2026-01-09',
          WerkInformatieOmschrijving: 'Boekverslag',
          Vak: { Afkorting: 'AK' },
        },
      ],
    };
    const seeds = new Map<string, SubjectSeed>();
    const result = mapGrades(items, {}, seeds, NOW);

    expect(result.grades).toHaveLength(2);
    expect(result.grades[0]).toMatchObject({
      value: 7.8,
      description: 'PO hoofdstuk 2',
    });
    expect(result.grades[1]).toMatchObject({
      value: 6.5,
      description: 'Boekverslag',
    });
    expect([...seeds.values()].map((seed) => seed.name).sort()).toEqual([
      'AK',
      'Economie',
    ]);
    expect(seeds.get('naam:economie')?.short).toBe('EC');
  });

  it('bouwt een volledige live-snapshot met gedeelde vakken', () => {
    const snapshot = buildLiveSnapshot({
      appointments: {
        Items: [
          appointment({ Id: 20 }),
          appointment({
            Id: 21,
            Type: 103,
            InfoType: 2,
            Omschrijving: 'Proefwerk',
            Inhoud: 'H1, H2',
          }),
          appointment({
            Id: 22,
            Type: 1,
            InfoType: 1,
            Omschrijving: 'Huiswerk',
            Inhoud: 'Maak opdracht 4',
            Einde: '2026-01-13T18:00:00',
          }),
        ],
      },
      gradeItems: gradeEnvelope,
      now: NOW,
    });

    expect(snapshot.isDemo).toBe(false);
    expect(snapshot.subjects).toHaveLength(1);
    expect(snapshot.lessons).toHaveLength(1);
    expect(snapshot.homework).toHaveLength(1);
    expect(snapshot.tests).toHaveLength(1);
    expect(snapshot.grades).toHaveLength(2);
  });
});

describe('ELO-opdrachten en studiewijzers mappen', () => {
  it('maakt HTML in de opdrachtomschrijving leesbare tekst', () => {
    const result = mapAssignments(
      {
        Items: [
          {
            Id: 9,
            Titel: 'Muziekoptreden',
            Vak: 'CKV',
            InleverenVoor: '2026-01-15',
            Omschrijving: '<p>Meenemen:</p><P><br></p><p>-Pen</p>',
          },
        ],
      },
      new Map(),
      NOW,
    );

    expect(result.assignments[0]?.description).toBe('Meenemen:\n\n-Pen');
  });

  it('mapt open en ingeleverde opdrachten en slaat onbekende records over', () => {
    const seeds = new Map<string, SubjectSeed>();
    const result = mapAssignments(
      {
        Items: [
          {
            Id: 1,
            Titel: 'Werkstuk kunststroming',
            Vak: 'CKV',
            InleverenVoor: '2026-01-15',
            Omschrijving: 'Lever je onderbouwing in.',
          },
          {
            Id: 2,
            Titel: 'Practicumverslag',
            Vak: 'Biologie',
            InleverenVoor: '2026-01-10',
            IngeleverdOp: '2026-01-09',
          },
          {
            Id: 3,
            Titel: 'Rekentool',
            Vak: 'Wiskunde',
            Afgesloten: true,
          },
          { onzin: true },
        ],
      },
      seeds,
      NOW,
    );

    expect(result.assignments).toHaveLength(3);
    expect(result.skipped).toBe(1);
    expect(result.assignments.map((item) => item.id)).toEqual([
      'live-opdracht-1',
      'live-opdracht-2',
      'live-opdracht-3',
    ]);
    expect(result.assignments[0]).toMatchObject({
      completed: false,
      source: 'magister',
    });
    expect(result.assignments[1]).toMatchObject({
      completed: true,
      source: 'magister',
    });
    expect(result.assignments[2]?.completed).toBe(true);
    expect(seeds.size).toBe(3);
  });

  it('mapt zichtbare studiewijzers, markeert archief en sorteert op start', () => {
    const guides = mapStudyGuides({
      Items: [
        {
          Id: 10,
          Titel: 'Wiskunde H3',
          Van: '2026-01-05',
          TotEnMet: '2026-01-30',
          IsZichtbaar: true,
        },
        {
          Id: 11,
          Titel: 'Verborgen',
          IsZichtbaar: false,
        },
        {
          Id: 12,
          Titel: 'Geschiedenis tijdvak 4',
          Van: '2025-11-01',
          TotEnMet: '2025-12-01',
          InLeerlingArchief: true,
        },
      ],
    });

    expect(guides).toHaveLength(2);
    expect(guides[0]).toMatchObject({
      title: 'Wiskunde H3',
      archived: false,
    });
    expect(guides[1]).toMatchObject({
      title: 'Geschiedenis tijdvak 4',
      archived: true,
    });
  });

  it('neemt ELO-data en waarschuwingen mee in de snapshot', () => {
    const snapshot = buildLiveSnapshot({
      appointments: { Items: [] },
      gradeItems: { Items: [] },
      assignments: {
        Items: [{ Id: 1, Titel: 'Opdracht', Vak: 'Nederlands' }],
      },
      studyGuides: {
        Items: [{ Id: 2, Titel: 'Studiewijzer', Van: '2026-01-01' }],
      },
      dataWarnings: ['Cijfers ophalen mislukt (403).'],
      now: NOW,
    });

    expect(snapshot.assignments).toHaveLength(1);
    expect(snapshot.studyGuides).toHaveLength(1);
    expect(snapshot.dataWarnings).toEqual(['Cijfers ophalen mislukt (403).']);
  });
});

describe('vakken bouwen', () => {
  it('laat cijfers, lessen en ELO naar hetzelfde vak verwijzen', () => {
    const snapshot = buildLiveSnapshot({
      appointments: { Items: [appointment({ Id: 30 })] },
      gradeItems: {
        Items: [
          {
            CijferId: 300,
            CijferStr: '7,0',
            DatumIngevoerd: '2026-01-09',
            CijferKolom: { Id: 4, KolomNaam: 'Toets' },
            Vak: 'Nederlands',
          },
        ],
      },
      assignments: {
        Items: [{ Id: 31, Titel: 'Boekverslag', Vak: 'Nederlands' }],
      },
      now: NOW,
    });

    expect(snapshot.subjects).toHaveLength(1);
    const subjectId = snapshot.subjects[0]?.id;
    expect(snapshot.grades[0]?.subjectId).toBe(subjectId);
    expect(snapshot.lessons[0]?.subjectId).toBe(subjectId);
    expect(snapshot.assignments?.[0]?.subjectId).toBe(subjectId);
    expect(snapshot.subjects[0]?.short).toBe('NE');
  });

  it('sorteert op volgnummer en vult korte namen aan', () => {
    const seeds = new Map<string, SubjectSeed>([
      ['2', { sourceId: '2', name: 'Wiskunde', order: 2 }],
      ['1', { sourceId: '1', name: 'Engels', short: 'EN', order: 1 }],
    ]);
    const subjects = buildSubjects(seeds);
    expect(subjects.map((subject) => subject.short)).toEqual(['EN', 'WI']);
    expect(subjects[0]?.color).toMatch(/^#/);
  });
});
