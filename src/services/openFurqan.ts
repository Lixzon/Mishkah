import { Alert, Linking, Platform } from 'react-native';

export function confirmOpenFurqan(url: string, onError: (error: unknown) => void): void {
  const open = () => {
    void Linking.openURL(url).catch(onError);
  };

  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && window.confirm('Do you want to open this Quran reading in Furqan?')) {
      open();
    }
    return;
  }

  Alert.alert('Open Furqan?', 'Do you want to go to Furqan? Choose No to stay in Mishkah.', [
    { text: 'No, stay in Mishkah', style: 'cancel' },
    { text: 'Yes, open Furqan', onPress: open },
  ]);
}
