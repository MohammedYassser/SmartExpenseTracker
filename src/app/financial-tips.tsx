import { router, Stack, useIsFocused } from 'expo-router';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import AppIcon from '@/components/AppIcon';
import { Colors, ui } from '@/constants/styles';
import FinancialVideoPlayer from '@/features/financial-tips/components/FinancialVideoPlayer';
import { useFinancialTipsViewModel } from '@/features/financial-tips/viewmodels/useFinancialTipsViewModel';

export default function FinancialTipsScreen() {
  const isFocused = useIsFocused();
  return (
    <>
      <Stack.Screen options={{ headerShown: true, title: 'Financial Tips' }} />
      {isFocused ? <FinancialTipsContent /> : null}
    </>
  );
}

function FinancialTipsContent() {
  const vm = useFinancialTipsViewModel();

  function returnToSettings() {
    if (router.canGoBack()) router.back();
    else router.replace('/settings');
  }

  return (
    <ScrollView style={ui.container} contentContainerStyle={styles.content}>
      <View style={ui.iconRow}><View style={ui.iconBadge}><AppIcon name="income" /></View><Text style={ui.title}>Financial Tips</Text></View>
      <Text style={ui.subtitle}>Learn practical ways to budget, save money and manage your daily expenses.</Text>

      <Text style={ui.sectionTitle}>Now selected</Text>
      <View style={styles.videoInfo}>
        <Text style={styles.videoTitle}>{vm.selectedVideo.title}</Text>
        <Text style={ui.link}>{vm.selectedVideo.channel}</Text>
      </View>
      {!vm.error ? (
        <FinancialVideoPlayer key={vm.requestKey} videoId={vm.selectedVideo.id} requestKey={vm.requestKey}
          onReady={vm.ready} onStateChange={vm.changePlayback} onError={vm.fail} />
      ) : null}
      {vm.isLoading ? (
        <View style={ui.iconRow} accessibilityLiveRegion="polite">
          <ActivityIndicator color={Colors.accent} /><Text style={ui.subtitle}>Loading YouTube player...</Text>
        </View>
      ) : null}
      {vm.error ? (
        <View style={[ui.card, styles.videoInfo]}>
          <Text accessibilityRole="alert" style={ui.error}>{vm.error}</Text>
          <Pressable accessibilityRole="button" onPress={vm.retry} style={({ pressed }) => [ui.secondaryButton, pressed && ui.pressed]}>
            <Text style={ui.link}>Retry</Text>
          </Pressable>
        </View>
      ) : !vm.isLoading ? (
        <Text accessibilityLiveRegion="polite" style={ui.hint}>{vm.playbackState === 1 ? 'Playing' : vm.playbackState === 2 ? 'Paused' : vm.playbackState === 3 ? 'Buffering...' : vm.playbackState === 0 ? 'Video finished' : 'Use the YouTube controls to play.'}</Text>
      ) : null}

      <Text style={ui.sectionTitle}>Explore the videos</Text>
      {vm.videos.map((video) => {
        const selected = video.id === vm.selectedVideo.id;
        return (
          <Pressable key={video.id} accessibilityRole="button" accessibilityLabel={`Select ${video.title}`}
            accessibilityState={{ selected }} onPress={() => vm.selectVideo(video.id)}
            style={({ pressed }) => [ui.card, styles.videoInfo, selected && styles.selected, pressed && ui.pressed]}>
            <View style={styles.videoHeading}>
              <Text style={[styles.videoTitle, styles.headingText]}>{video.title}</Text>
              <AppIcon name={selected ? 'info' : 'forward'} size={18} />
            </View>
            <Text style={ui.link}>{video.channel}</Text>
            <Text style={ui.subtitle}>{video.description}</Text>
            <Text style={ui.hint}>{selected ? 'Selected video' : 'Select video'}</Text>
          </Pressable>
        );
      })}
      <Pressable accessibilityRole="button" onPress={returnToSettings} style={({ pressed }) => [ui.secondaryButton, pressed && ui.pressed]}>
        <Text style={ui.link}>Back to Settings</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { ...ui.content, gap: 16 },
  videoInfo: { gap: 8 },
  videoTitle: { fontSize: 16, fontWeight: '600', lineHeight: 24, color: Colors.text },
  videoHeading: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  headingText: { flex: 1 },
  selected: { backgroundColor: Colors.accentLight, borderColor: Colors.accent },
});
