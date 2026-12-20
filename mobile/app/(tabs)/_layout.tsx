import Ionicons from '@expo/vector-icons/Ionicons';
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
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: color.teal,
        tabBarInactiveTintColor: color.muted,
        tabBarStyle: {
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
                color={name === 'report' ? '#087F8C' : color}
                size={name === 'report' ? size + 5 : size}
              />
            ),
          }}
        />
      ))}
    </Tabs>
  );
}
