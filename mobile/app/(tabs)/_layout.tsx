import Ionicons from '@expo/vector-icons/Ionicons';
import { Platform, View, useWindowDimensions } from 'react-native';
import { Brand } from '../../src/design/Brand';
import { Tabs } from 'expo-router';
import { color } from '../../src/design/ui';

import { useCopy } from '../../src/features/locale';

const tabs = [
  ['index', 'Home', 'home-outline'],
  ['explore', 'Explore', 'map-outline'],
  ['report', 'Report', 'add-circle'],
  ['activity', 'My Activity', 'time-outline'],
  ['profile', 'Profile', 'person-outline'],
] as const;
export default function TabLayout() {
  const tr = useCopy();
  const desktop = useWindowDimensions().width >= 920 && Platform.OS === 'web';
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarPosition: desktop ? 'left' : 'bottom',
        tabBarActiveBackgroundColor: desktop ? color.tint : undefined,
        tabBarItemStyle: desktop
          ? { minHeight: 54, borderRadius: 12, marginBottom: 6 }
          : undefined,
        tabBarLabelPosition: desktop ? 'beside-icon' : 'below-icon',
        tabBarBackground: desktop
          ? () => (
              <View style={{ padding: 24 }}>
                <Brand />
              </View>
            )
          : undefined,
        tabBarActiveTintColor: color.teal,
        tabBarInactiveTintColor: color.muted,
        tabBarLabelStyle: {
          fontFamily: 'InterSemibold',
          fontSize: desktop ? 15 : 11,
        },
        tabBarStyle: {
          minHeight: 64,
          paddingTop: desktop ? 104 : 6,
          ...(desktop && { width: 235, paddingHorizontal: 18, gap: 26 }),
          backgroundColor: color.white,
          borderTopColor: color.line,
        },
      }}
    >
      {tabs.map(([name, title, icon]) => (
        <Tabs.Screen
          key={name}
          name={name}
          options={{
            title: tr(title),
            tabBarIcon: ({ color, size }) => (
              <Ionicons
                name={icon}
                color={color}
                size={name === 'report' ? size + 5 : size}
              />
            ),
          }}
        />
      ))}
    </Tabs>
  );
}
