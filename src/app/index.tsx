import { Link } from 'expo-router';
import { Text, View } from 'react-native';

export default function TimerScreen() {
  return (
    <View>
      <Text>Pomodoro Timer</Text>
      <Link href="/settings">Settings</Link>
    </View>
  );
}
