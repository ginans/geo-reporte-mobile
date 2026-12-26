import { MaterialCommunityIcons } from '@expo/vector-icons';
import React from 'react';
import { View } from 'react-native';
import { Button, Text } from 'react-native-paper';

import { geoPalette } from '../../theme/app-theme';
import { emptyStateViewStyles as styles } from './styles/empty-state-view.styles';

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>['name'];

interface EmptyStateViewProps {
  readonly icon: IconName;
  readonly title: string;
  readonly subtitle: string;
  readonly tone?: 'neutral' | 'error';
  readonly actionLabel?: string;
  readonly onAction?: () => void;
  readonly actionTestID?: string;
  readonly testID?: string;
}

export function EmptyStateView({
  icon,
  title,
  subtitle,
  tone = 'neutral',
  actionLabel,
  onAction,
  actionTestID,
  testID,
}: EmptyStateViewProps) {
  const isError = tone === 'error';
  const iconBg = isError ? geoPalette.dangerSoft : geoPalette.brandPrimarySoft;
  const iconColor = isError ? geoPalette.danger : geoPalette.brandPrimary;

  return (
    <View testID={testID} style={styles.container}>
      <View style={[styles.iconCircle, { backgroundColor: iconBg }]}>
        <MaterialCommunityIcons name={icon} size={32} color={iconColor} />
      </View>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.subtitle}>{subtitle}</Text>
      {actionLabel && onAction ? (
        <Button
          testID={actionTestID}
          mode={isError ? 'outlined' : 'contained'}
          onPress={onAction}
          contentStyle={styles.buttonContent}
          style={styles.button}
        >
          {actionLabel}
        </Button>
      ) : null}
    </View>
  );
}
