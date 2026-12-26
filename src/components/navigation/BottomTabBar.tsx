import { MaterialCommunityIcons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, View } from 'react-native';
import { Text } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { geoPalette, spacing } from '../../theme/app-theme';
import { bottomTabBarStyles as styles } from './styles/bottom-tab-bar.styles';

export type AppTabKey = 'reports' | 'create' | 'summary';

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>['name'];

interface TabItem {
  readonly key: AppTabKey;
  readonly label: string;
  readonly icon: IconName;
  readonly activeIcon: IconName;
  readonly testID: string;
}

const TAB_ITEMS: readonly TabItem[] = [
  {
    key: 'reports',
    label: 'Reportes',
    icon: 'clipboard-list-outline',
    activeIcon: 'clipboard-list',
    testID: 'tab-reports',
  },
  {
    key: 'create',
    label: 'Nuevo',
    icon: 'plus-circle-outline',
    activeIcon: 'plus-circle',
    testID: 'tab-create',
  },
  {
    key: 'summary',
    label: 'Resumen',
    icon: 'chart-box-outline',
    activeIcon: 'chart-box',
    testID: 'tab-summary',
  },
];

interface BottomTabBarProps {
  readonly activeTab: AppTabKey;
  readonly reportsCount: number;
  readonly onSelectTab: (tab: AppTabKey) => void;
}

export function BottomTabBar({ activeTab, reportsCount, onSelectTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.container, { paddingBottom: Math.max(insets.bottom, spacing.xs) }]}>
      {TAB_ITEMS.map((item) => {
        const isActive = activeTab === item.key;
        const color = isActive ? geoPalette.brandPrimary : geoPalette.inkMuted;
        const showBadge = item.key === 'reports' && reportsCount > 0;

        return (
          <Pressable
            key={item.key}
            testID={item.testID}
            onPress={() => onSelectTab(item.key)}
            accessibilityRole="tab"
            accessibilityState={{ selected: isActive }}
            accessibilityLabel={item.label}
            style={({ pressed }) => [styles.tabButton, pressed && styles.pressed]}
          >
            <View style={[styles.iconPill, isActive && styles.iconPillActive]}>
              <MaterialCommunityIcons
                name={isActive ? item.activeIcon : item.icon}
                size={22}
                color={color}
              />
              {showBadge ? (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>
                    {reportsCount > 99 ? '99+' : String(reportsCount)}
                  </Text>
                </View>
              ) : null}
            </View>
            <Text style={[styles.label, { color }, isActive && styles.labelActive]}>
              {item.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
