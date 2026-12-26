import { MaterialCommunityIcons } from '@expo/vector-icons';
import React from 'react';
import { View } from 'react-native';
import { Text } from 'react-native-paper';

import {
  REPORT_CATEGORY_META,
  ReportCategory,
} from '../../core/report/enums/report-category.enum';
import {
  REPORT_PRIORITY_LABELS,
  ReportPriority,
} from '../../core/report/enums/report-priority.enum';
import { ReportStatus } from '../../core/report/enums/report-status.enum';
import { SYNC_STATE_LABELS, SyncState } from '../../core/report/enums/sync-state.enum';
import { geoPalette, priorityPalette, statusPalette } from '../../theme/app-theme';
import { statusBadgeStyles as styles } from './styles/status-badge.styles';

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>['name'];

interface BaseBadgeProps {
  readonly label: string;
  readonly textColor: string;
  readonly backgroundColor: string;
  readonly borderColor: string;
  readonly icon?: IconName;
  readonly testID?: string;
}

function BaseBadge({
  label,
  textColor,
  backgroundColor,
  borderColor,
  icon,
  testID,
}: BaseBadgeProps) {
  return (
    <View
      testID={testID}
      style={[
        styles.badge,
        {
          backgroundColor,
          borderColor,
        },
      ]}
    >
      {icon ? <MaterialCommunityIcons name={icon} size={13} color={textColor} /> : null}
      <Text style={[styles.text, { color: textColor }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

export function ReportStatusBadge({
  status,
  testID,
}: {
  readonly status: ReportStatus;
  readonly testID?: string;
}) {
  const token = statusPalette[status];
  return (
    <BaseBadge
      label={token.label}
      textColor={token.textColor}
      backgroundColor={token.backgroundColor}
      borderColor={token.borderColor}
      icon={token.icon as IconName}
      testID={testID}
    />
  );
}

export function PriorityBadge({
  priority,
  testID,
}: {
  readonly priority: ReportPriority;
  readonly testID?: string;
}) {
  const token = priorityPalette[priority];
  const icon: IconName =
    priority === ReportPriority.High
      ? 'chevron-double-up'
      : priority === ReportPriority.Medium
        ? 'minus'
        : 'chevron-down';
  return (
    <BaseBadge
      label={`Prioridad ${REPORT_PRIORITY_LABELS[priority]}`}
      textColor={token.textColor}
      backgroundColor={token.backgroundColor}
      borderColor={token.borderColor}
      icon={icon}
      testID={testID}
    />
  );
}

export function CategoryBadge({
  category,
  testID,
}: {
  readonly category: ReportCategory;
  readonly testID?: string;
}) {
  const meta = REPORT_CATEGORY_META[category];
  return (
    <BaseBadge
      label={meta.label}
      textColor={geoPalette.inkSecondary}
      backgroundColor={geoPalette.surfaceMuted}
      borderColor={geoPalette.border}
      icon={meta.icon as IconName}
      testID={testID}
    />
  );
}

export function SyncStateBadge({
  syncState,
  testID,
}: {
  readonly syncState: SyncState;
  readonly testID?: string;
}) {
  if (syncState === SyncState.Synced) {
    return (
      <BaseBadge
        label={SYNC_STATE_LABELS[syncState]}
        textColor={statusPalette.resolved.textColor}
        backgroundColor={statusPalette.resolved.backgroundColor}
        borderColor={statusPalette.resolved.borderColor}
        icon="cloud-check-outline"
        testID={testID}
      />
    );
  }
  if (syncState === SyncState.Error) {
    return (
      <BaseBadge
        label={SYNC_STATE_LABELS[syncState]}
        textColor={statusPalette.offline.textColor}
        backgroundColor={statusPalette.offline.backgroundColor}
        borderColor={statusPalette.offline.borderColor}
        icon="cloud-alert"
        testID={testID}
      />
    );
  }
  return (
    <BaseBadge
      label={SYNC_STATE_LABELS[syncState]}
      textColor={statusPalette.pending.textColor}
      backgroundColor={statusPalette.pending.backgroundColor}
      borderColor={statusPalette.pending.borderColor}
      icon="cloud-upload-outline"
      testID={testID}
    />
  );
}
