import { describe, expect, it } from 'vitest';

import {
  firstPlainText,
  htmlToPlainText,
  htmlToPlainTextOrUndefined,
} from './html';

describe('htmlToPlainText', () => {
  it('haalt paragraaftags weg en houdt de tekst over', () => {
    expect(htmlToPlainText('<p>Meenemen: pen en schrift</p>')).toBe(
      'Meenemen: pen en schrift',
    );
  });

  it('zet <br> en </p> om naar regeleinden', () => {
    expect(htmlToPlainText('<p>Regel een</p><p>Regel twee</p>')).toBe(
      'Regel een\nRegel twee',
    );
    expect(htmlToPlainText('Regel een<br>Regel twee')).toBe(
      'Regel een\nRegel twee',
    );
    expect(htmlToPlainText('Regel een<br />Regel twee')).toBe(
      'Regel een\nRegel twee',
    );
  });

  it('maakt van lijstitems bullets', () => {
    expect(htmlToPlainText('<ul><li>Pen</li><li>Schrift</li></ul>')).toBe(
      '• Pen\n• Schrift',
    );
  });

  it('decodeert benoemde en numerieke entities', () => {
    expect(htmlToPlainText('P&amp;P &quot;huiswerk&quot;')).toBe('P&P "huiswerk"');
    expect(htmlToPlainText('Caf&eacute; &ndash; 5&nbsp;min')).toBe('Café – 5 min');
    expect(htmlToPlainText('&#233;&#x2013;')).toBe('é–');
  });

  it('verwijdert overtollige witruimte', () => {
    expect(htmlToPlainText('  <p>  Pen   en  schrift </p>  ')).toBe(
      'Pen en schrift',
    );
    expect(htmlToPlainText('A<br><br><br><br>B')).toBe('A\n\nB');
  });

  it('laat platte tekst ongemoeid', () => {
    expect(htmlToPlainText('Lees § 2.1 en maak opgave 3.')).toBe(
      'Lees § 2.1 en maak opgave 3.',
    );
  });

  it('verwerkt het voorbeeld uit de Magister-agenda', () => {
    expect(htmlToPlainText('<p>Meenemen:</p><P><br></p><p>-Pen</p>')).toBe(
      'Meenemen:\n\n-Pen',
    );
  });

  it('geeft een lege string bij lege of alleen-opmaak-invoer', () => {
    expect(htmlToPlainText('')).toBe('');
    expect(htmlToPlainText('<p><br></p>')).toBe('');
    expect(htmlToPlainText('&nbsp;')).toBe('');
  });
});

describe('htmlToPlainTextOrUndefined', () => {
  it('geeft undefined als er geen tekst overblijft', () => {
    expect(htmlToPlainTextOrUndefined(undefined)).toBeUndefined();
    expect(htmlToPlainTextOrUndefined('')).toBeUndefined();
    expect(htmlToPlainTextOrUndefined('<p>&nbsp;</p>')).toBeUndefined();
  });

  it('geeft de opgeschoonde tekst terug', () => {
    expect(htmlToPlainTextOrUndefined('<p>Neem je boek mee</p>')).toBe(
      'Neem je boek mee',
    );
  });
});

describe('firstPlainText', () => {
  it('pakt de eerste waarde met inhoud', () => {
    expect(firstPlainText('<p> </p>', '<p>Inhoud</p>', 'Andere inhoud')).toBe(
      'Inhoud',
    );
  });

  it('geeft undefined als alles leeg is', () => {
    expect(firstPlainText(undefined, '<br>', null)).toBeUndefined();
  });
});
