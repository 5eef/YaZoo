import React from 'react';
import { FlatList, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Avatar, mediaUrl } from '../ui';
import { mediaHeaders } from '../../api/client';
import { useTheme } from '../../theme/ThemeProvider';
import { palette } from '../../theme/tokens';
import { storyRail } from '../../features/social/feedModel';
import type { Person, StoryGroup } from '../../features/social/types';
export function StoriesRail({ groups, user, ownLabel, createLabel, openLabel, onOpen, onCreate }: { groups: StoryGroup[]; user: Person; ownLabel: string; createLabel: string; openLabel: string; onOpen: (group: StoryGroup) => void; onCreate: () => void }) {
  const { colors } = useTheme();
  return <FlatList horizontal data={storyRail(groups, user)} keyExtractor={group => String(group.id)} showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 12 }} renderItem={({ item: group }) => {
    const own = group.user.id === user.id;
    const story = group.stories[0];
    const isVideo = story?.mediaKind === 'video';
    const cover = isVideo ? null : mediaUrl(story?.mediaUrl);
    return <View style={{ width: 110 }}>
      <Pressable accessibilityRole="button" accessibilityLabel={story ? `${openLabel} ${group.user.name}` : createLabel}
        onPress={() => story ? onOpen(group) : onCreate()}
        style={({ pressed }) => ({ height: 168, borderRadius: 16, overflow: 'hidden', backgroundColor: '#432071', padding: 8, justifyContent: 'space-between', opacity: pressed ? 0.76 : 1 })}>
        {cover && <Image source={{ uri: cover, headers: mediaHeaders(cover) }} resizeMode="cover" style={StyleSheet.absoluteFill} />}
        <LinearGradient pointerEvents="none" colors={['#1A0D2F10', '#1A0D2F00', '#1A0D2FF5']} style={StyleSheet.absoluteFill} />
        <View style={{ alignSelf: 'flex-start', borderRadius: 22, borderWidth: 2, padding: 2, borderColor: own || group.hasUnviewed ? palette.soft : colors.border }}>
          <Avatar name={group.user.name} uri={group.user.avatar} size={32} />
        </View>
        {isVideo && <Text style={{ textAlign: 'center', color: '#fff' }}>▶</Text>}
        {!story && <Text style={{ textAlign: 'center', color: '#fff', fontSize: 26 }}>+</Text>}
        {story && !story.mediaUrl && <Text numberOfLines={3} style={{ color: '#fff', writingDirection: 'auto' }}>{story.content}</Text>}
        <Text numberOfLines={2} style={{ color: '#fff', fontSize: 13, fontWeight: '700', writingDirection: 'auto' }}>{own ? ownLabel : group.user.name}</Text>
      </Pressable>
      {own && story && <Pressable accessibilityRole="button" accessibilityLabel={createLabel} onPress={onCreate}
        style={({ pressed }) => ({ position: 'absolute', top: 3, end: 3, width: 48, height: 48, borderRadius: 24, backgroundColor: colors.brandText, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.76 : 1 })}>
        <Text style={{ color: colors.surface, fontSize: 22 }}>+</Text>
      </Pressable>}
    </View>;
  }} />;
}
