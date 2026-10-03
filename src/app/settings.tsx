import { Link } from 'expo-router';
import { Text, View } from 'react-native';

export default function SettingsScreen() {
  return (
    <View>
      <Text>Settings</Text>
      <Link href="/">Timer</Link>
    </View>
  );
}
