import { StyleSheet, View } from 'react-native';

import type { Subject } from '@/domain/types';
import { withAlpha } from '@/utils/color';
import { AppText } from './AppText';

export function SubjectDot({ color, size = 9 }: { color: string; size?: number }) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: color,
      }}
    />
  );
}

export function SubjectAvatar({
  subject,
  size = 42,
}: {
  subject: Subject;
  size?: number;
}) {
  return (
    <View
      style={[
        styles.avatar,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: withAlpha(subject.color, 0.16),
          borderColor: withAlpha(subject.color, 0.22),
          borderWidth: StyleSheet.hairlineWidth,
        },
      ]}
    >
      <AppText
        style={{
          color: subject.color,
          fontSize: size * 0.3,
          fontWeight: '800',
          letterSpacing: 0.2,
        }}
      >
        {subject.short}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  avatar: { alignItems: 'center', justifyContent: 'center' },
});
