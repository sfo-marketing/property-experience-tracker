import { describe, expect, it } from 'vitest';
import { DEFAULT_APP_SETTINGS, sanitizeSettings, settingsEqual } from './appSettings';

describe('sanitizeSettings', () => {
  it('returns defaults for missing or non-object input', () => {
    expect(sanitizeSettings(null)).toEqual(DEFAULT_APP_SETTINGS);
    expect(sanitizeSettings('nope')).toEqual(DEFAULT_APP_SETTINGS);
    expect(sanitizeSettings({})).toEqual(DEFAULT_APP_SETTINGS);
  });

  it('round-trips a valid saved settings object', () => {
    const saved = {
      ...DEFAULT_APP_SETTINGS,
      mapStyleMode: 'satellite' as const,
      markerSize: 30,
      markerColors: { one: '#111111', two: '#222222', three: '#333333', fourPlus: '#444444' },
      labelVisibility: { poi: false, building: true, road: false },
      paper: 'tabloid' as const,
      view: { lng: -122.4, lat: 37.78, zoom: 13.5 },
      hiddenIds: ['a', 'b'],
    };
    expect(sanitizeSettings(JSON.parse(JSON.stringify(saved)))).toEqual(saved);
  });

  it('discards malformed fields individually and clamps out-of-range numbers', () => {
    const result = sanitizeSettings({
      mapStyleMode: 'bogus',
      markerSize: 9999,
      markerColors: { one: 'red', two: '#ABC', fourPlus: 5 },
      labelVisibility: { poi: 'yes', road: false },
      boundsScaleFrac: -4,
      view: { lng: 'x', lat: 1, zoom: 2 },
      hiddenIds: ['ok', 7, null],
    });
    expect(result.mapStyleMode).toBe('standard');
    expect(result.markerSize).toBe(48);
    expect(result.markerColors).toEqual({
      one: DEFAULT_APP_SETTINGS.markerColors.one,
      two: '#aabbcc',
      three: DEFAULT_APP_SETTINGS.markerColors.three,
      fourPlus: DEFAULT_APP_SETTINGS.markerColors.fourPlus,
    });
    expect(result.labelVisibility).toEqual({ poi: true, building: true, road: false });
    expect(result.boundsScaleFrac).toBe(0.08);
    expect(result.view).toBeNull();
    expect(result.hiddenIds).toEqual(['ok']);
  });
});

describe('legacy marker colors', () => {
  it('replaces a saved three-tier palette, keeping the 1-transaction color', () => {
    const { markerColors } = sanitizeSettings({
      markerColors: { one: '#111111', two: '#222222', threePlus: '#333333' },
    });
    expect(markerColors).toEqual({ ...DEFAULT_APP_SETTINGS.markerColors, one: '#111111' });
  });
});

describe('settingsEqual', () => {
  it('ignores hidden-id ordering but notices real changes', () => {
    const a = { ...DEFAULT_APP_SETTINGS, hiddenIds: ['x', 'y'] };
    expect(settingsEqual(a, { ...a, hiddenIds: ['y', 'x'] })).toBe(true);
    expect(settingsEqual(a, { ...a, markerSize: 12 })).toBe(false);
  });
});
