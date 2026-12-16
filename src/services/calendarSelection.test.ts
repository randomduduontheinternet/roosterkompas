import { describe, expect, it } from 'vitest';

import {
  selectWritableCalendar,
  type WritableCalendarLike,
} from './calendarSelection';

function calendar(
  overrides: Partial<WritableCalendarLike> & { id: string },
): WritableCalendarLike {
  return {
    allowsModifications: true,
    ...overrides,
  };
}

describe('agenda kiezen', () => {
  it('geeft null als er geen beschrijfbare agenda is', () => {
    expect(
      selectWritableCalendar([
        calendar({ id: 'readonly', allowsModifications: false }),
      ]),
    ).toBeNull();
  });

  it('gebruikt de standaardagenda als die beschrijfbaar is', () => {
    const defaultCalendar = calendar({ id: 'standaard', isPrimary: false });
    const selected = selectWritableCalendar(
      [calendar({ id: 'iCloud', isPrimary: true }), defaultCalendar],
      defaultCalendar,
    );

    expect(selected?.id).toBe('standaard');
  });

  it('negeert een alleen-lezen standaardagenda', () => {
    const defaultCalendar = calendar({
      id: 'feestdagen',
      allowsModifications: false,
    });
    const selected = selectWritableCalendar(
      [
        defaultCalendar,
        calendar({ id: 'werk', source: { isLocalAccount: true } }),
      ],
      defaultCalendar,
    );

    expect(selected?.id).toBe('werk');
  });

  it('kiest primair, daarna lokaal, daarna de eerste beschrijfbare agenda', () => {
    expect(
      selectWritableCalendar([
        calendar({ id: 'extern' }),
        calendar({ id: 'primair', isPrimary: true }),
      ])?.id,
    ).toBe('primair');

    expect(
      selectWritableCalendar([
        calendar({ id: 'extern' }),
        calendar({ id: 'lokaal', source: { isLocalAccount: true } }),
      ])?.id,
    ).toBe('lokaal');

    expect(
      selectWritableCalendar([calendar({ id: 'eerste' }), calendar({ id: 'tweede' })])
        ?.id,
    ).toBe('eerste');
  });
});
