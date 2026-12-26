import React from 'react';
import { View } from 'react-native';

import { reportListSkeletonStyles as styles } from './styles/report-list-skeleton.styles';

const SKELETON_ITEMS = [0, 1, 2, 3];

export function ReportListSkeleton() {
  return (
    <View testID="reports-skeleton" style={styles.container}>
      {SKELETON_ITEMS.map((index) => (
        <View key={index} style={styles.card}>
          <View style={styles.thumb} />
          <View style={styles.content}>
            <View style={styles.badgeRow}>
              <View style={[styles.pill, styles.pillWide]} />
              <View style={[styles.pill, styles.pillShort]} />
            </View>
            <View style={styles.titleLine} />
            <View style={styles.bodyLine} />
            <View style={[styles.bodyLine, styles.bodyLineShort]} />
          </View>
        </View>
      ))}
    </View>
  );
}
