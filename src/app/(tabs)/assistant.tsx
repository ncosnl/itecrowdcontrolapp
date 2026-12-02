import React, { useEffect, useRef, useState } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
  type ScrollViewInstance,
} from 'react-native';
import { useApp } from '@/context/AppContext';
import { TopHeader } from '@/components/Header';
import { Icon } from '@/components/ui';
import { AREAS } from '@/data/areas';
import { aiMode } from '@/services/ai';
import { font, radius, space } from '@/theme/colors';

const QUICK_PROMPTS = [
  'Quietest area now?',
  'Food Court crowd?',
  'Parking status?',
  'Best area for shopping?',
];

export default function AssistantScreen() {
  const { colors, theme, chat, typing, sendChat, clearChat } = useApp();
  const [draft, setDraft] = useState('');
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const scrollRef = useRef<ScrollViewInstance>(null);
  const cardBg = theme === 'dark' ? colors.surfaceContainer : colors.surfaceContainerLowest;

  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', () => {
      setKeyboardVisible(true);
      scrollRef.current?.scrollToEnd({ animated: true });
    });
    const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboardVisible(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  const submit = (text: string) => {
    if (!text.trim()) return;
    sendChat(text);
    setDraft('');
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      <TopHeader />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={0}
      >
        <View style={{ flex: 1, paddingHorizontal: space.lg, paddingTop: space.lg }}>
          <View style={{ flex: 1, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.outlineVariant, backgroundColor: cardBg, overflow: 'hidden' }}>
            <View style={{ paddingHorizontal: space.lg, paddingVertical: space.md, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: theme === 'dark' ? colors.surfaceContainerHigh : colors.surfaceContainerLow, borderBottomWidth: 1, borderBottomColor: colors.outlineVariant }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, flex: 1 }}>
                <View style={{ width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.secondaryContainer }}>
                  <Icon name="auto-awesome" size={20} color={colors.onSecondaryContainer} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontFamily: font.display, fontSize: 18, fontWeight: '600', color: colors.onSurface }}>
                    Crowd AI
                  </Text>
                  <Text style={{ fontFamily: font.body, fontSize: 11, color: colors.primary }} numberOfLines={1}>
                    Tracking {AREAS.length} areas • {aiMode === 'api' ? 'Live AI' : 'Local AI'}
                  </Text>
                </View>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: space.sm, paddingVertical: 4, borderRadius: radius.full, borderWidth: 1, borderColor: colors.outlineVariant }}>
                  <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: colors.secondary }} />
                  <Text style={{ fontFamily: font.mono, fontSize: 11, color: colors.onSurfaceVariant }}>Live</Text>
                </View>
                <Pressable onPress={clearChat} accessibilityLabel="Restart conversation" hitSlop={8}>
                  <Icon name="refresh" size={17} color={colors.onSurfaceVariant} />
                </Pressable>
              </View>
            </View>

            <ScrollView
              ref={scrollRef}
              style={{ flex: 1, padding: space.lg }}
              contentContainerStyle={{ gap: space.md }}
              onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              {chat.map((message) => {
                const isUser = message.sender === 'user';
                return (
                  <View key={message.id} style={{ alignItems: isUser ? 'flex-end' : 'flex-start' }}>
                    <View style={{ maxWidth: '88%', paddingHorizontal: space.md, paddingVertical: 10, borderRadius: radius.md, backgroundColor: isUser ? colors.primary : theme === 'dark' ? colors.surfaceContainerHigh : colors.surfaceContainerLow, borderWidth: isUser ? 0 : 1, borderColor: colors.outlineVariant }}>
                      <Text style={{ fontFamily: font.body, fontSize: 14, lineHeight: 20, color: isUser ? colors.onPrimary : colors.onSurface }}>
                        {message.text}
                      </Text>
                    </View>
                    <Text style={{ fontFamily: font.mono, fontSize: 10, color: colors.outline, marginTop: 4 }}>{message.time}</Text>
                  </View>
                );
              })}
              {typing ? (
                <View style={{ alignItems: 'flex-start' }}>
                  <View style={{ paddingHorizontal: space.md, paddingVertical: 10, borderRadius: radius.md, backgroundColor: colors.surfaceContainerHigh }}>
                    <Text style={{ fontFamily: font.body, fontSize: 13, color: colors.onSurfaceVariant }}>Crowd AI is typing…</Text>
                  </View>
                </View>
              ) : null}
            </ScrollView>

            {!keyboardVisible ? (
              <View style={{ paddingHorizontal: space.lg, paddingVertical: space.sm, flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, borderTopWidth: 1, borderTopColor: colors.outlineVariant, backgroundColor: theme === 'dark' ? colors.surfaceContainerLow : colors.surfaceContainerLow }}>
                {QUICK_PROMPTS.map((prompt) => (
                  <Pressable
                    key={prompt}
                    onPress={() => submit(prompt)}
                    accessibilityRole="button"
                    style={{ paddingHorizontal: space.md, paddingVertical: 6, borderRadius: radius.full, borderWidth: 1, borderColor: colors.outlineVariant, backgroundColor: theme === 'dark' ? colors.surfaceContainer : colors.surfaceContainerLowest }}
                  >
                    <Text style={{ fontFamily: font.bodyBold, fontSize: 12, color: colors.onSurface }}>{prompt}</Text>
                  </Pressable>
                ))}
              </View>
            ) : null}

            <View style={{ padding: space.md, flexDirection: 'row', alignItems: 'center', gap: space.sm, borderTopWidth: 1, borderTopColor: colors.outlineVariant }}>
              <TextInput
                value={draft}
                onChangeText={setDraft}
                onSubmitEditing={() => submit(draft)}
                placeholder="Ask about any area of the mall..."
                placeholderTextColor={colors.outline}
                accessibilityLabel="Ask Crowd AI"
                returnKeyType="send"
                style={{ flex: 1, paddingHorizontal: space.lg, paddingVertical: 10, borderRadius: radius.full, backgroundColor: theme === 'dark' ? colors.surfaceContainer : colors.surfaceContainerLow, borderWidth: 1, borderColor: colors.outlineVariant, fontFamily: font.body, fontSize: 14, color: colors.onSurface }}
              />
              <Pressable onPress={() => submit(draft)} accessibilityLabel="Send message" style={({ pressed }) => ({ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primary, opacity: pressed ? 0.8 : 1 })}>
                <Icon name="send" size={19} color={colors.onPrimary} />
              </Pressable>
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}
