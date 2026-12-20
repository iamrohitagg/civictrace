import Ionicons from '@expo/vector-icons/Ionicons';
import { View, StyleSheet } from 'react-native';
import { Text } from '../features/locale';
import { color } from './ui';

export function Brand() {
  return (
    <View style={brand.row}>
      <View style={brand.icon}>
        <Ionicons name="location" size={24} color={color.white} />
      </View>
      <Text style={brand.name}>
        Civic<Text style={{ color: color.teal }}>Trace</Text>
      </Text>
    </View>
  );
}

const brand = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  icon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: color.teal,
    justifyContent: 'center',
    alignItems: 'center',
  },
  name: {
    fontFamily: 'InterBold',
    fontSize: 25,
    letterSpacing: -1.2,
    color: color.navy,
  },
});
