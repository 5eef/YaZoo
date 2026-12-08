import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, AppState, Image, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useEvent, useEventListener } from 'expo';
import { useVideoPlayer, VideoView } from 'expo-video';
import { SafeAreaView } from 'react-native-safe-area-context';
import { mediaHeaders } from '../../api/client';
import { dictionaries, type Locale } from '../../i18n/messages';
import type { Person, Story } from '../../features/social/types';
import { Avatar, mediaUrl } from '../ui';

export type StoryEntry = { story: Story; author: Person; groupId: string };

type ViewerProps = {
  entries: StoryEntry[];
  index: number;
  locale: Locale;
  onMove: (offset: number) => void;
  onClose: () => void;
  onSeen: (story: Story) => void;
  onDelete: () => void;
  deleting: boolean;
};

export function NativeStoryViewer(props: ViewerProps) {
  const entry = props.entries[props.index];
  if (!entry) return null;
  return <Modal visible animationType="none" onRequestClose={props.onClose}>
    <SafeAreaView style={styles.shell}>
      <StoryFrame key={entry.story.id} {...props} entry={entry} />
    </SafeAreaView>
  </Modal>;
}

function StoryFrame({ entry, entries, index, locale, onMove, onClose, onSeen, onDelete, deleting }: ViewerProps & { entry: StoryEntry }) {
  const { story, author, groupId } = entry;
  const t = dictionaries[locale];
  const rtl = locale === 'ar';
  const source = mediaUrl(story.mediaUrl);
  const video = Boolean(source) && story.mediaKind === 'video';
  const [progress, setProgress] = useState(0);
  const [ready, setReady] = useState(!source);
  const [failed, setFailed] = useState(false);
  const [paused, setPaused] = useState(false);
  const [held, setHeld] = useState(false);
  const [muted, setMuted] = useState(true);
  const [foreground, setForeground] = useState(AppState.currentState === 'active');
  const elapsed = useRef(0);
  const seen = useRef(false);
  const done = useRef(false);
  const stopped = paused || held || !foreground || deleting;

  useEffect(() => {
    const subscription = AppState.addEventListener('change', state => setForeground(state === 'active'));
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    if (ready && !failed && !stopped && !seen.current) {
      seen.current = true;
      onSeen(story);
    }
  }, [ready, failed, stopped, onSeen, story]);

  useEffect(() => {
    if (video || !ready || failed || stopped || done.current) return;
    const interval = setInterval(() => {
      elapsed.current += 80;
      setProgress(Math.min(1, elapsed.current / 5000));
    }, 80);
    return () => clearInterval(interval);
  }, [video, ready, failed, stopped]);

  useEffect(() => {
    if (progress >= 1 && !video && !done.current) {
      done.current = true;
      onMove(1);
    }
  }, [progress, video, onMove]);

  const segment = (position: number) => {
    if (position > index) return 0;
    if (position < index) return 100;
    return progress * 100;
  };

  return <>
    <View style={[styles.progress, rtl && styles.rtl]} accessible={false}>
      {entries.map((item, position) => item.groupId === groupId && <View key={item.story.id} style={styles.track}>
        <View style={[styles.fill, rtl && styles.fillRtl, { width: `${segment(position)}%` }]} />
      </View>)}
    </View>
    <View style={[styles.header, rtl && styles.rtl]}>
      <Avatar name={author.name} uri={author.avatar} size={36} />
      <Text numberOfLines={2} style={[styles.author, rtl && styles.textRtl]}>{author.name}</Text>
      <Control label={paused ? t.play : t.pause} symbol={paused ? '▶' : 'Ⅱ'} onPress={() => setPaused(value => !value)} />
      {video && <Control label={muted ? t.unmute : t.mute} symbol={muted ? '♩' : '♫'} onPress={() => setMuted(value => !value)} />}
      <Control label={t.close} symbol="×" onPress={onClose} />
    </View>
    <View style={styles.media}>
      {source && video && <StoryVideo uri={source} stopped={stopped} muted={muted} onReady={() => setReady(true)}
        onError={() => setFailed(true)} onProgress={setProgress} onEnd={() => onMove(1)} />}
      {source && !video && !failed && <Image source={{ uri: source, headers: mediaHeaders(source) }} resizeMode="contain"
        style={StyleSheet.absoluteFill} onLoad={() => setReady(true)} onError={() => setFailed(true)} />}
      {!source && <Text style={styles.body}>{story.content}</Text>}
      {failed && <Text accessibilityRole="alert" style={styles.body}>{t.mediaFailed}</Text>}
      {!ready && !failed && <ActivityIndicator style={styles.loader} accessibilityLabel={t.loading} color="#DDD6FE" />}
      <View style={[styles.gestures, rtl && styles.rtl]}>
        {[-1, 1].map(offset => <Pressable key={offset} accessibilityRole="button" accessibilityLabel={offset < 0 ? t.previous : t.next}
          onPressIn={() => setHeld(true)} onPressOut={() => setHeld(false)} onLongPress={() => setHeld(true)}
          onPress={() => onMove(offset)} style={styles.tap} />)}
      </View>
    </View>
    {source && !!story.content && <ScrollView style={styles.caption}><Text style={styles.text}>{story.content}</Text></ScrollView>}
    {story.isOwn && <View style={styles.actions}><Control label={t.delete} symbol={t.delete} disabled={deleting} onPress={onDelete} /></View>}
  </>;
}

function StoryVideo({ uri, stopped, muted, onReady, onError, onProgress, onEnd }: {
  uri: string; stopped: boolean; muted: boolean; onReady: () => void; onError: () => void;
  onProgress: (progress: number) => void; onEnd: () => void;
}) {
  const player = useVideoPlayer({ uri, headers: mediaHeaders(uri) }, instance => {
    instance.muted = muted;
    instance.timeUpdateEventInterval = 0.2;
  });
  const { status } = useEvent(player, 'statusChange', { status: player.status });
  useEventListener(player, 'playingChange', ({ isPlaying }) => { if (isPlaying) onReady(); });
  useEventListener(player, 'playToEnd', onEnd);
  useEventListener(player, 'timeUpdate', ({ currentTime }) => {
    if (player.duration > 0) onProgress(Math.min(1, currentTime / player.duration));
  });
  // The native player is mutable by design.
  // eslint-disable-next-line react-hooks/immutability
  useEffect(() => { player.muted = muted; }, [player, muted]);
  useEffect(() => { if (stopped) player.pause(); else player.play(); }, [player, stopped]);
  useEffect(() => { if (status === 'error') onError(); }, [status, onError]);
  return <VideoView player={player} nativeControls={false} contentFit="contain" surfaceType="textureView" style={StyleSheet.absoluteFill} />;
}

function Control({ label, symbol, disabled = false, onPress }: { label: string; symbol: string; disabled?: boolean; onPress: () => void }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
    style={({ pressed }) => [styles.control, (pressed || disabled) && styles.pressed]}>
    <Text style={styles.text}>{symbol}</Text>
  </Pressable>;
}

const styles = StyleSheet.create({
  shell: { flex: 1, backgroundColor: '#160C28' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 6, padding: 10 },
  rtl: { flexDirection: 'row-reverse' },
  textRtl: { textAlign: 'right' },
  author: { flex: 1, color: '#FFFFFF', fontWeight: '700', fontSize: 15 },
  progress: { flexDirection: 'row', gap: 4, paddingHorizontal: 12, paddingTop: 8 },
  track: { height: 4, flex: 1, overflow: 'hidden', borderRadius: 4, backgroundColor: '#4E3C68' },
  fill: { height: 4, backgroundColor: '#C4B5FD' },
  fillRtl: { alignSelf: 'flex-end' },
  media: { flex: 1, overflow: 'hidden', justifyContent: 'center', backgroundColor: '#100819' },
  body: { color: '#FFFFFF', textAlign: 'center', padding: 24, fontSize: 22, writingDirection: 'auto' },
  gestures: { ...StyleSheet.absoluteFill, flexDirection: 'row' },
  tap: { flex: 1 },
  loader: { position: 'absolute', alignSelf: 'center' },
  caption: { flexGrow: 0, maxHeight: 126, paddingHorizontal: 14, paddingVertical: 9 },
  actions: { alignItems: 'flex-end', paddingHorizontal: 12 },
  control: { alignItems: 'center', justifyContent: 'center', minWidth: 48, minHeight: 48, paddingHorizontal: 10, borderRadius: 24, backgroundColor: '#37234E' },
  pressed: { opacity: 0.6 },
  text: { color: '#FFFFFF', writingDirection: 'auto' },
});
