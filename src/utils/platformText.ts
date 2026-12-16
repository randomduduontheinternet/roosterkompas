import { Platform } from 'react-native';

/**
 * Platformafhankelijke namen voor systeeminstellingen en beveiligde opslag.
 * Zo blijft de Nederlandse uitleg kloppen op zowel iOS als Android.
 */
export const settingsLabel =
  Platform.OS === 'ios' ? 'iPhone-instellingen' : 'Android-instellingen';

export const secureStorageLabel =
  Platform.OS === 'ios'
    ? 'Keychain van je iPhone'
    : 'beveiligde opslag van je Android-toestel';
